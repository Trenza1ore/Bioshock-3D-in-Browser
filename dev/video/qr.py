import sys
sys.path.insert(0,'/usr/share/kicad/scripting/plugins')
from kicad_qrcode import QRCode,ErrorCorrectLevel
from PIL import Image,ImageDraw
q=QRCode();q.setErrorCorrectLevel(ErrorCorrectLevel.H);q.setTypeNumber(6);q.addData("https://github.com/Trenza1ore/Bioshock-3D-in-Browser");q.make()
n=len(q.modules);w=(n+8)*20
a=Image.new("RGB",(w,w),'white');d=ImageDraw.Draw(a)
for j,row in enumerate(q.modules):
 for i,v in enumerate(row):
  if v:
   x,y=(i+4)*20,(j+4)*20
   d.ellipse((x-1,y-1,x+20,y+20),'black')
for i,j in [(0,0),(n-7,0),(0,n-7)]:
 x,y=(i+4)*20,(j+4)*20
 for b,c in [(0,'black'),(20,'white'),(40,'black')]:d.rounded_rectangle((x+b,y+b,x+139-b,y+139-b),radius=20,fill=c)
a.save("qr.png")
