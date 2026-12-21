// Exercise the real level 1B triggers and keypad handler. Only the setup
// jumps ahead. From the theater entrance on, use the normal worker inputs.
const vm=require('node:vm'),assert=require('node:assert/strict');
module.exports=function({msg,tick,show,phase}){
 const {game,playerView}=vm.runInThisContext('({game,playerView})');
 const W=game.W,field=off=>W[(W[0x225900>>2]+off)>>2];
 const v=off=>W[(playerView().cam+off)>>2]/65536;
 function place(x,y,z){
   W.set([x,z,-y].map(n=>n*65536),(playerView().cam+0xac)>>2);
 }
 function turn(heading){
   const deg=180/Math.PI;
   const yaw=Math.atan2(v(184),v(192))*deg;
   const pitch=Math.atan2(v(188),Math.hypot(v(184),v(192)))*deg;
   msg('look',[yaw-heading,pitch]);tick(2,50);
   assert.equal(phase(),'play');
 }
 function walk(heading,ticks){
   turn(heading);
   msg('move',[0,-1]);tick(ticks,50);msg('move',[0,0]);tick(3,50);
   assert.equal(phase(),'play');
 }
 // Exit 1A, load 1B, start the background animation, and approach the door.
 place(-584,-293,42);tick(290,50);
 assert.equal(field(0xc),68,'Welcome to Rapture B');
 place(-20,166,58);tick(12,50);
 place(-28,191,56);tick(6,50);
 assert.equal(field(0xa0),0);
 turn(-90);
 msg('move',[0,-1]);tick(22,50);
 assert.equal(field(0xa0),1,'Atlas lowered the weapon');
 assert.equal(phase(),'play','Atlas must not switch the stick to menu keys');
 const x=v(172);show(24);
 tick(14,50);msg('move',[0,0]);tick(3,50);
 assert(v(172)<x-15,'Held stick stopped moving at the door');
 // Follow the balcony past the Little Sister, around the railing and
 // down the stairs. The applet still owns collision and scripted turns.
 walk(0,21);show(25);
 assert(-v(180)<157,'Missed the overlook');
 walk(-90,14);walk(180,20);walk(-90,19);walk(180,36);walk(-90,15);
 walk(0,86);turn(90);
 assert(v(176)<26 && v(172)<-190,'Did not reach the theater floor');
 for(let i=0;i<150&&field(0xa0);i++)tick(10,90);
 assert.equal(field(0xa0),0,'Weapon did not return after the scripted encounter');
 assert.equal(phase(),'play');show(26);
 console.log('Footlight Theater movement and weapon return passed.');
};
