// Exercise normal, ordered progression from the packaged Quick start.
// No writes to guest memory or game files, level redirects or test snapshots.
// welcome.json uses +/- for key edges, [count, ms] for time and arrays for
// the actual look, stick, boost and tile messages. Stages split up the log.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const route=require('./welcome.json');
const touch=require('./input.cjs');
const dist=path.join(__dirname,'../dist'),read=f=>fs.readFileSync(path.join(dist,f));
const html=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):null;
const bytes=require('node:zlib').gunzipSync(html?
  Buffer.from(JSON.parse(html.match(/window.packaged=(.*?);\n/)[1]).game,'base64'):read('game.bin'));
function unpack(){
 const files=Object.create(null);
 for(let p=0;p<bytes.length;){
   const n=bytes[p],len=bytes.readUInt32LE(p+1);p+=5;
   const name=bytes.toString('utf8',p,p+n);p+=n;
   files[name]=new Uint8Array(bytes.subarray(p,p+len));p+=len;
 }
 return files;
}
let ticks=0;
const dump=process.env.RECORD?fs.openSync(process.env.RECORD,'wx'):null;
function player(save){
 let frame,phase,timer,now=0,latest,error;
 const context=vm.createContext(vm.constants?.DONT_CONTEXTIFY??{});
 Object.assign(context,{console,TextEncoder,TextDecoder,performance:{now:()=>now},
   setTimeout(f){timer=f;return 1}, clearTimeout(){timer=null},
   postMessage({type,mode,data}){
     if(type==='frame'){frame=data;phase=mode}
     if(type==='rescued')error='Unexpected rescue during ordinary play at tick '+ticks;
     if(type==='save')latest=data?.slice();
     if(type==='error')error=data;
   }});
 context.self=context;
 context.importScripts=(...names)=>names.forEach(n=>vm.runInContext(read(n).toString(),context,{filename:n}));
 if(html)vm.runInContext(html.split('id="workerSource">')[1].split('</script>')[0],context);
 else context.importScripts('runner.js');
 context.onmessage({data:{type:'init',files:unpack(),save}});
 const check=vm.runInContext(`(()=>{
   const v=playerView(),W=game.W,p=W[0x225900>>2],cam=v?.cam;
   return {area:W[(p+12)>>2],lowered:W[(p+160)>>2],positions:trail.length,pos:cam&&
     [W[(cam+172)>>2],-W[(cam+180)>>2],W[(cam+176)>>2]].map(x=>x/65536)};
 })`,context);
 function msg(type,data){context.onmessage({data:{type,data}});assert(!error,error)}
 function tick(count,dt){
   for(let i=0;i<count;i++){
     const f=timer;assert(f,'worker timer missing');timer=null;now+=dt;f();assert(!error,error);
     ++ticks;if(dump!==null)fs.writeSync(dump,frame);
   }
 }
 function tap(key,n=4){msg('key',[key,key,true]);tick(1,65);msg('key',[key,key,false]);tick(n,65)}
 function play(event){
   if(typeof event==='string'){const k=event.slice(1);msg('key',[k,k,event[0]==='+']);return}
   const [type,a,b]=event;
   if(typeof type==='number')tick(type,a);
   else msg(type,type==='boost'?a:[a,b]);
 }
 function info(){
   let hash=0;for(const n of frame)hash=Math.imul(hash,31)+n|0;
   return {phase,hash,...check()};
 }
 return {msg,tick,tap,play,info,save:()=>latest,
   // Reproduce this specific puzzle layout only in the isolated test VM.
   seedBoard(){vm.runInContext('Math.random=(()=>{let s=99;return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296)})()',context)}};
}
function run(){
 const game=player();
 const short=process.env.STOP_AFTER_HACK==='1';
 game.msg('load','arrival');
 for(const [stage,events] of Object.entries(route)){
   if(stage.startsWith('Open Hack'))game.seedBoard();
   for(const event of events){
     if(Array.isArray(event)&&event[0]==='tile'){
       const [,col,row]=event;
       touch(game.msg,game.info().phase,151+27*col,32+27*row);
     }else if((stage.startsWith('Open Hack')||stage.startsWith('Join pipes'))&&event==='+ok'){
       const mode=game.info().phase;
       if(mode==='offer')touch(game.msg,mode,101,169);
       else if(mode==='pipes')touch(game.msg,mode,210,230);
       else {assert.equal(mode,'hack');touch(game.msg,mode,160,160)}
     }else game.play(event);
   }
   const {phase,hash,pos,area,lowered,positions}=game.info();
   console.log(ticks,stage,phase,hash,area,lowered,pos?.map(Math.round).join(','),'safe positions',positions);
   switch(stage){
     case 'Crawl through the cleared doorway': assert(pos[1]<255,stage);break;
     case 'Pick up Electro Bolt': assert.equal(hash,1893184104,stage);break;
     case 'Open the shorted door': assert(pos[1]<-110,stage);break;
     case 'Enter Welcome to Rapture B': assert.equal(area,68,stage);break;
     case 'Atlas lowers the weapon': assert.equal(lowered,1,stage);assert.equal(phase,'play',stage);break;
     case 'Cross the balcony': assert(pos[0]<-180&&lowered===1,stage);break;
     case 'Reach the theater floor': assert(pos[2]<26,stage);break;
     case 'Watch the encounter and regain the wrench': assert.equal(lowered,0,stage);break;
     case 'Level complete': assert.equal(hash,297242807,stage);break;
     case 'Enter Medical Pavilion A': assert.equal(area,51,stage);break;
     case 'Open Hack and finish the introduction':
       assert.equal(phase,'pipes',stage);assert.equal(hash,-2100321243,stage);break;
     case 'Join pipes using touch commands': assert.equal(hash,-634229477,stage);break;
     case 'Walk through the unlocked door': assert(phase==='play'&&pos[1]>-140,stage);break;
     case 'Activate Emergency Access': assert(pos[2]>44&&pos[0]>35,stage);break;
     case 'Activate the electrical override': assert(pos[2]>44&&pos[1]<-155,stage);break;
     case 'Vita-Chamber prompt': assert.equal(phase,'revive');assert.equal(hash,275150246,stage);break;
     case 'Revive in the foyer': assert(pos[0]<-100&&pos[1]>-25,stage);break;
     case 'Pass the two upstairs doors': assert(pos[1]<-480,stage);break;
     case 'Enter Medical Pavilion B': assert.equal(area,133,stage);assert.equal(phase,'play',stage);break;
     case 'Walk into the next room': assert(pos[1]<340&&pos[2]<-40,stage);break;
   }
   if(short&&stage==='Walk through the unlocked door')break;
 }
 // Pause → Save, then give only the generated file to a new worker.
 const before=game.info();
 game.tap('back',8);
 for(let i=0;i<5;i++)game.tap('down',5);
 game.tap('ok',100);
 assert.equal(game.info().hash,-192331637,'Save confirmation');
 assert.equal(game.save()?.length,105000,'Save file size');
 const fresh=player(game.save());
 fresh.tap('ok',28);fresh.tap('down',5);fresh.tap('down',5);
 fresh.tap('ok',20);fresh.tap('ok',28);fresh.tap('ok',short?180:250);
 const after=fresh.info();
 const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 assert.equal(after.phase,'play');assert.equal(after.area,short?51:133);
 assert(distance(before.pos,after.pos)<1,'Restored position');
 fresh.msg('look',[short?90:5,0]);fresh.tick(3,65);
 fresh.msg('move',[0,-1]);fresh.tick(12,65);fresh.msg('move',[0,0]);fresh.tick(3,65);
 assert(distance(after.pos,fresh.info().pos)>5,'Walking after reload');
 console.log('Passed Welcome to Rapture, Medical Pavilion '+(short?'A':'A to B')+', manual save and movement on fresh load.',ticks,'ticks.');
}
try{run()}finally{if(dump!==null)fs.closeSync(dump)}
