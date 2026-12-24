// Drive the same worker as the browser. Emit 144 RGB565 frames on stdout.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),z=require('node:zlib');
const [shot,quality]=process.argv.slice(2);
const scenes={Bouncer:2,'Rosie-Front':3,Weapons:2,Ambush:0,Turret:4,'Security-Bot':null,'Teddy-Bear':null};
if(!Object.hasOwn(scenes,shot)||!['original','enhanced'].includes(quality))throw Error('Invalid shot or quality');
const hd=quality==='enhanced',folder=path.resolve(__dirname,'../../dist'),assets={};
for(const k of ['game','part2','sound']){
 const b=z.gunzipSync(fs.readFileSync(path.join(folder,k+'.bin')));
 for(let p=0;p<b.length;){
   const n=b[p],s=b.readUInt32LE(p+1);p+=5;
   const key=b.toString('utf8',p,p+n);p+=n;
   assets[key]=new Uint8Array(b.subarray(p,p+s));p+=s;
 }
}
console.log=console.debug=()=>{};
let t=0,callback,frame,seed=123;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
global.self=global;
global.performance={now:()=>t};
global.setTimeout=fn=>{callback=fn;return 1};
global.clearTimeout=()=>{callback=null};
global.postMessage=({type,data})=>{
 if(type==='frame')frame=data;
 if(type==='error')throw Error(data);
};
global.importScripts=(...files)=>files.forEach(f=>vm.runInThisContext(fs.readFileSync(path.join(folder,f),'utf8'),{filename:f}));
global.importScripts('runner.js');
function msg(type,data){global.onmessage({data:{type,data}})}
function tick(n,ms){for(let i=0;i<n;i++){t+=ms;callback()}}
function key(k,on){msg('key',[k,k,on])}
global.onmessage({data:{type:'init',files:assets,enhanced:hd}});
const env=vm.runInThisContext('()=>({game,view:playerView(),entering,journey})');
if(shot==='Teddy-Bear')msg('level',1);
else if(shot==='Security-Bot')msg('level',16);
else msg('combat',{index:scenes[shot],hd});
for(let j=0;j<480&&env().entering;j++)tick(1,58);
if(env().entering)throw Error('Scene load timeout');
function camera(x,y,h,yaw,pitch){
 const {game:g,view:v}=env(),a=(v.cam+172)/4;
 g.W.set([x,h,-y].map(i=>i*65536),a);
 const r=Math.atan2(-g.W[a+3],g.W[a+5])*180/Math.PI;
 const b=Math.asin(g.W[a+4]/65536)*180/Math.PI;
 msg('look',[(yaw-r+540)%360-180,b-pitch]);
}
function orbit(x,y,h,a,r,pitch,offset=0){
 const angle=Math.PI*a/180;
 camera(x+r*Math.sin(angle),y+r*Math.cos(angle),h,a+offset,pitch);
}
if(shot==='Security-Bot'){
 tick(20,55);
 msg('move',[0,-1]);tick(89,50);msg('move',[0,0]);tick(3,50);
 for(let j=0;j<7&&!env().journey.drain;j++){key('use',true);key('use',false)}
 for(let n=0;n<110&&!env().journey.boss.active;n++)tick(1,50);
}
// Let the Sister reach the corpse, then frame the whole patrol stop.
if(shot==='Bouncer')tick(174,75);
tick(shot==='Teddy-Bear'?210:shot==='Ambush'||shot==='Security-Bot'?0:25,50);
// Hold fire during the two security close-ups.
const {journey,game:g}=env();
let target;
if(shot==='Rosie-Front'){
 const w=g.W;
 for(let k=w.indexOf(0x12bf8,0x290000>>2);k>=0;k=w.indexOf(0x12bf8,k+1)){
   if(/^bigdaddy.*_1$/i.test(g.str(k*4+8))){target=w[k+26]>>2;break}
 }
 if(!target)throw Error('Missing protector');
}
function follow(a,r){
 const w=g.W;
 orbit(w[target]/65536,-w[target+2]/65536,w[target+1]/65536,a,r,-4,5);
}
if(shot==='Security-Bot'){journey.boss.next=journey.boss.escort.next=1e7;journey.boss.charge=null;tick(65,50)}
if(shot==='Turret')for(const s of journey.sentries)s.escort.next=1e7;
for(let i=0;i<144;i++){
 const u=(1-Math.cos(i*Math.PI/143))/2;
 switch(shot){
 case 'Rosie-Front':follow(-155-21*u,48-12*u);break;
 case 'Bouncer':orbit(-101,222,-43.5,178+17*u,49-5*u,-6,6);break;
 case 'Weapons':
   if([2,41,80,119].includes(i))key('weapon',true);
   if([3,42,81,120].includes(i))key('weapon',false);
   break;
 case 'Ambush':
   if([2,31,63,92,123].includes(i))key('weapon',true);
   if([3,32,64,93,124].includes(i))key('weapon',false);
   if(i%28===18)key('fire',true);
   if(i%28===21)key('fire',false);
   break;
 case 'Teddy-Bear':orbit(111.7,345.5,56,137-47*u,22-7*u,-25-9*u,8);break;
 case 'Turret':orbit(-19.5,-92,3.77,-53+38*u,29-5*u,-10,7);break;
 case 'Security-Bot':{
   const d=journey.boss.escort.pos;
   orbit(d[0],d[1],d[2]-14,180-32*u,32-12*u,5);break;
 }
 }
 tick(1,1000/24);
 process.stdout.write(Buffer.from(new Uint8Array(frame.buffer,frame.byteOffset,frame.byteLength)));
}
