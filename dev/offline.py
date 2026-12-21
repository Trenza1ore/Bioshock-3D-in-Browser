"""Package the stand-alone offline distribution. No HTTP server is needed."""
from pathlib import Path
import json,base64,sys
root=Path(__file__).resolve().parent.parent/'dist'
def encode(path):return base64.b64encode((root/path).read_bytes()).decode()
def txt(path):return (root/path).read_text()
css=txt('game.css')
for path,kind in [('jost.ttf','font/ttf'),('bebas.ttf','font/ttf'),('rapture.png','image/png')]:
 css=css.replace('url('+path+')','url(data:'+kind+';base64,'+encode(path)+')')
html=txt('index.html').replace('<link rel="stylesheet" href="game.css">','<style>'+css+'</style>')
worker='\n'.join(txt(name+'.js') for name in ('abi','spans','arm','brew','levels','story','runner'))
head='<!--\nOffline port of BioShock 3D Mobile (BREW 1.5.2.1, Nokia 7705) with Part 2 development maps\nThe supplied game is © Take-Two Interactive Software.\nBREW ABI reference: Brew2Droid / Zeebx.\nFonts and notices\n'+txt('Jost-OFL.txt')+'\n'+txt('Bebas-OFL.txt')+'\n-->\n'
html=html.replace('<script src="io.js"></script>',head+'<script type="text/plain" id="workerSource">\n'+worker+'</script>\n<script>\nwindow.workerCode=document.getElementById("workerSource").textContent;\nwindow.packaged='+json.dumps({name:encode(name+'.bin') for name in ['game','sound','part2']})+';\n'+txt('io.js')+'</script>')
stills={p.name:'data:image/png;base64,'+encode(p) for p in sorted((root/'scenes').glob('*.png'))}
html=html.replace('<script src="cinema.js"></script>','<script>\nwindow.stills='+json.dumps(stills)+';\n'+txt('cinema.js')+'</script>')
html=html.replace('<script src="compass.js"></script>','<script>\n'+txt('compass.js')+'</script>')
html=html.replace('<script src="controls.js"></script>','<script>\n'+txt('controls.js')+'</script>')
Path(sys.argv[1]).write_text(html)
