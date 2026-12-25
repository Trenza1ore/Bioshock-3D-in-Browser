'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
module.exports=({msg,tick,tap,phase,pixels,stored})=>{
 const inspect=vm.runInThisContext('()=>({game,view:playerView(),entering,combat,hdActive,journey,campaign})');
 const initial=pixels(),save=stored();
 const hd=process.env.COMBAT!=='original';
 const load=index=>{
   msg('combat',{index,hd});
   for(let i=0;i<480&&inspect().entering;i++)tick();
   tick(3);
   const {game:g,view,combat,hdActive,journey}=inspect();
   assert.equal(combat,index);assert.equal(phase(),'play');assert.equal(hdActive,hd);
   const p=view.player,menu=g.W[(view.scene+24)>>2];
   assert.equal(g.W[(p+1048)>>2],0);
   assert.equal(g.H[(menu+52)>>1],2,'Auto-lock off at level start');
   for(let i=0;i<8;i++)assert.equal(g.B[g.W[(p+504+4*i)>>2]+(i<5?91:86)],1);
   assert.equal(g.H[(p+336)>>1],5);
   assert(!journey?.arrow);
   if(index===4||index===5)assert.equal(journey.sentries.length,index===4?2:1);
 };
 for(let i=0;i<6;i++){
   load(i);
   if(i===0){
     tap('back');assert.equal(phase(),'menu');load(i);
     const {game:g,view:{player:p}}=inspect(),field=offset=>g.W[(p+offset)>>2];
     tap('weapon',18);
     assert.equal(field(540),1);
     assert.equal(field(984),0);assert.equal(field(1008),0);
     msg('autoLock',true);tick(3);
     const enemy=field(1008);
     assert(enemy&&field(984));assert.match(g.str(enemy+8),/^Splicer_/);
     msg('autoLock',false);
     assert.equal(field(984),0);assert.equal(field(1008),0);
     const hp=()=>g.W[(enemy+712)>>2],before=hp();
     msg('key',['fire','fire',true]);tick(20,50);msg('key',['fire','fire',false]);
     assert(hp()<before,'Manual fire must still damage a splicer');
     assert.equal(field(1008),0);
   }
   if(i===2||i===3){
     const {game:g}=inspect(),w=g.W;
     function actor(type,pattern){
       for(let k=w.indexOf(type,0x290000>>2);k>=0;k=w.indexOf(type,k+1))
         if(pattern.test(g.str(k*4+8)))return k;
       assert.fail('Missing '+pattern);
     }
     const sister=actor(0x121fc,/^littlesister_1$/i);
     const dad=actor(0x12bf8,i===2?/^bigdaddyBouncer_1$/i:/^bigdaddyRosie_1$/i);
     const fallen=actor(0x12bf8,/^bigdaddy.*_2$/i);
     const position=k=>{const r=w[k+26]>>2;return [w[r],w[r+1],w[r+2]].map(x=>x/65536)};
     if(i===2&&hd){
       // The last 74 triangles include the Bouncer's right leg. Replaying
       // the same frame without them must change the visible pixels.
       const mesh=w[(w[dad+26]+76)>>2],indices=w[(mesh+288)>>2]>>1;
       assert.equal(w[(mesh+300)>>2],724);
       const state=g.snapshot();
       const draw=()=>{g.tick(75);return g.screen().slice()};
       const complete=draw();
       g.restore(state);
       g.H.fill(0,indices+650*3,indices+724*3);
       const clipped=draw();
       g.restore(state);
       assert(complete.some((color,n)=>color!==clipped[n]),'Missing Bouncer leg triangles');
     }
     const before=[sister,dad].map(position);
     tick(90,75);
     [sister,dad].forEach((k,n)=>{
       const [x,h,z]=position(k),[sx,sh,sz]=before[n];
       assert(Math.hypot(x-sx,z-sz)>10,'Patrol did not advance');
       assert(Math.abs(h-sh)<6,'Actor fell out of bounds');
     });
     assert.equal(w[dad+193],300);
     assert(w[fallen+193]<=0);
   }else tick(32);
   assert.equal(inspect().combat,i);
   assert.equal(stored(),save);
   console.log('Encounter',i+1,hd?'enhanced':'original',phase());
 }
 msg('resumeCampaign');assert.equal(inspect().combat,-1);
 assert.equal(pixels(),initial);assert.equal(stored(),save);
 console.log('Campaign restored.');
};
