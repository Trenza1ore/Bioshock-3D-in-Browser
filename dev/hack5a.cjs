// A vending machine skips the Medical Pavilion tutorial and starts its
// liquid on a different row. Exercise the actual touch handlers on both
// sides of the transition. No guest memory or position edits.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),touch=require('./input.cjs');
module.exports=({msg,tick,tap,phase})=>{
 const read=vm.runInThisContext(`()=>{
   const b=hackBoard(),{W,H,B}=game;
   return {entering,cursor:[H[(b+0x12ac)>>1],H[(b+0x12ae)>>1]],
     fast:B[b+0x1254],result:B[b+0x2778],row:H[(b+0x12bc)>>1]};
 }`);
 const random=Math.random;
 const walk=n=>{msg('move',[0,-1]);tick(n,60);msg('move',[0,0]);tick(2,60)};
 const hit=(x,y)=>touch(msg,phase(),x,y);
 const pad=()=>touch.pad(msg,phase(),tick);
 try{
  for(const method of ['touch','stick','mixed']){
   let seed=123;
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   msg('level',7);
   for(let n=0;read().entering&&n<480;n++)tick(1,60);
   tick(12);walk(40);msg('look',[-91,17]);tick(5);walk(20);tick(190,60);
   tap('use',8);assert.equal(phase(),'offer');
   if(method==='stick'){
     const menu=pad();
     menu.stick(1,0);menu.stick(-1,0);menu.press('menuOK');
   }else hit(100,168);
   tick(5,50);assert.equal(phase(),'pipes');
   assert.equal(read().row,5);
   const {stick,press}=pad();
   if(method==='mixed'){
     // An old acknowledgement must not start fast flow on the new board.
     msg('hackContinue');tick(2,36);
     stick(1,0,15);assert.deepEqual(read().cursor,[3,0]);
     tick(10,36);assert.deepEqual(read().cursor,[3,0]);
   }
   let count=0;
   function cell(x,y){
     count++;
     if(method==='touch'||(method==='mixed'&&count%2)){
       hit(151+27*x,32+27*y);tick(1,36);
     }else{
       const [a,b]=read().cursor;
       for(let i=0;i<Math.abs(x-a);i++)stick(Math.sign(x-a),0);
       for(let i=0;i<Math.abs(y-b);i++)stick(0,Math.sign(y-b));
       press('pipeTile');
     }
     assert.equal(phase(),'pipes');assert.deepEqual(read().cursor,[x,y]);
     assert.equal(read().fast,0,'unexpected fast flow at '+[x,y]);
   }
   // Exchange the spare with each required piece. Only (4,5) starts
   // uncovered. Route up from the bottom right, around both overloads.
   cell(4,3); // keep the elbow already under the cover
   for(const [x,y] of [[4,4],[3,3],[2,4],[1,4],[1,0],[2,3],[4,0],[4,5],[0,4]]){
     if(x!==4||y!==5)cell(x,y);
     cell(x,y);
   }
   if(method==='touch')hit(209,230);else press('pipeFlow');
   let moved=false;
   for(let n=0;n<80&&phase()==='pipes';n++){
     tick(1,55);
     if(read().row!==5&&phase()==='pipes')moved=true;
   }
   assert(moved);assert.equal(read().result,1,'Vending machine hack failed');
   assert.equal(phase(),'hack');hit(150,220);tick(10);
   console.log('5A Circus of Values passed with',method,count,'tile actions and explicit Flow.');
  }
  msg('resumeCampaign');assert.equal(phase(),'play');
 }finally{Math.random=random}
};
