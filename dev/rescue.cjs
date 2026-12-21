// Test-only position injections reproduce both kinds of unsupported terrain
// in the unmodified applet. The worker makes all actual rescue decisions.
'use strict';
const vm=require('node:vm'),assert=require('node:assert/strict');
module.exports=function({msg,tick,phase,now,rescues}){
 const read=vm.runInThisContext('()=>({game,view:playerView(),area,trail,sample,lostSince,keys,stickAxes})');
 const {game}=read(),W=game.W,unit=65536;
 const at=()=>(read().view.cam+172)>>2;
 const position=()=>[...W.slice(at(),at()+3)];
 const place=(x,y,z)=>W.set([x*unit,y*unit,z*unit],at());
 const manual=()=>{msg('clear');msg('pause',true);msg('recover');msg('pause',false)};
 function walk(){
   msg('move',[0,-1]);tick(24,55);msg('move',[0,0]);tick(5,55);
   const {trail}=read();assert(trail.length>3&&trail.length<=9);
   assert.deepEqual(trail.at(-1),position());
   return position();
 }
 function waitForReturn(expected,step=50,pin){
   const count=rescues.length,start=now(),heights=new Set();
   for(let t=0;t<2600;t+=step){
     if(pin)pin();
     tick(1,step);
     if(rescues.length!==count)break;
     if(read().sample?.hit===false)heights.add(position()[1]);
   }
   assert.equal(rescues.length,count+1,'Missing automatic return');
   const elapsed=rescues.at(-1).time-start;
   assert(elapsed>=2000&&elapsed<=2300,'Unexpected rescue delay '+elapsed);
   assert.deepEqual(position(),expected,'Restored the wrong safe point');
   assert.equal(read().keys.size,0);assert.deepEqual(read().stickAxes,[0,0]);
   console.log('Rescue at',elapsed,'ms, distinct heights before return',heights.size);
   return heights.size;
 }
 tick(50,50);
 assert.equal(rescues.length,0,'Standing still on solid ground');
 const safe=walk(),firstArea=read().area;
 const deep=()=>place(1300,-350,-300);
 // Five repeating heights with no downward trend. No stick input.
 place(431,-76,-341);
 assert.equal(waitForReturn(safe),5);
 tick(8,50);
 // Keep resetting the test fixture to one altitude before each physics
 // update. A detector based on a difference between heights would fail.
 assert.equal(waitForReturn(safe,90,deep),1);
 tick(8,50);
 // Let the engine drift vertically outside the map with movement held.
 deep();msg('move',[0,-1]);assert(waitForReturn(safe)>8);
 const earlier=read().trail.at(-1);
 assert(earlier);assert.notDeepEqual(earlier,safe);
 // Even one fresh hit on an unstable ledge must not overwrite the backup.
 for(let i=0;i<3&&!read().sample?.hit;i++)tick(1,50);
 assert(read().sample?.hit);assert.deepEqual(read().trail.at(-1),earlier);
 deep();waitForReturn(earlier);
 tick(6,50);
 const count=rescues.length;
 deep();tick(28,50);W.set(earlier,at());tick(6,50);
 assert.equal(read().lostSince,null,'Ground must cancel a partial timeout');
 deep();tick(28,50);
 msg('pause',true);msg('pause',false);tick(28,50);
 assert.equal(rescues.length,count,'Rescued across stable ground or a pause');
 msg('preferences',{autoRescue:false});tick(60,50);
 assert.equal(rescues.length,count,'Toggle off');
 const before=game.B.slice(),i=at();
 manual();
 assert.equal(rescues.length,count+1);assert.deepEqual(position(),earlier);
 before.set(game.B.subarray(i*4,i*4+12),i*4);
 assert(Buffer.from(before.buffer).equals(Buffer.from(game.B.buffer)),'Manual return changed unrelated guest memory');
 tick(6,50);
 manual();assert.notDeepEqual(position(),earlier,'Repeat should backtrack on a false floor');
 const previous=position();tick(6,50);manual();
 assert.notDeepEqual(position(),previous,'Repeated manual returns must go farther back');
 const restored=position();tick(5,50);
 assert.notDeepEqual(walk(),restored,'Walking after rescue');
 msg('preferences',{autoRescue:true});
 // Transfer using the actual map exit and check that no positions from A survive.
 place(-584,42,293);tick(290,50);
 assert.equal(phase(),'play');assert.notEqual(read().area,firstArea);
 assert.equal(W[(W[0x225900>>2]+12)>>2],68);
 const safeB=position();
 assert(read().trail.length&&read().trail.every(p=>p[0]===safeB[0]));
 deep();waitForReturn(safeB);
 // The theater script permits walking but must suppress auto rescue.
 tick(5,50);place(-20,58,-166);tick(12,50);place(-28,56,-191);tick(6,50);
 assert.equal(W[(W[0x225900>>2]+0x138)>>2],8);
 const balcony=position(),n=rescues.length;
 deep();tick(50,50);assert.equal(rescues.length,n);
 manual();assert.deepEqual(position(),balcony);
 msg('load','arrival');assert.equal(read().trail.length,0);
 const start=position();manual();assert.deepEqual(position(),start,'A fresh start has no recovery history');
 console.log('Passed hover, fixed height, drifting, fallback, pause, manual, memory, motion, map and scripted scene checks.');
};
