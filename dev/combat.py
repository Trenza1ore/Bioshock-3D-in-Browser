"""Run from the project root after rebuilding part2.bin.
Reuse the handset's sectors and actor records. Replace only the player,
encounter group and proximity trigger in each temporary level.
"""
import gzip,json,struct
from pathlib import Path
def unpack():
 for k in ['game','part2']:
  b=gzip.decompress(Path('dist/'+k+'.bin').read_bytes());p=0
  while p<len(b):
   n,s=struct.unpack_from('<BI',b,p);p+=5
   yield b[p:p+n].decode(),b[p+n:p+n+s];p+=n+s
D=dict(unpack())
def records(b):
 p=8
 for _ in range(struct.unpack_from('<I',b,4)[0]):
  i,t,s,n=struct.unpack_from('<IHII',b,p);p+=14
  k=b[p:p+n].decode();p+=n
  o=struct.unpack_from('<I',b,p)[0];p+=4
  yield k,s,o,b[o+8:o+8+s]
L=[]
for i in range(1,8):
 for k,s,o,b in records(D['bio%d.dat'%i]):
  if k.endswith('.lvl') and k[0].isdigit():L.append(b)
for k,o,s in json.loads(D['areas.json'])[9]:
 if k.endswith('.lvl'):L.append(D['areas.bin'][o+8:o+8+s])
sep='#\n}\n'
def parse(b):
 a=b.decode('latin1').replace('\r','').split(sep);f=1+int(a[1].splitlines()[0])
 return a[:f],[r.split('{\n')[1].splitlines() for r in a[f:f+int(a[f].splitlines()[0])]]
def vec(p):return ' '.join(str(round(n*65536)) for n in p)
def move(x,i,p,yaw=0):
 old=list(map(int,x[i].split()))
 delta=[round(n*65536)-v for n,v in zip(p,old)]
 x[i]=vec(p);x[i+1]=vec([0,0,yaw])
 x[i+2]=' '.join(str(int(n)+delta[j%3]) for j,n in enumerate(x[i+2].split()))
def actor(tag):
 return next(x for i in (7,3,4) for x in parse(L[i])[1] if x[0].lower().endswith(tag))
def place(tag,p,n=1,yaw=0):
 x=actor(tag)
 # The ARM loader recognizes the Grossman tag and selects Steinman by name.
 if tag=='steinman':x[0]='box_splicer_dr_grossman'
 x[1]=x[1][:-1]+str(n)
 if 'splicer' in x[0]:
  move(x,6,p,yaw);x[9:10+int(x[9])]=['1',vec(p)]
  x[-3:]=['undefined','undefined','false']
 elif 'bigdaddy' in x[0]:
  move(x,5,p,yaw);x[4]='littlesister_'+str(n);x[9]=vec(p)
 elif tag=='littlesister':
  move(x,4,p,yaw);x[8]=vec(p)
 elif tag=='turret':
  move(x,3,p,yaw);x[18]=bounds;x[-1]='0'
 elif tag=='securitycamera':
  move(x,5,p,yaw);x[-3]=bounds
 else:move(x,5,p,yaw);x[10]=vec(p)
 group.append(x)
 return x[1]
def patrol(tag,protector,sister,route,body):
 # The Little Sister leads. The protector follows via the paired actor IDs.
 dad=place(tag,protector)
 place('littlesister',sister)
 group[-1][7:10]=[str(len(route)),*map(vec,route),dad]
 corpse=next(x for x in parse(L[3])[1] if x[1]=='Prop_corpse_babyjane')
 move(corpse,4,body)
 group.append(corpse)
def encounter(i):
 global group,bounds
 group=[]
 m=[1,3,3,4,7,7][i]
 a,_=parse(L[m]);a=a[:2]
 start=[(150,42,7),(-156,-855,-56),(-93,200,-36),(352,-18,-42),(0,-153,7),(0,-153,7)][i]
 player=a[1].splitlines();player[0]='1';move(player,2,start,110 if i==2 else (181 if i==3 else 180));a[1]='\n'.join(player)+'\n'
 bounds=vec([-95,-219,-15,95,15,65])
 if i==0:
  for n,x in enumerate([130,145,155,170]):place('babyjane' if n%2 else 'bread',(x,95+9*(n%2),2),1+n//2)
 if i==1:
  for j,t in enumerate(['grossman','steinman','ladysmith']):place(t,(-169+j*13,-806,-59))
 if i==2:
  patrol('bouncer',(-30,200,-44),(-20,212,-44),
         [(-8,260,-34),(-75,276,-34),(-110,263,-32),(-100,222,-34),(-19,212,-34)],(-104,214,-43))
  place('bouncer',(-45,192,-42),2)
 if i==3:
  patrol('rosie',(385,85,-40),(383,67,-41),
         [(383,45,-41),(335,27,-43),(383,19,-41),(386,135,-41),(383,85,-41)],(329,23,-48))
  place('rosie',(327,9,-46),2)
 if i==4:
  for n,x in enumerate([-25,25],1):
   place('securitybot',(x,-101,22),n);place('turret',(x*.78,-92,5),n)
  place('securitycamera',(0,-65,25))
 if i==5:
  place('bouncer',(0,-82,3));place('securitybot',(14,-98,23))
  for j,t in enumerate(['grossman','bread','babyjane','ladysmith']):place(t,(-24+16*j,-89,6))
 cmds=['SPAWN '+x[2 if x[0]=='props' else 1]+' 0 0' for x in group]
 trg=actor('ztrigger');trg[4:5+int(trg[4])]=[str(len(cmds)),*cmds]
 trg[-7]=vec(start);trg[-5]=vec([v+d for d in [-33,33] for v in start])
 group.append(trg)
 blocks=['{\n'+'\n'.join(x)+'\n' for x in group];blocks[0]=str(len(group))+'\n'+blocks[0]
 return sep.join([*a,*blocks,'0\n>"\n']).replace('\n','\r\n').encode()
path=Path('dist/part2.bin')
raw=gzip.decompress(path.read_bytes())
if 'combat0' in D:raw=raw[:raw.index(b'combat0')-5]
for i in range(6):
 b=encounter(i);raw+=struct.pack('<BI',7,len(b))+f'combat{i}'.encode()+b
# Map early encounters into the last handset slot which supports every weapon.
catalog=[]
for i,prefix in [(2,'01_welcome_to_rapture_b'),(4,'02_medical_pevilion_b')]:
 catalog.append([[k.replace(prefix,'04_smugglers_hideout'),o,s] for k,s,o,_ in records(D[f'bio{i}.dat']) if k.startswith(prefix) or k.endswith('.bmp') or 'steinman' in k])
b=json.dumps(catalog).encode()
path.write_bytes(gzip.compress(raw+struct.pack('<BI',11,len(b))+b'combat.json'+b,mtime=0))
