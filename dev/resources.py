"""Read the directory of a supplied Indiagames data pack."""
from pathlib import Path
from struct import unpack_from
import sys
def entries(path):
    data=Path(path).read_bytes()
    version,count=unpack_from('<II',data)
    pos=8
    for _ in range(count):
        key,kind,size,n=unpack_from('<IHII',data,pos)
        pos+=14
        name=data[pos:pos+n].decode()
        pos+=n
        offset,=unpack_from('<I',data,pos)
        pos+=4
        if offset+8+size>len(data):raise ValueError(name)
        yield key,kind,name,data[offset+8:offset+8+size]
if __name__=='__main__':
    for pack in sys.argv[1:]:
        for key,kind,name,item in entries(pack):
            print(Path(pack).name,key,kind,name,len(item))
