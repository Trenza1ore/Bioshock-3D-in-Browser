"""Render recorded worker frames, synchronized controls, and game audio."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import argparse, json, subprocess, tempfile

HERE=Path(__file__).resolve().parent
FPS=14
# Source frames [in, out), map, heading, screenshot frame
cuts=[
 ('deep',244,299,'1A','Lighthouse',None),
 ('deep',471,497,'1A','Descent',None),
 ('deep',1374,1473,'1A','Rapture',1441),
 ('surgery',17,98,'2B','Medical|Pavilion',70),
 ('rescue',0,81,'3A','Neptune’s|Bounty',44),
 ('island',0,40,'4','Smuggler’s|Hideout',None),
 ('metro',0,35,'II','Part 2',None),
 ('metro',0,69,'5A','Fort Frolic',32),
 ('forge',0,40,'6A','Hephaestus',10),
 ('control',11,75,'7','Central|Control',None),
 ('skyline',1,82,'8B','Olympus|Heights',49),
 ('neon',2,76,'8B','Mercury|Suites',None),
 ('burst',0,86,'8B','Olympus|Heights',74),
 ('shotgun',3,36,'9','Point|Prometheus',21),
 ('bolt',3,42,'9','Point|Prometheus',10),
 ('fire',1,46,'9','Point|Prometheus',17),
 ('fontaine',1,67,'11','Fontaine',39),
]
def ff(*args):
    subprocess.run(['ffmpeg','-y','-v','error',*map(str,args)],check=True)

def render(player,src,dest,cuts=cuts,cues=None,fade_tail=True):
    dest.mkdir(parents=True,exist_ok=True)
    timeline=[]
    stills=[]
    split=sum(end-first for _,first,end,*_ in cuts)
    cues=cues or [(0,'title_music.mid',.24),(42,'swim.qcp',.13),(116,'ambience.qcp',.09)]
    part=1
    total=0
    with (src/'film.raw').open('wb') as output:
        for name,first,end,code,title,still in cuts:
            if code=='II':
                part=2
                split=total
                cues.append((total,'jhonycutscene_bg.mid',.23))
            timeline.append(dict(name=name,first=first,end=end,part=part,title=title,code=code))
            if still is not None:
                stills.append(total+still-first)
            with (src/(name+'.raw')).open('rb') as clip:
                clip.seek(first*153600)
                frames=clip.read((end-first)*153600)
                assert len(frames)==(end-first)*153600
                output.write(frames)
            if code!='II' and name!='deep':
                track=json.loads((src/(name+'.json')).read_text())['track']
                for frame,sample in track:
                    if first<=frame<end and sample!='audio_diary.qcp':
                        cues.append((total+frame-first,sample,.32))
            if name=='skyline':cues.append((total,'ambience.qcp',.14))
            if name=='fontaine':cues.append((total,'pipe_squeaking_bg.qcp',.16))
            total+=end-first
    print('Part 2 at',split/FPS,'seconds. Total',total/FPS,flush=True)
    (src/'timeline.json').write_text(json.dumps(timeline))
    subprocess.run(['node',HERE/'overlay.cjs',player,src],check=True)
    ff('-i',src/'ocean.png','-i',src/'rim.svg','-filter_complex',
       '[0]scale=1280:720[bg];[bg][1]overlay','-frames:v',1,src/'back.png')
    # Use the actual worker event timestamps for effects; lay the score under both chapters.
    streams=[]
    mix=[]
    for i,(frame,sample,gain) in enumerate(cues):
        streams.extend(['-i',src/(sample+'.mp3')])
        fade=f'afade=out:st={split/FPS-1}:d=1,' if i==0 else ''
        mix.append(f'[{i}:a]aresample=44100,volume={gain},{fade}adelay={round(frame*1000/FPS)}[a{i}]')
    mix.append(''.join(f'[a{i}]' for i in range(len(cues)))+
        f'amix=inputs={len(cues)}:normalize=0,apad,atrim=end={total/FPS},afade=in:d=0.4,'+
        f'afade=out:st={total/FPS-1.4}:d=1.4,alimiter=limit=0.94:level=false:latency=true[a]')
    ff(*streams,'-filter_complex',';'.join(mix),'-map','[a]',src/'sound.wav')
    select='+'.join(f'eq(n,{n})' for n in stills)
    tail=f",fade=out:{total-15}:15" if fade_tail else ""
    graph=('[1]scale=800:600:flags=neighbor[game];[0][game]overlay=240:60:shortest=1[screen];'
           '[screen][2]overlay=shortest=1,split=2[base][still];'
           f"[still]select='{select}'[shots];[base]fade=in:0:8{tail}[v]")
    ff('-filter_complex_threads',3,'-loop',1,'-framerate',FPS,'-i',src/'back.png',
       '-f','rawvideo','-pix_fmt','rgb565le','-s','320x240','-framerate',FPS,'-i',src/'film.raw',
       '-framerate',FPS,'-i',src/'ui%04d.svg','-i',src/'sound.wav',
       '-filter_complex',graph,'-map','[v]','-map','3:a','-c:v','libx264','-pix_fmt','yuv420p',
       '-crf',15,'-preset','veryfast','-threads',4,'-c:a','aac','-b:a','128k',
       '-movflags','+faststart',dest/'Rapture-Touch.mp4',
       '-map','[shots]','-fps_mode','vfr','-threads',2,dest/'Rapture-%02d.png')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('player',type=Path)
    p.add_argument("--trailer",type=Path,metavar="QR_JPEG",help="Also make the 95-second trailer with this GitHub QR code")
    p.add_argument('--out',type=Path,default=HERE/'out')
    args=p.parse_args()
    with tempfile.TemporaryDirectory(dir=HERE) as tmp:
        def capture(scene):
            subprocess.run(['node',HERE/'capture.cjs',args.player,scene,tmp],check=True)
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(capture,dict.fromkeys(['audio']+[c[0] for c in cuts])))
        render(args.player,Path(tmp),args.out)
        if args.trailer:
            from choices import preview
            with ThreadPoolExecutor(4) as pool:
                list(pool.map(capture,['art','pipes','bank','rush','w-90','carriage',*'ABCD']))
            preview(args.player,Path(tmp),args.out)
            subprocess.run(['node',HERE/'trailer.cjs',tmp,args.out/'Rapture-Touch.mp4',
                            args.trailer,args.out/'Return-to-Rapture-V4.mp4'],check=True)
