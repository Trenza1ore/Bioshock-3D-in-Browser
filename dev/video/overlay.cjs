// Rebuild the touch layout at a fixed video size from the standalone player's assets.
const fs=require('fs'),path=require('path'),vm=require('vm');
const [player,dir]=process.argv.slice(2),html=fs.readFileSync(player,'utf8');
const file=n=>path.join(dir,n);
const compass=vm.runInNewContext(html.slice(html.indexOf('const compassCenter='),html.indexOf('let lastCompass='))+';compassSVG');
fs.writeFileSync(file('ocean.png'),Buffer.from(html.match(/\.ocean\{.*?data:image\/png;base64,([\w+/=]+)/)[1],'base64'));
const gold='#edc781',aqua='#89f8e9',ivory='#fff0cb';
const symbols=html.slice(html.indexOf('<symbol id='),html.indexOf('</defs>'));
function icon(id,x,y,w,color=gold){
 const shape=symbols.split('<symbol id="'+id+'"')[1].split('</symbol>')[0].split('>').slice(1).join('>');
 return '<g transform="translate('+x+' '+y+') scale('+w/(id==='city'?64:24)+')" stroke="'+color+'" color="'+color+'" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" fill="none">'+shape+'</g>'
}
function label(x,y,s,size=19,c=ivory){
 return '<text text-anchor="middle" x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" font-family="Bebas Neue, DejaVu Sans" letter-spacing="1">'+s.replaceAll('&','&amp;')+'</text>'
}
const circle=(x,y,r,fill,stroke='none',width=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const box=(x,y,w,h,fill,stroke=gold,r=4)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" rx="'+r+'"/>';
const defs='<defs><linearGradient id="brass" x2=".4" y2="1"><stop stop-color="#fff4bf"/><stop offset=".45" stop-color="#a97940"/><stop offset=".7" stop-color="#513a22"/><stop offset="1" stop-color="#f2ce87"/></linearGradient><radialGradient id="jade" cx=".36" cy=".18" r=".86"><stop stop-color="#497e79"/><stop offset=".53" stop-color="#194343"/><stop offset="1" stop-color="#071e25"/></radialGradient><radialGradient id="honey" cx=".4" cy=".2" r=".88"><stop stop-color="#fff2c5"/><stop offset=".72" stop-color="#deb26c"/><stop offset="1" stop-color="#986538"/></radialGradient></defs>';
const brass='url(#brass)',jade='url(#jade)',honey='url(#honey)';
function stick([a,b]){
 let s=circle(120,533,92,brass,'#0b1719',4)+circle(120,533,88,'#0c282c');
 for(let i=0;i<48;i++)s+='<path transform="rotate('+7.5*i+' 120 533)" d="M120 448v4" stroke="#b6935b"/>';
 for(let i=0;i<4;i++)s+='<path transform="rotate('+90*i+' 120 533)" d="M110 469l10 -12 10 12 -10 -3Z" fill="'+gold+'"/>';
 const len=Math.hypot(a,b),scale=len?39*(.18+.82*len)/len:0,x=120+scale*a,y=533+scale*b;
 return s+circle(120,533,57,'#051419',len?aqua:gold,2)+circle(x,y+4,51,'#031014')+circle(x,y,50,brass)+circle(x,y,44,jade,'#081c22',2)+circle(x,y,25,'none',len?aqua:'#567c77')+label(120,662,'MOVE',18)
}
function controls(keys){
 let s='';
 for(const [key,id,title,x,y,r] of [['plasmid','bolt','Plasmid',1100,396,36],['weapon','pistol','Weapon',1215,396,36],['ok','crouch','Crouch',1090,496,34],['use','hand','Use',1102,595,36],['fire','target','Attack',1204,543,52]]){
  const active=keys.includes(key),attack=key==='fire',c=active||attack?'#102323':key==='plasmid'||key==='use'?aqua:ivory;
  if(active)s+=circle(x,y,r+13,'none',aqua,4);
  const radius=active?r*.92:r,w=attack?39:25;
  s+=circle(x,y,r+6,'#07141b','#041417',4)+circle(x,y,r+4,brass,gold)+circle(x,y,r+1,'#06191d')+circle(x,y,radius,active?aqua:attack?honey:jade)+circle(x,y,radius-4,'none',active?'#346859':'#caaf73')+icon(id,x-w/2,y-w*.77,w,c)+label(x,y+(attack?29:21),title,attack?21:15,c)
 }
 return s
}
const frame=box(229,49,822,622,brass,'#061219',9)+box(232,52,816,616,'#051919','#c99450',7)+box(237,57,806,606,'black',gold,3);
const top=icon('city',27,13,43)+label(146,39,'BIOSHOCK 3D',28,gold)+icon('gamepad',875,15,25)+label(950,35,'Controls',18)+icon('gear',1006,15,24)+label(1078,35,'Settings',18)+icon('volume',1164,15,24)+icon('full',1224,15,24);
const bottom=['Reload','Ammo','Heal'].map((n,i)=>box(456+126*i,680,114,32,'#09262a')+icon(['reload','ammo','plus'][i],468+126*i,686,20)+label(529+126*i,702,n,17)).join('');
function svg(s){return '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">'+defs+s+'</svg>'}
fs.writeFileSync(file('rim.svg'),svg('<rect width="1280" height="720" fill="#001316" opacity=".49"/>'+frame));
const timeline=JSON.parse(fs.readFileSync(file('timeline.json')));
let i=0;
for(const {name,first,end,part,title,code} of timeline){
 const {states}=JSON.parse(fs.readFileSync(file(name+'.json')));
 for(const {axis,keys,arrow,goal} of states.slice(first,end)){
  const movie=name==='deep',vista=['neon','skyline'].includes(name);
  if(name==='metro'&&code==='II'){
   const card=box(240,60,800,600,'#041c20','none',0)+box(265,85,750,550,'none','#977742')+icon('city',560,181,160)+label(640,363,'B I O S H O C K    3 D',28,aqua)+label(640,468,'PART  2',104,gold)+label(640,536,'Fort Frolic   /   Hephaestus   /   Olympus Heights   /   Point Prometheus',22);
   fs.writeFileSync(file('ui'+String(i++).padStart(4,'0')+'.svg'),svg(card));continue
  }
  let s=top+icon('plans',736,15,23)+label(806,35,'Dev · '+code,18);
  s+=label(120,131,'P A R T   '+part,21,aqua)+box(65,150,110,1,gold,'none',0);
  title.split('|').forEach((t,j)=>s+=label(120,194+j*34,t,30,gold));
  if(!movie){
   s+=stick(axis)+controls(keys)+bottom+box(1110,72,133,40,'#09262a')+icon('pauseGlyph',1125,80,24)+label(1194,99,'Pause');
   if(!vista&&arrow)s+='<g transform="translate(240 60) scale(2.5)">'+compass(arrow)+'</g>';
   if(!vista&&goal)s+=label(1160,162,'OBJECTIVE',17,gold)+label(1160,192,goal.title,Math.min(18,320/goal.title.length))
  }else s+=label(640,702,'Skip     ·     Hold to speed up',19);
  if('ABCD'.includes(name)&&name.length===1){
   s+=box(30,80,180,75,'#04171b',gold,5)+label(120,132,"TAKE   "+name,41,gold);
   if(goal?.rescued)s+=box(430,564,420,60,'#04171b',aqua,6)+label(640,604,"Auto rescue   ·   Back on solid ground",27,aqua);
  }
  fs.writeFileSync(file('ui'+String(i++).padStart(4,'0')+'.svg'),svg(s))
 }
}
