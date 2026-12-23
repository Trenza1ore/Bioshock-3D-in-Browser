'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),z=require('zlib');
const assets={},folder=process.argv[2]||'dist',html=folder.endsWith('.html')?fs.readFileSync(folder,'utf8'):null;
const bins=html&&JSON.parse(html.match(/window.packaged=(.*?);\n/)[1]);
for(const k of ['game','part2','sound']){
 const b=z.gunzipSync(html?Buffer.from(bins[k],'base64'):fs.readFileSync(path.join(folder,k+'.bin')));
 for(let p=0;p<b.length;){let n=b[p],s=b.readUInt32LE(p+1);p+=5;const key=b.toString('utf8',p,p+n);p+=n;assets[key]=new Uint8Array(b.slice(p,p+s));p+=s}
}
console.debug=()=>{};let t=0,callback,frame,mode,record=false,track=[],num=0,out;
let rescuedAt=0;
const clips=JSON.parse(Buffer.from(assets['audio.json']));
const host=Object.assign(global,{TextDecoder,TextEncoder,performance:{now:()=>t},setTimeout(fn){callback=fn;return 1},clearTimeout(){callback=null},postMessage({type,data,mode:m,arrow:a}){
 if(type==='frame'){frame=data;mode=m;arrow=a}
 if(type==='sound'&&record&&data[1])track.push([num,data[1],data[2]]);
 if(type==="objective")goal=data
 if(type==="rescued")rescuedAt=num;
 if(type==='error')throw Error(data)
}});
host.self=host;host.importScripts=(...files)=>files.forEach(f=>vm.runInThisContext(fs.readFileSync(path.join(folder,f),'utf8')));
if(html)vm.runInThisContext(html.split('id="workerSource">')[1].split('</script>')[0]);else host.importScripts('runner.js');
let axis=[0,0],held=new Set(),goal,arrow,states=[],level;
function msg(type,data){if(type==="move")axis=data;if(type==="key"){if(data[2])held.add(data[1]);else held.delete(data[1])}host.onmessage({data:{type,data}})}
msgInit();
function msgInit(){host.onmessage({data:{type:'init',files:assets}})}
const env=vm.runInThisContext('()=>({game,view:playerView(),entering})');
function tick(n=1,ms=72){for(let i=0;i<n;i++){t+=ms;callback();if(record)saveFrame()}}
function load(i){level=i;
 vm.runInThisContext('Math.random=(()=>{let seed=123;return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)})()');
 msg('level',i);for(let j=0;j<480&&env().entering;j++)tick(1,60);tick(12)
}
function key(k,on){msg('key',[k,k,on])}
function tap(k,n=4){key(k,true);tick();key(k,false);tick(n)}
function pose(){let {game:g,view:v}=env(),a=(v.cam+172)/4;let [x,h,y,u,w,r]=Array.from(g.W.slice(a,a+6),i=>i/65536);return [x,-y,h,Math.atan2(-u,r)*180/Math.PI,Math.asin(w)*180/Math.PI].map(i=>+i.toFixed(2))}
function point(x,y,h,yaw,pitch=0){
 let {game:g,view:v}=env(),a=(v.cam+172)/4;
 g.W.set([x,h,-y].map(i=>i*65536),a);
 let [,,,a0,b0]=pose();msg('look',[yaw-a0,b0-pitch]);tick(1,72)
}
function saveFrame(){fs.writeSync(out,frame);states.push({axis,keys:[...held],arrow,goal,level});num++}
function start(name){states=[];num=0;track=[];out=fs.openSync(path.join(dir,name)+'.raw','w');record=true}
function stop(name){record=false;fs.closeSync(out);fs.writeFileSync(path.join(dir,name)+'.json',JSON.stringify({rescuedAt,track:track.map(([i,id])=>[i,clips[id][3]]),states}))}

