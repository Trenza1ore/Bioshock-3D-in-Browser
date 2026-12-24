"""Build an optional texture and character overlay for the 7705 game bundle."""
# python dev/enhance.py game.bin "release builds.zip" "data files.zip" dist/game.bin
import json
from pathlib import Path
import zipfile,io,struct,gzip,sys
from PIL import Image
def records(buf):
 p=8
 for i in range(struct.unpack_from('<I',buf,4)[0]):
  typ,_,size,l=struct.unpack_from('<HIII',buf,p)
  name=buf[p+14:p+14+l].decode()
  off=struct.unpack_from('<I',buf,p+14+l)[0]
  yield name,typ,size,off,p
  p+=18+l
def convert(data,base):
 im=Image.open(io.BytesIO(data)).convert('RGB')
 print(im.size)
 im=im.quantize(colors=255)
 w,h=im.size
 out=bytearray(base[:1074])
 out[54:]=b''.join(bytes((b,g,r,0)) for r,g,b in zip(*[iter(im.getpalette())]*3)).ljust(1020,b'\0')
 out+=im.transpose(Image.Transpose.FLIP_TOP_BOTTOM).tobytes()+b'\0\0'
 for pos,num in [(2,len(out)),(18,w),(22,h),(34,w*h+2)]:struct.pack_into('<I',out,pos,num)
 return out

if len(sys.argv)!=5:
 raise SystemExit('Expected base game.bin, release ZIP, data ZIP and output path')
_,original,release,levels,output=sys.argv
def entries(blob):
 p=0
 while p<len(blob):
  l,size=struct.unpack_from('<BI',blob,p);p+=5
  name=blob[p:p+l].decode();p+=l;yield name,blob[p:p+size];p+=size
def append(name,data):
 return struct.pack('<BI',len(name),len(data))+name.encode()+data
base=gzip.decompress(Path(original).read_bytes())
files=dict(entries(base))
if 'enhanced.bin' in files:
 raise SystemExit('Use the unmodified 7705 game.bin as input')
meta=[];data=bytearray()
def source(i):
 z=zipfile.ZipFile(release if i==1 else levels)
 hi=z.read(next(n for n in z.namelist() if ('vx10000' if i==1 else 'vx9400') in n and n.endswith(f'bio{i}.dat')))
 return {n:hi[o+8:o+8+s] for n,_,s,o,_ in records(hi)}
models='''babyjane_splicer_idle bigdaddy_bouncer_alert littlesister_alert splicer_bread grossman_splicer ladysmith_splicer_idle steinman_idle
audio_diary combat_tonic dollar_bills engineering_tonic eve_hypo_syringes turret_top turret_bottom turret_blast fox_mask lock_chain physical_tonic plasmids revolver safe teddy_bear trash_can wrench
first_aid_kit grenadelauncher machinegun securitybot_idle securitycamera securitycamera_base syringes'''.split()
textures='''splicer_babyjane bigdaddy_bouncer littlesister splicer_bread splicer_dr_grossman splicer_ladysmith steinman
jhony deadbody_babyjane_burn deadbody_bread_burn deadbody_dr.grossman_burn deadbody_ladysmith_burn deadboody_streinman_burn
weapons hand_material shotgun grenadelauncher turret littlesister_after_rescuing'''.split()
def entry(i,n,t,s,o,b,mode='hd'):
 key=f'bio{i}.dat'
 src=files[key]
 idx=files['arrival'].find(struct.pack('<4I',t,s,len(n),o))-8-struct.unpack_from('<I',files['arrival'])[0]
 assert idx>0,(n,idx)
 meta.append([i,idx,s,o,len(data),len(b),mode,n])
 data.extend(src[o:o+2]+struct.pack('<I',len(b))+src[o+6:o+8]+b)
for i in (1,2,3,4,5,6):
 high=source(i);buf=files[f'bio{i}.dat']
 for n,t,s,o,p in records(buf):
  if n.endswith('.bmp') and n[:-4] in textures:
   entry(i,n,t,s,o,convert(high[n[:-3]+'png'],buf[o+8:o+8+s]))
  if n.endswith('.m3d') and n[:-4] in models:
   b=high[n]
   old=buf[o+8:o+8+s]
   # These two meshes have normals or alpha bytes the Nokia renderer doesn't use.
   if n in ('first_aid_kit.m3d','grenadelauncher.m3d'):
    stride=23 if n.startswith('first') else 18
    start=48+b[11];count=struct.unpack_from('<I',b,start-4)[0]
    points=[b[j:j+stride] for j in range(start,start+count*stride,stride)]
    head=bytearray(b[:start]);head[4]=2;head[-10:-4]=bytes([0,1,0,0,0,0])
    b=head+b''.join(pt[:12]+pt[-2:] for pt in points)+b[start+count*stride:]
   if b'.bmp' in old:b=b.replace(b'.png',b'.bmp')
   entry(i,n,t,s,o,b)
rosie=source(5)
for i in (1,3):
 buf=files[f'bio{i}.dat']
 for n,t,s,o,p in records(buf):
  if n=='bigdaddy_bouncer.bmp':
   payload=convert(rosie['bigdaddyrosie.png'],buf[o+8:o+8+s])
  elif n=='bigdaddy_bouncer_alert.m3d':
   payload=rosie['bigdaddy_rosie_alert.m3d']
   q=18
   for j in range(payload[17]):q+=1+payload[q]
   payload=payload[:17]+bytes(1)+payload[q:]
   payload=payload.replace(b'\x11bigdaddyrosie.png',b'\x14bigdaddy_bouncer.png')
  elif n=='bigdaddy_bouncer_mask.m3d':
   # Rosie has no Bouncer helmet lights.
   payload=bytearray(buf[o+8:o+8+s])
   start=48+payload[11]
   for j in range(struct.unpack_from('<I',payload,start-4)[0]):
    payload[start+j*17:start+j*17+12]=bytes(12)
  elif n.startswith('bigdaddy_bouncer_') and n.endswith('.a3d'):
   clip=n.replace('bouncer','rosie')
   if clip not in rosie:
    clip='bigdaddy_rosie_'+('push' if 'push' in clip else 'die' if 'die' in clip else 'alert')+'.a3d'
   payload=rosie[clip]
  else:continue
  entry(i,n,t,s,o,payload,'rosie')
print(len(meta),len(data))
Path(output).write_bytes(gzip.compress(base+append('enhanced.json',json.dumps(meta).encode())+append('enhanced.bin',data),compresslevel=5,mtime=0))
