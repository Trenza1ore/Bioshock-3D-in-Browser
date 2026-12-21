"""Build optional map overlays from the supplied Part 2 development archive.

Requires Python 3, Node and FFmpeg. This reads the DAT and loose level
descriptions only. The x86 DLL is neither executed nor distributed.
"""
import base64, gzip, json, re, struct, subprocess, sys
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from resources import entries
from story import stages, goal_text, cutscenes

dev=Path(__file__).resolve().parent
folder='development builds/bioshock3d - part2 (x86)/bioshock3d_2/'
slot='04_smugglers_hideout'
separator='#\n}\n'

def convert_level(raw):
    blocks=raw.decode('latin1').replace('\r','').split(separator)
    lines=blocks[0].splitlines()
    sectors=[list(map(int,lines[5+i*4].split())) for i in range(int(lines[3]))]
    spawn=list(map(int,blocks[1].splitlines()[2].split()))
    first=1+int(blocks[1].splitlines()[0])
    count=int(blocks[first].splitlines()[0])
    actors,locks=[],set()
    for record in blocks[first:first+count]:
        fields=record[record.index('{')+2:].splitlines()
        # Fort Frolic exports Alarm Expert as physical 9. The Nokia
        # dispatcher expects engineering 1, as in Neptune's Bounty.
        if lines[2]=='05_fort_frolic_a' and fields[:5]==['GeneticMode','GeneticMod_1','GeneticMod','2','9']:
            fields[3:5]=['4','1']
        # The Nokia prop switch at 0x3c058 has no cases for 48 or 52.
        # Both snacks heal 10 HP. The corpse retains its own loot table.
        if fields[0]=='props':
            if (fields[1],fields[3])==('Prop_cake','48'):fields[3]='27'
            if (fields[1],fields[3])==('Prop_corpse_bread','52'):fields[3]='41'
        # Use the prototype's codes and door objects, but handle keypad
        # input in the browser. The Nokia applet lacks these puzzle IDs.
        if fields[0]=='Lock':
            locks.add(fields[3])
            continue
        if fields[0]=='door':
            if lines[2]=='07_rapture_central' and fields[2]=='Prop_door_slider_3':
                # Only one sector is listed. The Ryan cutscene normally
                # removes this divider after the speech.
                continue
            if len(fields)==18:
                # Extra event volume from the desktop export points into
                # a different room. Keep the local activation volume.
                fields=fields[:10]+fields[12:]
            # The entrance to Point Prometheus has an incomplete door
            # record with no activation volume or sector pair.
            if len(fields)<16:
                assert fields[2]=='Prop_door_square_10'
                continue
        actors.append(fields)
    doors={item[2] for item in actors if item[0]=='door'}
    records=[]
    for fields in actors:
        if fields[0]=='door':fields[-4]='1' if fields[2] in locks else '0'
        # With the incomplete entrance door removed the first splicer
        # can attack while the screen is still black. Use the old door
        # event to spawn it at its own location as the player walks in.
        prometheus=lines[2]=='09_point_prometheus'
        if prometheus and fields[1]=='Splicer_DrGrossman_1':
            fields[-1]='false'
        if fields[0]=='box_zTRIGGER':
            # Remap the chapter text tables below. The browser handles
            # objectives, cutscenes and exits outside the phone ID range.
            # Keep IDs and chains even when no guest commands remain.
            end=5+int(fields[4])
            keep=[]
            for command in fields[5:end]:
                op,*args=command.split()
                if op in ('SPAWN','ENABLE_TRIGGER','DISABLE_TRIGGER','RADIO_MESSAGE','MESSAGE') or (
                   op in ('DOOR_OPEN','UNLOCK_DOOR') and args[0] in doors):
                    keep.append(command)
            if prometheus and fields[1]=='zTRIGGER_3':
                assert 'UNLOCK_DOOR Prop_door_square_10' in fields[5:end]
                keep.append('SPAWN Splicer_DrGrossman_1 0 0')
                fields[end:end+3]=['43384832 -7492771 691934','0 0 0',
                    '42860544 -10485760 -917504 43909120 -5242880 2097152']
            fields=fields[:4]+[str(len(keep))]+keep+fields[end:]
        records.append('{\n'+'\n'.join(fields)+'\n')
    records[0]=str(len(records))+'\n'+records[0]
    text=separator.join([*blocks[:first],*records,'0\n>"\n'])
    return text.replace('\n','\r\n').encode('latin1'),sectors,spawn

def plan(mesh,sectors,spawn,pos):
    spec=dict(mesh=mesh.decode(),sectors=sectors,spawn=spawn)
    result=json.loads(subprocess.check_output(['node',dev/'plan.cjs'],input=json.dumps(spec).encode()))
    def marker(match):
        i=int(match[2])-1
        return match[1]+' '.join(map(str,result['markers'][i]))
    positions=re.sub(r'(sector(\d+)\r?\n)undefined undefined',marker,pos.decode())
    return base64.b64decode(result['bmp']),positions.encode()

