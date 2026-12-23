from render import *
from choices import encounters
import sys,shutil
p=Path(sys.argv[1]).resolve()
src=Path('work').resolve();out=Path('out').resolve()
out.mkdir(exist_ok=True);src.mkdir(exist_ok=True)
def capture(name):
 if (src/(name+'.done')).exists():return
 subprocess.run(['node',HERE/'capture.cjs',p,name,src],check=True)
 (src/(name+'.done')).touch()
if 'capture' in sys.argv:
 with ThreadPoolExecutor(4) as pool:
  list(pool.map(capture,'deep w-90 carriage audio art pipes C bank rush metro neon shotgun rescue'.split()))
if 'base' in sys.argv:
 encounters(p,src,out)
 # Conform the original selected rescue take using the V4 descent algorithm.
 if not (src/'saved.raw').exists():
  drop=json.loads((src/'C.drop').read_text());start,end=drop['begin'],drop['rescuedAt'];chains=[]
  h=drop['heights'][:-1]
  for i,y in enumerate(h):
   prev=max((c for c in chains if h[c[-1]]>y),key=len,default=[])
   chains.append(prev+[i])
  descent=max(chains,key=len)
  idx=list(range(start-9,start))+[start+descent[round(i*(len(descent)-1)/25)] for i in range(26)]+list(range(end,end+15))
  data=(src/'C.raw').read_bytes()
  (src/'saved.raw').write_bytes(b''.join(data[i*153600:(i+1)*153600] for i in idx))
 # Only render shots retained in this edit.
 shots=[('rescue',0,56,'3A','Neptune’s|Bounty',44),('metro',0,35,'II','Part 2',None),('metro',11,53,'5A','Fort Frolic',32),('neon',22,64,'8B','Mercury|Suites',42),('shotgun',3,35,'9','Point|Prometheus',21)]
 render(p,src,out,shots,fade_tail=False)
if 'boss' in sys.argv:
 base=src/'encounter';base.mkdir(exist_ok=True)
 track=json.loads((base/'audio.json').read_text())['controls']
 states=[]
 for i,(mode,x,y,*held) in enumerate(track):
  for frame in track[max(i-3,0):i]:held+=frame[3:]
  if 212<=i<221:held.append('fire')
  states.append(dict(axis=[x,y],keys=held,goal={'title':'Fontaine'} if i>=285 else None))
 (base/'boss.json').write_text(json.dumps(dict(states=states)))
 (base/'timeline.json').write_text(json.dumps([dict(name='boss',first=0,end=len(track),part=2,title='Fontaine',code='11')]))
 subprocess.run(['node',HERE/'overlay.cjs',p,base],check=True)
 ff('-i',base/'ocean.png','-i',base/'rim.svg','-filter_complex','[0]scale=1280:720[bg];[bg][1]overlay','-frames:v',1,base/'back.png')
 ff('-filter_complex_threads',2,'-loop',1,'-framerate',20,'-i',base/'back.png','-f','rawvideo','-pix_fmt','rgb565le','-s','320x240','-framerate',20,'-i',base/'boss.raw','-framerate',20,'-i',base/'ui%04d.svg','-filter_complex','[1]scale=800:600:flags=neighbor[game];[0][game]overlay=240:60:shortest=1[screen];[screen][2]overlay=shortest=1[v]','-map','[v]','-frames:v',len(track),'-c:v','libx264','-crf',13,'-threads',3,'-preset','veryfast','-pix_fmt','yuv420p',base/'fight.mp4')
