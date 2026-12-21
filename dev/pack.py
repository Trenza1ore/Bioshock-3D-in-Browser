"""Group byte-exact ROM resources for streaming into the browser."""
from pathlib import Path
import gzip,struct,sys
src=Path(sys.argv[1])
dist=Path(__file__).resolve().parent.parent/'dist'
def bundle(name,items):
 buf=bytearray()
 for f in items:
  data=(src/f).read_bytes()
  buf+=struct.pack('<BI',len(f),len(data))+f.encode()+data
 (dist/name).write_bytes(gzip.compress(buf,compresslevel=7,mtime=0))
bundle('game.bin',['bio3d.mod','bio3d.idx',*[f'bio{i}.dat' for i in range(1,8)],'5142.rgba','6487.rgba','audio.json','title','arrival'])
bundle('sound.bin',['audio.bin'])
