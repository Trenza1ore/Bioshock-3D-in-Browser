"""Make two independent preview reels. The main trailer stays untouched."""
from render import HERE,render,Path,ThreadPoolExecutor,subprocess,tempfile,argparse,json

def encounters(player,src,out):
    # The first fight runs continuously through the stairs, turn and two impacts.
    shots=[('w-90',4,42,'1A','Bathysphere|Station',24),
           ('w-90',48,115,'1A','Welcome to|Rapture',100),
           ('carriage',36,99,'1B','Kashmir|Restaurant',74)]
    render(player,src,src/'first',shots,[(0,'title_music.mid',.22),(0,'ambience.qcp',.085)],fade_tail=False)
    (src/'first/Rapture-Touch.mp4').replace(out/'Wrench-and-Carriage-V4.mp4')
def rescues(player,src,out):
    takes=[]
    cues=[(0,'jhonycutscene_bg.mid',.25)]
    for k,(code,title) in zip('ABCD',[('8B','Olympus|Heights'),('6A','Hephaestus'),('10','Proving|Grounds'),('11','Fontaine')]):
        data=json.loads((src/(k+'.drop')).read_text())
        clip=json.loads((src/(k+'.json')).read_text())
        start,end=data['begin'],data['rescuedAt']
        assert clip['rescuedAt']==end
        # Longest strictly descending subsequence, excluding the return frame.
        chains=[]
        h=data['heights'][:-1]
        for i,y in enumerate(h):
            prev=max((c for c in chains if h[c[-1]]>y),key=len,default=[])
            chains.append(prev+[i])
        descent=max(chains,key=len)
        def sample(a,n):return [a[round(i*(len(a)-1)/(n-1))] for i in range(n)]
        indices=sample(list(range(start-20,start)),20)+sample([start+i for i in descent],28)+list(range(end,end+22))
        assert len(indices)==70 and min(indices)>=0
        with (src/(k+'.raw')).open('rb') as inp,(src/(k+'.tmp')).open('wb') as dst:
            for i in indices:
                inp.seek(i*153600)
                dst.write(inp.read(153600))
        (src/(k+'.tmp')).replace(src/(k+'.raw'))
        clip['states']=[clip['states'][i] for i in indices]
        for i,state in enumerate(clip['states']):
            state['goal']={'title':'Auto rescue','rescued':i>=48}
            state['arrow']=None
        clip['track']=[]
        (src/(k+'.json')).write_text(json.dumps(clip))
        t=70*len(takes)
        cues.extend([(t+19,'debris_fall.qcp',.21),(t+48,'player_resurrected.qcp',.19)])
        takes.append((k,0,70,code,title,31))
    render(player,src,src/'second',takes,cues)
    (src/'second/Rapture-Touch.mp4').replace(out/'Rescue-Options.mp4')
    export_clips(out)
def preview(player,src,out):
    encounters(player,src,out)
    rescues(player,src,out)

def export_clips(out):
    for i, name in enumerate(['A-Olympus-Heights','B-Hephaestus','C-Proving-Grounds','D-Fontaine']):
        subprocess.run(['ffmpeg','-v','error','-y','-ss',str(5*i),'-i',out/'Rescue-Options.mp4',
                        '-t','5','-af','afade=in:d=0.08,afade=out:st=4.75:d=0.25',
                        '-c:v','libx264','-threads','4','-crf','14','-preset','veryfast',
                        '-c:a','aac','-b:a','128k','-movflags','+faststart',
                        out/('Rescue-'+name+'.mp4')],check=True)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('player',type=Path)
    args=p.parse_args()
    out=HERE/'out'
    out.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=HERE) as tmp:
        def capture(scene):
            subprocess.run(['node',HERE/'capture.cjs',args.player,scene,tmp],check=True)
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(capture,['audio','w-90','carriage',*'ABCD']))
        preview(args.player,Path(tmp),out)
