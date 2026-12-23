"""Mux the actual worker captures with samples from the shipped sound pack."""
import gzip,json,re,base64,subprocess,struct,array
from pathlib import Path
folder=Path('native/take18')
record=json.loads((folder/'audio.json').read_text())
sounds=json.loads(Path('native/audio.json').read_text())
pack=json.loads(re.search(r'window.packaged=(.*?);\n',Path('game.html').read_text())[1])
blob=gzip.decompress(base64.b64decode(pack['sound']))
assert blob[5:14]==b'audio.bin'
bank=blob[14:]
rate=24000
names={'friendly':'security_bot_hacked_whir','deploy':'security_bot_activate','sentry':'bot_fire','needle':'little_sister_insert_needle','drain':'little_sister_extract_adam','charge':'electrobolt','ignite':'incinerate','throw':'grenade_launcher_fire','blast':'grenade_explosion','hit':'enemy_electrocuted'}
def byname(n):return next((k for k,v in sounds.items() if v[3]==n+'.qcp'),None)
samples={};events=[]
for ms,kind,msg in record['sfx']:
 offset=max(0,(ms-record['startClock']-50)*rate//1000)
 if kind=='voltage':
  key=byname(names.get(msg,''));gain=.72;channel=-704 if msg=='sentry' else -701 if msg in ('charge','ignite') else -703 if msg=='needle' else -702
 else:
  channel,key=msg[:2];volume=msg[2] if len(msg)>2 else 0;gain=min(1,(volume or 40)/50)
 events.append((offset,key,channel,gain))
mix=[0.]*(record['t']*rate//20)
until={}
for offset,key,ch,gain in reversed(events):
 end=min(len(mix),until.get(ch,len(mix)));until[ch]=offset
 if key not in sounds:continue
 if key not in samples:
  start,length=sounds[key][:2]
  data=subprocess.run(['ffmpeg','-loglevel','error','-i','pipe:0','-ar',str(rate),'-ac','1','-f','s16le','pipe:1'],input=bank[start:start+length],stdout=subprocess.PIPE,check=True).stdout
  samples[key]=array.array('h',data)
 for i,v in enumerate(samples[key][:max(0,end-offset)]):mix[offset+i]+=v*gain
audio=folder/'sound.pcm'
audio.write_bytes(array.array('h',[int(max(-32767,min(32767,v))) for v in mix]).tobytes())
