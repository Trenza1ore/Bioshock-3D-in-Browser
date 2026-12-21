"""Compare the mounted applet and level packs with the supplied game archive."""
from pathlib import Path
import gzip,struct,sys
from io import BytesIO
from zipfile import ZipFile
data={}
with gzip.open(Path(__file__).resolve().parent.parent/'dist/game.bin','rb') as file:
    while header:=file.read(5):
        n,length=struct.unpack('<BI',header)
        name=file.read(n).decode()
        data[name]=file.read(length)
with ZipFile(sys.argv[1]) as outer:
    for archive,folder,names in (
        ('release builds.zip','release builds/v.1.5.2.1 - Nokia 7705 - 320x240 BMP/278583/',
         ['bio3d.mod','bio1.dat','bio2.dat']),
        ('data files.zip','data files/vx9900 - 320x240 BMP/',[f'bio{i}.dat' for i in range(3,8)])
    ):
        with ZipFile(BytesIO(outer.read(archive))) as z:
            for name in names:
                if data[name]!=z.read(folder+name):raise ValueError('Mismatch in '+name)
                print(name,len(data[name]),'bytes match')
idx=data['bio3d.idx'].decode().splitlines()
assert idx[:2]==['INDX','7']
for f,n in zip(idx[2::2],idx[3::2]):assert len(data[f])==int(n)
print('All index lengths verified.')
