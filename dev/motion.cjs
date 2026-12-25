// Deterministic checks against the emulated player's actual 16.16 camera.
// Called from smoke.cjs after the opening save state loads.
const vm=require('node:vm'),assert=require('node:assert/strict');
module.exports=function({msg,tick,show,pixels}){
 const {game,playerView}=vm.runInThisContext('({game,playerView})');
 const {cam,player}=playerView(),W=game.W;
 const val=off=>W[(cam+off)>>2]/65536;
 const deg=180/Math.PI;
 function view(){
   let x=val(184),y=val(188),z=val(192);
   return [val(172),val(180),Math.atan2(x,-z)*deg,Math.atan2(y,Math.hypot(x,z))*deg];
 }
 function launch(){
   msg('load','arrival');
   tick(1,50);
   // Walk out onto a clear area of the landing before testing strafes.
   msg('key',['go','up',true]);tick(36,50);
   msg('key',['go','up',false]);tick(3,50);
 }
 const travel=(x,y,n=5)=>{
   msg('move',[x,y]);tick(n,80);msg('move',[0,0]);tick(2,80);
 };
 const report=(label,v)=>console.log(label,...v.map(x=>x.toFixed(2)));
 launch();
 const hall=game.snapshot(),home=view();report('Landing X Z yaw pitch',home);
 const test=(x,y)=>{
   game.restore(hall);travel(x,y);
   const delta=view().map((v,i)=>v-home[i]);
   report('Stick '+x+','+y,delta);
   assert(Math.abs(delta[2])<1,'Movement turned the camera');
   return delta;
 };
 const straight=test(0,-1),back=test(0,1),left=test(-1,0),right=test(1,0),part=test(.5,0);
 const diag=test(1,-1),reverse=test(-1,1);
 assert(straight[1]<-10&&back[1]>10);
 assert(left[0]<-10&&right[0]>10);
 assert(Math.abs(left[1])<2&&Math.abs(right[1])<2);
 assert(part[0]>5&&part[0]<right[0]*.7);
 assert(diag[0]>8&&diag[1]<-8&&reverse[0]<-8&&reverse[1]>8);
 msg('load','arrival');tick(4,50);
 // All selectors must produce a tap even if held beyond the carousel delay.
 const held=vm.runInThisContext('id=>keys.has(id)');
 for(const action of ['weapon','plasmid','num1','num3']){
   msg('key',['selector',action,true]);assert(held('selector'));
   tick(1,50);assert(!held('selector'),action+' stayed down');
   msg('key',['selector',action,false]);
 }
 msg('load','arrival');tick(4,50);
 const origin=view();
 msg('turn',[1,-1]);tick(4,50);msg('turn',[0,0]);
 const turned=view();tick(2,50);
 assert(Math.abs(turned[2]-origin[2]-27)<1&&Math.abs(turned[3]-origin[3]-18)<1);
 assert(Math.hypot(turned[0]-origin[0],turned[1]-origin[1])<.1);
 assert(Math.abs(view()[2]-turned[2])<.1&&Math.abs(view()[3]-turned[3])<.1);
 msg('load','arrival');tick(4,50);
 const first=view(),start=pixels();show(21);
 const look=(x,y)=>{msg('look',[x,y]);tick(4,50)};
 look(23,-15);const angled=view();show(22);report('Right and up',angled);
 assert.notEqual(start,pixels());assert(Math.abs(angled[2]-first[2]-23)<1);assert(Math.abs(angled[3]-first[3]-15)<1);
 assert(Math.abs(angled[0]-first[0])<.1&&Math.abs(angled[1]-first[1])<.1);
 look(-39,36);const opposite=view();report('Left and down',opposite);show(23);
 assert(Math.abs(opposite[2]-first[2]+16)<1);assert(Math.abs(opposite[3]-first[3]+21)<1);
 assert(Math.abs(W[(player+0x278)>>2]/65536-196)<1);
 look(16,-21);const end=view();report('Back to center',end);
 assert(Math.abs(end[2]-first[2])<1&&Math.abs(end[3]-first[3])<1);
 game.restore(hall);msg('move',[1,-1]);look(18,-10);msg('move',[0,0]);tick(2,80);
 const both=view();report('Walking while looking',both);
 assert(both[0]>home[0]+1&&both[1]<home[1]-1&&both[2]>home[2]+15&&both[3]>home[3]+6);
 msg('load','arrival');look(0,-350);assert(Math.abs(view()[3]-55)<1);
 look(0,350);assert(Math.abs(view()[3]+55)<1);
 msg('load','arrival');
 // Compare the same stick, keyboard and drag gestures at different rates.
 function sample(walk,look){
   msg('preferences',{walk,look});
   function displacement(x,y,keyboard){
     game.restore(hall);
     if(keyboard){
       msg('key',['wasd',keyboard,true]);tick(2,80);
       msg('key',['wasd',keyboard,false]);tick(2,80);
     }else travel(x,y,2);
     const [px,pz]=view();return Math.hypot(px-home[0],pz-home[1]);
   }
   const travelDistances=[displacement(0,-1),displacement(0,1),displacement(1,0),displacement(1,-1),
                          displacement(0,0,'up'),displacement(0,0,'strafeL')];
   msg('load','arrival');tick(4,50);const before=view();
   msg('look',[10,-6]);tick(4,50);const after=view();
   const result=[...travelDistances,after[2]-before[2],after[3]-before[3]];
   report('Rates '+walk+'% / '+look+'%',result);
   return result;
 }
 const standard=sample(100,100),slow=sample(50,25),fast=sample(200,250);
 for(let i=0;i<6;i++){
   assert(slow[i]<standard[i]*.7&&fast[i]>standard[i]*1.5,'walking speed control '+i);
 }
 for(const [s,rate] of [[slow,.25],[standard,1],[fast,2.5]]){
   assert(Math.abs(s[6]-10*rate)<.2&&Math.abs(s[7]-6*rate)<.2,'camera sensitivity');
 }
 const mixed=sample(100,200);
 assert(Math.abs(mixed[0]-standard[0])<.01&&Math.abs(mixed[6]-20)<.2,'independent sliders');
 msg('preferences',{walk:100,look:100});msg('load','arrival');
 console.log('Walking speed and sensitivity tests passed.');
 console.log('Movement and camera tests passed.');
};
