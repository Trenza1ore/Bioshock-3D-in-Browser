"""Extract the two illustrated endings from Part 2 without re-encoding."""
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import sys
from resources import entries

root=Path(__file__).resolve().parent.parent/'dist'/'scenes'
root.mkdir(exist_ok=True)
with ZipFile(sys.argv[1]) as outer, ZipFile(BytesIO(outer.read('development builds.zip'))) as archive, TemporaryDirectory(dir=Path.cwd()) as temp:
    dat=Path(temp)/'bioshock3d.dat'
    dat.write_bytes(archive.read('development builds/bioshock3d - part2 (x86)/bioshock3d_2/bioshock3d.dat'))
    files={Path(name).name:data for _,_,name,data in entries(dat)}
    for ending,count in [('good',6),('bad',7)]:
        for i in range(1,count+1):
            name=f'cutscene_{ending}end_{i}.png'
            data=files[name]
            assert data[16:24]==b'\0\0\1\0\0\0\1\0'
            (root/name).write_bytes(data)