def texture(png):
    # The ARM renderer uses 8-bit BMP textures with a magenta color key.
    return subprocess.check_output(['ffmpeg','-v','error','-i','pipe:0','-filter_complex_threads','1',
        '-filter_complex','split[a][b];[a]palettegen=reserve_transparent=1:transparency_color=ff00ff[p];[b][p]paletteuse=dither=none',
        '-frames:v','1','-pix_fmt','pal8','-f','image2pipe','-vcodec','bmp','pipe:1'],input=png)

def pack(files):
    areas=sorted(n[:-4] for n in files if re.match(r'^\d\d_.*\.lvl$',n))
    assert len(areas)==10
    shared={n[:-4]+'.bmp':texture(data) for n,data in sorted(files.items())
        if n.endswith('.png') and n.startswith(('level_','bioshock_alpha','bioshock_props_04','09_','10_'))}
    blob=bytearray()
    locations={}
    catalogs=[]
    tables=goal_text(files)
    stories=[]
    films=cutscenes(files,dev.parent/'dist/scenes')
    for number,prefix in enumerate(areas):
        items={**shared,**{n:data for n,data in sorted(files.items()) if n.startswith(prefix+'_sector')}}
        level,sectors,spawn=convert_level(files[prefix+'.lvl'])
        for i in range(1,len(sectors)+1):
            assert f'{prefix}_sector{i:02}.m3d' in items
        mesh=files[prefix+'.txt']
        chapter=int(prefix[:2])
        stage=stages(number,mesh,files[prefix+'.lvl'],tables)
        for key in ('radiomessageslevel','audiodiary_level','GMessagesLevel'):
            path=f'{key}{chapter}.txt'
            if path in files:
                items[key+'4.txt']=files[path]
                if key=='audiodiary_level':
                    text=files[path].decode('cp1252',errors='replace').splitlines()
                    stage['diaries']=[text[j+1:j+4] for j in range(1,len(text)-3,4) if text[j].isdigit()]
                if key=='radiomessageslevel' and chapter==7:
                    text=files[path].decode('cp1252').splitlines()
                    stage['speech']=[text[i+3] for i in range(1,len(text)-3,4) if text[i].isdigit() and 12<=int(text[i])<=23]
        for step in stage['out']:
            if 'lock' in step:
                clue=stage['diaries'][step['diary']][2]
                step['pin']=re.search(r'\b[0-9]{4}\b',clue).group()
        stories.append(stage)
        bmp,pos=plan(mesh,sectors,spawn,files[prefix+'.pos'])
        items.update({slot+'.lvl':level,slot+'.pos':pos,slot+'.as':files[prefix+'.as'],
                      slot+'.txt':mesh,'level_4.bmp':bmp})
        catalog=[]
        for name,data in items.items():
            key=(name,data)
            if key not in locations:
                locations[key]=len(blob)
                blob+=struct.pack('<HIH',8,len(data),1 if name.endswith('.bmp') else 3)+data
            catalog.append([name,locations[key],len(data)])
        print(prefix,len(sectors),'sectors')
        catalogs.append(catalog)
    info=json.dumps(catalogs,separators=(',',':')).encode()
    bundle=bytearray()
    plot=json.dumps(stories,separators=(',',':')).encode()
    slides=json.dumps(films,separators=(',',':')).encode()
    for name,data in [(b'areas.bin',blob),(b'areas.json',info),(b'story.json',plot),(b'slides.json',slides),
                      (b'alert.qcp',files['camera_lockon.qcp'])]:
        bundle+=struct.pack('<BI',len(name),len(data))+name+data
    (dev.parent/'dist/part2.bin').write_bytes(gzip.compress(bundle,compresslevel=9,mtime=0))

if __name__=='__main__':
    with ZipFile(sys.argv[1]) as archive, ZipFile(BytesIO(archive.read('development builds.zip'))) as prototype:
        with TemporaryDirectory(dir=Path.cwd()) as tmp:
            dat=Path(tmp)/'bioshock3d.dat'
            dat.write_bytes(prototype.read(folder+dat.name))
            files={Path(name).name:data for _,_,name,data in entries(dat)}
        # Use the later loose revisions where available. Rapture Central
        # Control only exists inside the DAT.
        for name in prototype.namelist():
            if name.startswith(folder) and name.endswith('.lvl'):
                files[Path(name).name]=prototype.read(name)
        with ZipFile(BytesIO(archive.read('patches.zip'))) as fixes:
            for path in fixes.namelist():
                if path.startswith('patches/Bioshock3d 2 fixes/level fixes/') and path.endswith('.lvl'):
                    files[Path(path).name]=fixes.read(path)
        pack(files)
