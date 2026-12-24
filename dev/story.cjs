// Deterministic Part 2 checks. PART2=1 drives the worker with just the
// compass, stick, look and buttons. PASSAGES=1 places the player at each
// target for a shorter, script-only test. Both verify normal save isolation.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
module.exports=({msg,key,tick,phase,stored,rescues})=>{
 const inspect=vm.runInThisContext('()=>({v:playerView(),journey,devMap,entering,mode,game})');
 const {game}=inspect(),{W,H}=game;
 const at=()=>(inspect().v.cam+172)>>2;
 const pos=()=>Array.from(W.slice(at(),at()+3),x=>Math.round(x/65536));
 const move=(x,y)=>msg('move',[x,y]);
 const press=(k,n=0)=>{key(k);if(n)tick(n);key(k,false)};
 const scriptOnly=!process.env.PART2;
 const expected='5A 5B 5A+ 6A 6B 6A+ 7 8A 8B 8A+ 9 10 11'.split(' ');
 const entered=[],films=[],diaries=[],locks=[];
 let keypad=null,unlocked;
 const original=global.postMessage,random=Math.random,save=stored();
 let seed=123,info;
 Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 global.postMessage=(m,...args)=>{
   if(m.type==='objective'){
     info=m.data;
     if(info?.code==='11'&&!inspect().journey?.boss?.done){
       assert.equal(info.title,'Fontaine');
       assert(['','Drain ADAM'].includes(info.use));
     }
   }
   if(m.type==='checkpoint')entered.push(m.data);
   if(m.type==='sequence')films.push(m.data);
   if(m.type==='keypad')keypad=m.data;
   if(m.type==='lockResult')unlocked=m.data;
   if(m.type==='diary')diaries.push(m.data[1].trim());
   original(m,...args);
 };
 const settle=()=>{
   for(let t=0;inspect().entering&&t<483;t++)tick(1,60);
   assert(!inspect().entering);
   tick(20);assert.equal(phase(),'play');assert(info);
 };
 try{
   msg('chapter',null);
   let goals=0;
   for(const name of expected){
     settle();
     const {devMap,journey}=inspect(),visit=entered.at(-1);
     assert.equal(info.code+(journey.back?'+':''),name);
     console.log('Visit',name,info.title,visit.inventory.hp,'HP',visit.inventory.kits,'kits');
     goals+=journey.stages.length;
     if(name==='11'&&scriptOnly){
       // The original passage test went straight to the ending selector.
       // Exercise the syringe and defeat transitions, simulating the lethal hit.
       move(0,-1);tick(89,50);move(0,0);tick(3,50);
       for(let j=0;j<7&&!journey.drain;j++)press('use');
       assert(journey.drain,'syringe did not engage');
       tick(90,50);
       const boss=journey.boss;
       assert(boss.active&&boss.escort?.actor);
       const a=boss.actor,q=boss.message>>2,r=W[(a+104)>>2]>>2;
       W.fill(0,q,q+48);
       W.set([inspect().v.player,a,17,0,boss.message+48],q);
       W.set([900,0,0,0,-65536,0,0,-65536,W[r],W[r+1],W[r+2]],q+12);
       game.cpu.call(0x4722c,a,boss.message);
       tick(2);assert(boss.done&&boss.take);
       for(let n=0;n<210&&boss.take;n++)tick(1,55);
       tick(3);assert(!boss.take&&info);
     }
     let last,still=0,attack=false;
     for(let i=0;i<900&&inspect().devMap===devMap&&!films.includes('endings');i++){
       const {v,mode}=inspect(),curr=pos(),goal=journey.stages[journey.step];
       const hp=H[(v.player+332)/2],kits=H[(v.player+330)/2];
       assert.equal(mode,'play');assert(hp>0,'died at '+info.title);
       if(info.use){
         move(0,0);press('use');
         if(keypad){
           const code=keypad.clue[2].match(/\b[0-9]{4}\b/)[0];
           msg('pause',true);msg('digits','0000');assert.equal(unlocked,false);
           msg('digits',code);assert.equal(unlocked,true);msg('pause',false);
           locks.push(code);keypad=null;
         }
         if(inspect().devMap!==devMap||goal.action==='Endings')break;
         tick(2);continue;
       }
       if(scriptOnly){
         const [x,z,y]=goal.track.at(-1);
         W.set([x,y+1,-z].map(n=>n*65536),at());tick(2);continue;
       }
       if(last&&Math.hypot(last[0]-curr[0],last[2]-curr[2])<2)still++;else still=0;
       last=curr;
       if(still===6||still===26)press('ok',2);
       if(still===15||still===32){move(still===15?1:-1,0);tick(4,60)}
       assert(still<=40,'stuck at '+info.title+' '+curr);
       if(hp<50&&kits)press('rsk',2);
       if(!attack&&((hp!==100&&i%3===0)||still>=3)){key('fire');attack=true}
       if(still<2&&attack){key('fire',false);attack=false}
       const angle=info.angle;
       if(Math.abs(angle)>=3)msg('look',[angle,0]);
       move(0,Math.abs(angle)>80?0:-1);tick(2,60);
     }
     assert(inspect().devMap!==devMap||films.includes('endings'),'timeout at '+name);
   }
   assert.deepEqual(entered.map(e=>e.code+(e.back?'+':'')),expected);
   assert.deepEqual(films,['ryan','safehouse','endings']);
   assert.deepEqual(diaries,['Kyburz Door Code','Mind Control Antidote','Fontaine\'s Breakup']);
   assert.deepEqual(locks,['0126','5744']);
   assert.equal(entered[7].inventory.kits,7);
   console.log('Passed',goals,'objectives and all 13 visits.',scriptOnly?'Script checks.':'Movement and button inputs only.');
   // Reloading an A return has no in-memory parent and therefore must
   // use the second start record of the original level file.
   for(const checkpoint of entered.filter(e=>e.back)){
     const inventory=structuredClone(checkpoint.inventory);
     inventory.guns[0].rounds[0][0]=1;inventory.hypos=2;inventory.kits=1;
     msg('chapter',{...checkpoint,inventory});settle();
     assert(inspect().journey.back);
     assert.deepEqual(entered.at(-1).inventory,inventory);
     const [x,y,z]=pos(),start=inspect().journey.stages[0].track[0];
     assert(Math.hypot(x-start[0],z+start[1])<45,'return spawn '+checkpoint.code);
   }
   const before=entered.length,rescued=rescues.length;
   msg('level',16);
   while(inspect().entering)tick(1,60);
   tick(10);
   // Cross the open floor in front of the injector. Its base blocks lateral travel.
   for(const [x,y,steps] of [[0,-1,48],[-1,0,48],[1,0,98]]){
     move(x,y);
     for(let t=0;t<steps;t++){
       tick(1,60);
       if(x===1)assert(pos()[1]>=3,'fell through the arena at '+pos());
     }
     move(0,0);tick(3);
   }
   assert(pos()[0]>90,'could not cross arena');
   assert.equal(rescues.length,rescued,'unexpected arena rescue');
   assert.equal(entered.length,before,'Dev overwrote checkpoint');
   assert.equal(stored(),save);
   msg('resumeCampaign');assert.equal(phase(),'play');
   console.log('Passed return spawns, checkpoint supplies, Dev isolation and Fontaine strafe.');
 }finally{
   global.postMessage=original;Math.random=random;
 }
};
