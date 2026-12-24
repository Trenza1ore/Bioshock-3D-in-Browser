// Exercise the applet's damage message, death fade, prompt and native respawn.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
module.exports=({msg,tick,tap,phase,pixels,stored})=>{
 const inspect=vm.runInThisContext('()=>({game,view:playerView(),devMap,combat,journey,pos:objectivePosition(playerView())})');
 const loading=vm.runInThisContext('()=>!!entering');
 const touch=require('./input.cjs');
 // Active chamber coordinates in 5B, 6B and 8B, in map space.
 const chambers={8:[504,82,-1],10:[256,31,-20],13:[-269,39,12]};
 const hit=vm.runInThisContext(`()=>{
   const {cpu,W}=game,p=playerView().player;
   const buf=cpu.call(BASE+0xf5204,192),q=buf>>2;
   W.fill(0,q,q+48);W.set([p,p,17,0,buf+48],q);
   W.set([500,0,1],q+12);
   cpu.call(BASE+0x339ac,p,buf);
 }`);
 const original=pixels(),save=stored();
 const tests=process.env.REVIVAL==='chamber'?[8]:process.env.REVIVAL==='all'?
   [7,8,9,10,11,12,13,14,15,16,'c0','c1','c2','c3','c4','c5']:[7,8,'c2'];
 for(const id of tests){
   if(typeof id==='string')msg('combat',{index:+id[1],hd:true});
   else if(id===7)msg('chapter',null);
   else msg('level',id);
   for(let i=0;i<480&&loading();i++)tick();
   tick(4);assert.equal(phase(),'play');
   const {game:g,view,devMap,combat,journey,pos}=inspect(),p=view.player;
   let expected=chambers[id]||pos;
   if(id===7){
     hit();tick(4);assert.equal(phase(),'play');
     assert.equal(g.H[(p+330)>>1],6,'automatic first aid');
     msg('move',[0,-1]);tick(10);msg('move',[0,0]);tick(2);
   }
   if(id===8&&process.env.REVIVAL==='chamber'){
     // Enter the second chamber's trigger in 5B. The guest selects the checkpoint.
     g.W.set([6937116,-65536,6944606],(view.cam+172)>>2);
     tick(8);
     assert.deepEqual(vm.runInThisContext('Array.from(revivalPoint())'),[6937116,-655360,6944606,-11796480]);
     expected=[106,-106,-9];
   }
   g.H[(p+330)>>1]=0;
   hit();tick();assert.equal(phase(),'dying');
   for(let i=0;i<70&&phase()==='dying';i++)tick(1,90);
   assert.equal(phase(),'revive');assert.equal(pixels(),275150246);
   tap('fire',1);assert.equal(phase(),'revive');
   touch.pad(msg,phase(),tick).press('menuOK');tick(30,90);
   const after=inspect();
   assert.equal(phase(),'play');assert.equal(after.devMap,devMap);assert.equal(after.combat,combat);
   assert.equal(after.journey,journey);assert(g.H[(after.view.player+332)>>1]>0);
   if(process.env.REVIVAL==='chamber'){
     tick(20);assert(vm.runInThisContext('trail.length')>0,'no solid ground');
     msg('move',[0,-1]);tick(7);msg('move',[0,0]);
     assert(Math.abs(inspect().pos[1]-after.pos[1])>5,'cannot leave chamber');
   }
   console.log('revived',id,after.pos.map(Math.round));
   assert(Math.hypot(...expected.map((x,i)=>x-after.pos[i]))<3,'wrong revival point on '+id);
 }
 msg('resumeCampaign');assert.equal(stored(),save);assert.equal(pixels(),original);
};
