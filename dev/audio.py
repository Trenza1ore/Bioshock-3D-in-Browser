"""Prepare Web Audio clips from the game's QCELP and Standard MIDI resources."""
import subprocess,ctypes as C,os,glob,json,sys,pathlib,tempfile,struct
from pathlib import Path
def render(path,outfile):
 lib=C.CDLL('libfluidsynth.so.3')
 for name in ['settings','synth','player','file_renderer']:
  getattr(lib,'new_fluid_'+name).restype=C.c_void_p
 s=C.c_void_p(lib.new_fluid_settings())
 lib.fluid_settings_setnum(s,b'synth.sample-rate',C.c_double(24000))
 lib.fluid_settings_setstr(s,b'player.timing-source',b'sample')
 lib.fluid_settings_setstr(s,b'audio.file.name',str(outfile).encode())
 lib.fluid_settings_setint(s,b'synth.lock-memory',0)
 lib.fluid_settings_setnum(s,b'synth.gain',C.c_double(.6))
 v=C.c_void_p(lib.new_fluid_synth(s))
 if lib.fluid_synth_sfload(v,b'/usr/share/sounds/sf2/TimGM6mb.sf2',1)<0:raise ValueError('No soundfont')
 p=C.c_void_p(lib.new_fluid_player(v))
 lib.fluid_player_add(p,str(path).encode());lib.fluid_player_play(p)
 r=C.c_void_p(lib.new_fluid_file_renderer(v))
 while lib.fluid_player_get_status(p)==1:
  if lib.fluid_file_renderer_process_block(r)!=0:break
 lib.delete_fluid_file_renderer(r);lib.delete_fluid_player(p);lib.delete_fluid_synth(v);lib.delete_fluid_settings(s)
def clipkey(data):
 h=0
 for byte in data:h=(h*31+byte)&0xffffffff
 return '%d-%x'%(len(data),h)
def build(src,dst):
 out=bytearray();index={}
 for path in sorted(list(src.glob('*.qcp'))+list(src.glob('*.mid'))):
  midi=path.suffix=='.mid'
  with tempfile.TemporaryDirectory() as t:
   wav=Path(t)/'out.wav'
   if midi:render(path,wav)
   clip=subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(wav if midi else path),'-ac','1','-ar','24000' if midi else '8000','-f','mp3','-b:a','56k' if midi else '16k','-write_xing','0','-'])
   key=clipkey(path.read_bytes());index[key]=[len(out),len(clip),round(len(clip)*8/(56 if midi else 16)),path.name]
   out.extend(clip)
   print(path.name,key,len(clip),flush=True)
 (dst/'audio.bin').write_bytes(out)
 (dst/'audio.json').write_text(json.dumps(index,separators=(',',':')))
if __name__=='__main__':build(Path(sys.argv[1]),Path(sys.argv[2]))
