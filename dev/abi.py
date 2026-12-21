# Only the vtable positions are needed from the supplied SDK reference.
import re,sys,json,pathlib
src=pathlib.Path(sys.argv[1])/'src/brew'
slots={}
for name in ('aee_helpers','aee_slots'):
 for key,items in re.findall(r'pub const (\w+): &\[&str\] = &\[(.*?)\];', (src/(name+'.rs')).read_text(),re.S):
  if key in 'HELPERS SHELL FILE FILEMGR DISPLAY BITMAP MEDIA MEDIAUTIL HEAP SOUND MEMASTREAM IMAGE SOUNDPLAYER'.split():slots[key]=re.findall(r'"(\w+)"',items)
print('const slots = '+json.dumps(slots,indent=1)+';')
