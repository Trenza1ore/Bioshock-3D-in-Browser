"""Check the packed Part 2 props, shop categories, diary indices and gene IDs."""
import gzip,json,struct
from pathlib import Path
from collections import Counter
from part2 import convert_level,separator
import sys

def audit():
    raw=gzip.decompress((Path(__file__).resolve().parents[1]/'dist/part2.bin').read_bytes())
    files={}
    while raw:
        size,length=struct.unpack_from('<BI',raw)
        files[raw[5:5+size].decode()]=raw[5+size:5+size+length]
        raw=raw[5+size+length:]
    totals=Counter()
    chapters=json.loads(files['story.json'])
    catalog=json.loads(files['areas.json'])
    assert len(catalog)==len(chapters)==10
    native={3,5,7,12,18,25,27,29,32,39,40,41,42,43}
    missions={49,50,53,54,55,56}
    shops=['Circus_Values','power_to_peoples','Gatherer_garden','Gene_Bank','Bot_shutdown_panel']
    for idx,entries in enumerate(catalog):
        _,offset,n=next(e for e in entries if e[0].endswith('.lvl'))
        level=files['areas.bin'][offset+8:offset+8+n]
        blocks=level.decode('latin1').replace('\r','').split(separator)
        name=blocks[0].splitlines()[2]
        if len(sys.argv)>1:
            source=(Path(sys.argv[1])/(name+'.lvl')).read_bytes()
            assert level==convert_level(source)[0],name
        for block in blocks:
            a=block.split('{\n')[-1].splitlines()
            if not a:continue
            if a[0]=='props':
                kind=int(a[3])
                assert kind in native|missions,(name,a[:4])
                totals['mission' if kind in missions else 'native']+=1
                if kind==25:
                    assert 1<=int(a[7])%100<=len(chapters[idx]['diaries']),(name,a[7])
                    totals['diaries']+=1
            elif a[0]=='GeneticMode':
                assert idx==0 and a[3:5]==['4','1']
                totals['genes']+=1
            elif a[0]=='vendingMachine':
                assert 1<=int(a[2])<=5 and a[1].startswith('VM_'+shops[int(a[2])-1]+'_')
                totals['shops']+=1
    assert totals==dict(native=65,mission=7,diaries=20,genes=1,shops=29),totals
    print('Part 2 record checks passed',dict(totals))

if __name__=='__main__':audit()
