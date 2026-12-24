// Automated map entry checks. Deliberately separate from the continuous
// campaign replay. All actions after launch go through the worker messages.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
module.exports=({msg,tap,tick,phase,pixels,stored,rescues})=>{
 const inspect=vm.runInThisContext('()=>({game,view:playerView(),files,entering,devMap,trail,campaign})');
 const {game,files}=inspect(),{B,H,W}=game,u32=a=>W[a>>2],u16=a=>H[a>>1];
 const pack=files['bio7.dat'];
 const camera=()=>Array.from(W.slice((inspect().view.cam+172)/4,(inspect().view.cam+196)/4),n=>n/65536);
 const codes='1A 1B 2A 2B 3A 3B 4 5A 5B 6A 6B 7 8A 8B 9 10 11'.split(' ');
 const spawns=[[452,-341],[75,-299],[-161,46],[-43,-359],[-202,-255],[-179,-140],[-530,624],
   [-295,-220],[462,-67],[637,-19],[252,-28],[-385,371],[-547,-247],[-264,-39],[691,114],[165,710],[-4,281]];
 const checkLabel=vm.runInThisContext('i=>devMaps[i]');
 const inventory=(p,index)=>{
   const caps=[[],[48,24,24],[144,96,96],[48,24,24],[12]];
   for(let i=0;i<8;i++){
     const item=u32(p+504+4*i);
     if(index<=[0,1,2,3,4,0,3,3][i]){
       if(item)assert.equal(B[item+(i<5?91:86)],0,'later pickup '+i);
       continue;
     }
     assert(item);assert.equal(B[item+(i<5?91:86)],1,'unlocked item '+i);
     for(const [j,max] of (caps[i]||[]).entries()){
       const clip=u16(item+104+16*j);
       assert.equal(clip,B[item+149],'full magazine');
       assert.equal(clip+u16(item+102+16*j),max,'ammo capacity');
     }
   }
   const slots=u32(u32(p+440)),ids=u32(slots+8);
   const count=index>=4?3:index?1:0;
   assert.equal(u16(slots+4),count);
   assert.deepEqual([u16(ids),u16(ids+2),u16(ids+4)],[17,18,19].map((id,i)=>i<count?id:65535));
   const groups=vm.runInThisContext('readTonics(game,playerView().player)');
   assert.deepEqual(groups,index<4?[[],[],[]]:index===4?[[9],[5,3],[10]]:[[9,7],[5,3],index<=7?[10,4]:[10,4,22]]);
   assert.equal(u16(p+324),500,'full Dev wallet on '+codes[index]);
   assert.equal(u16(p+336),5,'Auto-Hack Tools on '+codes[index]);
   assert.equal(u16(p+328),7,'EVE hypos on '+codes[index]);
   assert.equal(u16(p+330),7,'first aid kits on '+codes[index]);
   assert.equal(u16(p+334),100,'initial EVE on '+codes[index]);
 };
 tick(5);msg('look',[11,2]);tick(3);msg('pause',true);
 const suspended=Buffer.from(game.snapshot()),oldTrail=inspect().trail.slice();
 const originalSave=stored(),count=rescues.length;
 const distinct=new Set();
 for(const [i,code] of codes.entries()){
   msg('pause',true);msg('level',i);msg('pause',false);
   let frames=0;
   while(inspect().entering&&frames++<481)tick(1,60);
   assert(!inspect().entering,'level timed out '+code);
   assert.equal(inspect().devMap,i);assert.equal(checkLabel(i),code);
   assert.equal(files['bio7.dat']===pack,i<7);
   tick(18,60);assert.equal(phase(),'play');
   const {view:{player:p},trail}=inspect(),start=camera();
   assert(trail.length,'no ground on '+code);
   assert(Math.hypot(start[0]-spawns[i][0],start[2]-spawns[i][1])<3,'unexpected spawn '+code);
   assert.equal(u16(p+332),100,'damage during load on '+code);
   inventory(p,i);distinct.add(pixels());
   if(i===16){
     // The syringe locks the weapon selector until Fontaine is released.
     const boss=vm.runInThisContext('()=>journey.boss');
     msg('move',[0,-1]);tick(89,50);msg('move',[0,0]);tick(3,50);
     for(let j=0;j<7;j++){
       msg('key',['use','use',true]);msg('key',['use','use',false]);
     }
     tick(90,50);
     assert(boss().active&&boss().escort?.actor,'Fontaine and drone must be active');
     tap('weapon',24);assert.equal(u32(p+540),1);
     const gun=u32(p+508),rounds=u16(gun+104);
     tap('fire',10);assert(u16(gun+104)<rounds,'pistol after syringe');
     assert.equal(stored(),originalSave,'dev save leaked into campaign');
     console.log('Fontaine released. Drone and pistol passed.');
     continue;
   }
   msg('move',[0,-1]);tick(12,60);msg('move',[0,0]);tick(3);
   const end=camera();
   assert(Math.hypot(end[0]-start[0],end[2]-start[2])>12,'blocked on '+code);
   // Swipe clear of the applet's close-range auto-aim cone.
   msg('look',[48,10]);tick(3);
   const aim=camera();
   assert(Math.hypot(aim[3]-end[3],aim[5]-end[5])>.08,'turn on '+code);
   assert(Math.abs(aim[4]-end[4])>.025,'pitch on '+code);
   if(i>=2){
     tap('weapon',32);assert.equal(u32(p+540),1);
     const gun=u32(p+508);
     tap('ammo',31);assert.equal(B[gun+148],1);assert.equal(u16(gun+120),6);
     tap('fire',16);assert.equal(u16(gun+120),5,'pistol on '+code);
   }
   if(i){
     tap('plasmid',24);const eve=u16(p+334);tap('fire',14);
     assert(u16(p+334)<eve,'Electro Bolt on '+code);
   }
   assert.equal(stored(),originalSave,'dev save leaked into campaign');
   console.log(code,'ready in',frames,'ticks. Inventory, movement, look, ammunition and EVE passed.');
 }
 assert.equal(distinct.size,codes.length);
 assert.equal(rescues.length,count,'unexpected rescue');
 msg('pause',true);msg('resumeCampaign');
 assert(!inspect().campaign);assert.equal(inspect().devMap,null);
 assert(files['bio7.dat']===pack);assert.deepEqual(inspect().trail,oldTrail);
 assert(suspended.equals(Buffer.from(game.snapshot())),'suspended campaign changed');
 msg('pause',false);msg('load','arrival');
 console.log('All 17 levels passed. The original campaign, map pack and rescue history were restored.');
};
