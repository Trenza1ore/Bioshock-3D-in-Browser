"""Inspect the exact game resources mounted by the player."""
from pathlib import Path
import gzip,struct,sys
src=Path(__file__).resolve().parent.parent/'dist'
dst=Path(sys.argv[1])
dst.mkdir(parents=True,exist_ok=True)
if list(dst.iterdir()):raise ValueError('Choose an empty directory')
for bundle in ('game.bin','sound.bin','part2.bin'):
    with gzip.open(src/bundle,'rb') as f:
        while header:=f.read(5):
            n,length=struct.unpack('<BI',header)
            name=f.read(n).decode()
            if not name or name in ('.','..') or Path(name).name!=name:raise ValueError(name)
            data=f.read(length)
            if len(data)!=length:raise ValueError('Truncated record')
            with (dst/name).open('xb') as out:out.write(data)
