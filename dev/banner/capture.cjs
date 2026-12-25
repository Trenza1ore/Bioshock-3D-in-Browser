'use strict';
const shot=process.argv[2];
if(!['walk','watch','front'].includes(shot))throw Error('Choose walk, watch or front');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),z=require('node:zlib');
const hd=true,folder=path.resolve(__dirname,'../../dist'),assets={};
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
global.onmessage({data:{type:'init',files:assets,enhanced:hd}});
const env=vm.runInThisContext('()=>({game,view:playerView(),entering,journey})');
msg('combat',{index:2,hd});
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
// Advance the actual Bouncer encounter on the same clock on every run.
// Capture the scene buffer before HUD compositing. The crop excludes the wrench.
const walking=shot!=='watch',front=shot==='front';
tick(front?3:walking?28:158,75);
draw=()=>{frame=Uint16Array.from(SCENE.c,x=>x?x-1:0);SCENE.c.fill(0)};
for(let i=0;i<(front?173:walking?145:370);i++){
 if(front)camera(-87,215,-43.5,237,-3);
 else if(walking)camera(-48,199,-43.5,194,-3);
 else orbit(-101,222,-43.5,187,46,-6,6);
 tick(1,walking?85:1000/24);
 fs.writeSync(1,Buffer.from(frame.buffer));
}