const scene=process.argv[3],dir=process.argv[4]||'tmp';
fs.mkdirSync(dir,{recursive:true});
// Track a camera through the original map. Advance once per camera position.
function travel(level,from,to,count){
 load(level);tick(215,80);
 const {game,view}=env();
 game.B[view.player+560]=0; // hide held item for the duration of this pass
 start(scene);record=false;
 for(let i=0;i<count;i++){
  const u=i/(count-1),s=u*(0.35+0.65*u*(3-2*u));
  point(...from.map((v,j)=>v+(to[j]-v)*s));
  saveFrame();
 }
 stop(scene)
}
function walk(n,x=0,y=-1){
 for(let i=0;i<n;i++){
  let gain=Math.min(1,(i+1)/5,(n-i)/4);
  msg('move',[x*gain,y*gain]);tick()
 }
 msg('move',[0,0])
}
function turn(n,angle,pitch=0){
 for(let i=0;i<n;i++){msg('look',[angle/n,-pitch/n]);tick()}
}
function press(k,n=3,wait=6){key(k,true);tick(n);key(k,false);tick(wait)}
function setup(l,w=0){
 load(l);tick(240,82);for(let i=0;i<w;i++)tap('weapon',24);start(scene)
}
function run(){
 switch(scene){
 case 'w-90':
  setup(0);point(113,302,-47,-90,-17);tick(14);walk(9,0,-.33);tap('use',22);
  point(145,228,-30,0,12);walk(32,0,-.73);turn(16,-90,-12);
  for(let i=0;i<2;i++)press('fire',4,5);tick(5);break;
 case 'carriage':{
  load(1);tick(240,82);
  point(123,319,56,Math.atan2(1,83)*180/Math.PI,-3);
  tick(10);tap('plasmid',14);start(scene);tick(5);
  walk(62,0,-.21);press('fire',3,5);press('weapon',3,2);
  walk(10,0,-.37);press('fire',3,3);
  // Stop immediately after the single impact. No pickup or second attack.
  tick(4);
  const events=track.map(([,id])=>clips[id][3]);
  if(!events.includes('enemy_electrocuted.qcp')||events.includes('pick_up.qcp')||
     events.filter(k=>k==='wrench_body_hit.qcp').length!==1)throw Error('Carriage events changed');
  break
 }
 case 'A':case 'B':case 'C':case 'D':{
  const [m,n,dist,pitch]={A:[13,11,90,11],B:[9,14,100,16],C:[15,20,110,21],D:[16,43,110,12]}[scene];
  load(m);tick(240,82);start(scene);if(scene!=='C')tick(5);walk(n,0,-.8);tick(scene==='C'?3:4);
  const [x,y,h,a,b]=pose(),begin=num,heights=[];
  for(let i=0;i<54&&!rescuedAt;i++){
   const u=i/32;
   const drop=scene==='C'?7+dist*(i/28)**2:13+2.8*i+dist*u*u*.28;
   point(x,y,h-drop,a,b+pitch*Math.min(1,u));
   heights.push(pose()[2]);
  }
  if(!rescuedAt)throw Error('No auto rescue');
  turn(10,0,b-pose()[4]);tick(12);
  fs.writeFileSync(path.join(dir,scene+'.drop'),JSON.stringify({begin,rescuedAt,heights}));break;
 }
 case 'pipes':{
  setup(2);point(-18,-156,13,90,-9);tick(18);tap('use',6);msg('hackChoice',0);tick(5);
  const taps=[[1,2],[1,2],[1,3],[0,5],[2,3],[2,3],[3,3],[3,4],[1,2],[3,5],[3,5]];
  for(const p of taps){msg('tile',p);tick(4);states.at(-4).tile=p}
  key('ok',true);tick(60);break
 }
 case 'art':{
  start(scene);saveFrame();stop(scene);
  const plans=new Map(),mapCodes=['1A','1B','2A','2B','3A','3B','4','5A','5B','6A','6B','7','8A','8B','9','10','11'];
  vm.runInNewContext(html.slice(html.indexOf('function readPlans('),html.indexOf('function chooseArea('))+';readPlans(assets)',{TextDecoder,plans,mapCodes,assets});
  for(const [id,bytes] of plans)fs.writeFileSync(path.join(dir,id+'.bmp'),bytes);
  const stills=JSON.parse(html.match(/window.stills=(.*?);?\n/)[1]);
  for(const k of ['good','bad'])fs.writeFileSync(path.join(dir,k+'.png'),Buffer.from(stills['cutscene_'+k+'end_1.png'].split(',')[1],'base64'));
  return
 }
 case 'fall':{
  setup(7);walk(11);
  const [x,y,h,a]=pose();
  point(x,y,h-46,a,15);tick(70);
  if(!rescuedAt)throw Error('Rescue failed');
  break
 }
 case 'surgery':
  setup(3,1);walk(29);turn(17,45);for(let i=0;i<6;i++)press('fire',3,8);break;
 case 'metro':
  setup(7);walk(75,0,-.78);press('weapon');walk(24);break;
 case 'control':
  setup(11,1);walk(52,0,-.74);turn(26,-56,8);break;
 case 'forge':
  setup(9,3);walk(26,0,-.65);turn(25,-72,13);walk(15);break;
 case 'fontaine':
  setup(16);walk(82,0,-.79);turn(14,0,18);tick(8);break;
 case "bolt":case "fire":
  load(14);tick(310,82);tap("weapon",22);tap("weapon",22);tap("plasmid",20);
  if(scene==="fire")tap("plasmid",22);tick(30);point(648,-114,9,89,15);
  start(scene);tick(6);press("fire",3,7);press("weapon",3,10);press("fire",29);break;
 case "shotgun":
  load(14);tick(310,82);for(let i=0;i<3;i++)tap("weapon",22);start(scene);walk(14);turn(5,6,9);for(let i=0;i<4;i++)press("fire",3,12);break;
 case "burst":setup(13,2);walk(41);turn(16,-68);key("fire",true);tick(15);walk(11,.53,0);key("fire",false);turn(6,-12);press("fire",26);break;
 case "rescue":setup(4,1);walk(16);turn(8,-4,7);press("plasmid",3,15);press("fire",3,14);press("weapon",3,12);press("fire",3,6);break;
 case "deep":
  function hit(k,n){key(k,true);tick(1,50);key(k,false);tick(n,50)}
  hit("ok",25);hit("ok",1);tick(840,65);hit("ok",65);start(scene);for(let i=0;i<47;i++){hit("up",12);hit("ok",18)}break;
 case "island":
  setup(6,1);walk(42,0,-.75);turn(21,-68,4);walk(28);break;
 case 'bank':return travel(13,[-336,-30,70,-145,4],[-279,22,27,-90,9],90);
 case 'rush':return travel(13,[-344,25,18,-90,5],[-223,25,18,-90,16],90);
 case 'skyline':return travel(13,[-311,24,58,-150,4],[-292,23,52,-85,-4],220);
 case 'neon':return travel(13,[-284,25,19,-93,14],[-261,25,15,-90,17],80);
 case 'audio':
  for(const [offset,size,,name] of Object.values(clips))
   fs.writeFileSync(path.join(dir,path.basename(name)+'.mp3'),assets['audio.bin'].slice(offset,offset+size))
  return;
 default:throw Error(scene)
 }
 stop(scene)
}
run()
