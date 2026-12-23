/* Recovered Part 2 maps run in the seventh handset slot. Keep the story,
   directions and alternate entrance state separate from the seven ARM IDs. */
'use strict';
let journey,storyData;
function beginStory(index,transfer){
 journey=null;send('objective',null);
 if(index<partTwoStart)return;
 if(!storyData)storyData=JSON.parse(new TextDecoder().decode(files['story.json']));
 const area=storyData[index-partTwoStart];
 const back=!!transfer?.back;
 journey={area,linked:!!transfer?.linked,stages:back?area.back:area.out,step:0,back,parent:transfer?.parent,
   inventory:transfer?.inventory,ready:false,signature:''};
}
// This is an entrance bookmark, independent of BREW savedata.dat. Only
// restore known area IDs and bounded inventory values from browser storage.
function startChapter(bookmark){
 const index=bookmark?devMaps.indexOf(bookmark.code):partTwoStart;
 if(index<partTwoStart||bookmark?.back&&!['5A','6A','8A'].includes(bookmark.code))return;
 const loadout=bookmark?.inventory;
 const bounded=(v,n)=>Number.isInteger(v)&&v>=0&&v<=n;
 const valid=loadout&&bounded(loadout.hp,100)&&loadout.hp>0&&bounded(loadout.eve,100)&&
   bounded(loadout.kits,9)&&bounded(loadout.hypos,9)&&Array.isArray(loadout.guns)&&loadout.guns.length===4&&
   loadout.guns.every((g,i)=>g&&bounded(g.type,i===3?0:2)&&Array.isArray(g.rounds)&&
      g.rounds.length===(i===3?1:3)&&g.rounds.every(r=>Array.isArray(r)&&r.length===2&&r.every(v=>bounded(v,255))));
 launchLevel(index,{linked:true,back:!!bookmark?.back,inventory:valid?loadout:null});
}
function validTonics(groups){
 const choices=[[2,7,8,9],[3,5,6,11,12,21],[4,10,22]];
 return Array.isArray(groups)&&groups.length===3&&groups.every((ids,i)=>
   Array.isArray(ids)&&ids.length<=3&&new Set(ids).size===ids.length&&ids.every(id=>choices[i].includes(id)));
}
function carryEquipment(p,inventory){
 const {B,W,H}=game,read=a=>W[a>>2];
 const values={hp:H[(p+332)>>1],eve:H[(p+334)>>1],hypos:H[(p+328)>>1],kits:H[(p+330)>>1],tonics:readTonics(game,p),guns:[]};
 // Keep cash and Auto-Hack Tools on both legs of a Dev passage. Linked
 // campaign checkpoints retain their existing format.
 if(!journey.linked){
   values.cash=H[(p+324)>>1];
   values.autoHacks=H[(p+336)>>1];
   if(inventory){
     H[(p+324)>>1]=inventory.cash;
     H[(p+336)>>1]=inventory.autoHacks;
   }
 }
 const stores=[[338,340,342],[350,354,352],[344,346,348],[356]];
 for(let i=0;i<4;i++){
   const gun=read(p+508+4*i),item={type:B[gun+148],rounds:[]};
   if(inventory)B[gun+148]=inventory.guns[i].type;
   for(let j=0;j<stores[i].length;j++){
     const clip=(gun+104+16*j)>>1,backup=clip-1,stored=(p+stores[i][j])>>1;
     item.rounds.push([H[clip],H[backup]]);
     if(inventory){
       const [ammo,reserve]=inventory.guns[i].rounds[j];
       H[clip]=ammo;H[backup]=H[stored]=reserve;
     }
   }
   values.guns.push(item);
 }
 if(inventory){
   if(validTonics(inventory.tonics))setTonics(game,p,inventory.tonics);
   H[(p+332)>>1]=inventory.hp;H[(p+334)>>1]=inventory.eve;
   H[(p+328)>>1]=inventory.hypos;H[(p+330)>>1]=inventory.kits;
 }
 return values;
}
function atEntrance(view){
 if(!journey)return;
 if(journey.inventory)carryEquipment(view.player,journey.inventory);
 journey.inventory=null;
 if(journey.linked)send('checkpoint',{code:devMaps[devMap],back:journey.back,inventory:carryEquipment(view.player)});
}
function loadPassage(index,view){
 const j=journey;
 clearKeys();
 const inventory=carryEquipment(view.player);
 // The prototype lacks the supply economy of a finished campaign.
 // Give the player at least three kits at each new combat chapter.
 if(['6A','7','9'].includes(devMaps[index])&&index>devMap)inventory.kits=Math.max(inventory.kits,3);
 // Tenenbaum treats Jack between Central Control and Olympus Heights.
 // Replenish health and dressings on this crossing only.
 if(devMaps[devMap]==='7'&&devMaps[index]==='8A'){
   inventory.hp=100;inventory.kits=7;
 }
 const back=index<devMap;
 let parent=null;
 if(['5B','6B','8B'].includes(devMaps[index])){
   // Preserve defeated enemies, opened doors, collected loot, and script
   // state across a trip to the second half of a map.
   parent={index:devMap,state:game.snapshot(),directory:{...files}};
 }
 const previous=j.parent;
 send('crossing',devMaps[index]);
 if(back&&previous?.index===index){
   clearSession();switchFiles(previous.directory);game.restore(previous.state);
   devMap=index;mode='play';entering=null;
   beginStory(index,{back,inventory,linked:j.linked});
   const player=playerView();atEntrance(player);
   lookDelta[0]=180;applyLook();
   send('dev',devMaps[index]);send('levelReady',devMaps[index]);
   presentSession();
 }else launchLevel(index,{back,inventory,parent,linked:j.linked});
 if(devMaps[index]==='8A'&&!back)send('sequence','safehouse');
}
function objectivePosition(view){
 const i=(view.cam+172)>>2,w=game.W;
 return [w[i]/65536,-w[i+2]/65536,w[i+1]/65536];
}
function distanceTo(a,b){
 return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
}
function nextGoal(){
 const j=journey;
 j.step++;j.arrow=null;j.ready=false;j.signature='';
}
function enterDigits(digits){
 const j=journey,goal=j?.stages[j.step];
 if(!j?.ready||!goal?.lock||!canWalk(playerView()))return;
 if(digits!==goal.pin){send('lockResult',false);return}
 // The door carries its authored position followed by the animation
 // geometry. The records in the render lists also contain this position.
 // Require the door's own bounds pointer before changing its lock bit.
 const [x,y,z]=goal.lock,{W}=game;
 for(let i=W.indexOf(x,8);i>=0;i=W.indexOf(x,i+1)){
   if(W[i+1]!==y||W[i+2]!==z||W[i-5]!==i*4+0x3b8)continue;
   if(W[i-3]!==1&&W[i-3]!==0)continue;
   W[i-3]=0; // the handset still handles proximity, animation and collision
   nextGoal();send('lockResult',true);send('notice','Door unlocked');return;
 }
 send('lockResult',null);
}
function storyUse(view){
 const j=journey;
 if(!j||!j.ready||!canWalk(view))return false;
 const goal=j.stages[j.step],target=devMaps.indexOf(goal.action);
 if(target>=partTwoStart){loadPassage(target,view);return true}
 if(goal.action==='Endings'){send('sequence','endings');return true}
 if(goal.action==='Confront Ryan')send('sequence','ryan');
 if(goal.lock){
   send('keypad',{title:goal.title,clue:j.area.diaries[goal.diary]});return true;
 }
 if(goal.action==='Read diary')send('diary',j.area.diaries[goal.diary]);
 if(goal.action==='Take Lot 192'&&j.step>1)game.H[(view.player+332)>>1]=100;
 if(devMaps[devMap]==='9'&&goal.action==='Search')send('notice','Suit Control System · Find the pheromone in Little Wonders');
 if(devMaps[devMap]==='9'&&goal.action==='Take sample')send('notice','Pheromone sample collected');
 if(goal.action==='Take photo')send('notice','Photograph collected');
 if(goal.action==='Place EMP')send('notice','Core overloaded');
 if(goal.action==='Post photos')send('notice','Cohen’s masterpiece is complete');
 nextGoal();
 return true;
}
// Route coordinates are (x, -z, height). Transform the displacement as
// a direction (w=0), using the handset's live right/up/forward vectors.
// Keep the vertical component and full angular precision for drawing.
function routeView(W,cam,dx,dy,dz){
 const f=(cam+0xb8)>>2;
 const len=Math.hypot(dx,dy,dz);
 if(len<.001)return null;
 const basis=[];
 for(const i of [f+6,f+3,f]){
   const norm=Math.hypot(W[i],W[i+1],W[i+2]);
   if(!norm)return null;
   basis.push((dx*W[i]+dy*W[i+1]+dz*W[i+2])/(norm*len),W[i+1]/norm);
 }
 // Interleaved camera-space direction and world up.
 return basis;
}
function updateObjective(){
 if(journey)journey.arrow=null;
 const j=journey,view=playerView();
 if(!j||!canWalk(view))return;
 const goal=j.stages[j.step];
 if(!goal)return;
 if(j.arena&&!j.boss?.done){bossGoal(j);return}
 const pos=objectivePosition(view),route=goal.track,last=route.length-1;
 const dest=route[last],d=distanceTo(dest,pos);
 const target=devMaps.indexOf(goal.action);
 const range=target>=partTwoStart?22:goal.action==='Endings'?24:36;
 j.ready=d<=range&&Math.abs(dest[2]-pos[2])<26;
 if(j.ready&&!goal.action){nextGoal();return}
 // Find the closest stretch after detours or rescue. Look ahead along
 // that stretch so individual six-unit mesh cells don't jitter the arrow.
 let best=Infinity,near=0;
 for(let k=0;k<=last;k++){
   const gap=distanceTo(route[k],pos);
   if(gap<best){best=gap;near=k}
 }
 let aim=near;
 while(aim<last&&distanceTo(route[aim],pos)<28)aim++;
 const dx=route[aim][0]-pos[0],dz=pos[1]-route[aim][1];
 // The mesh tracks ground height, the avatar stands one unit above it.
 const rise=route[aim][2]+1-pos[2];
 if(!j.ready)j.arrow=routeView(game.W,view.cam,dx,rise,dz);
 const i=(view.cam+184)>>2,fx=game.W[i],fz=game.W[i+2];
 const direction=Math.atan2(fx*dz-fz*dx,fx*dx+fz*dz)*180/Math.PI;
 const data={code:devMaps[devMap],title:devMaps[devMap]==='9'&&j.step===1?'Pheromone · Little Wonders':goal.title,detail:goal.detail,step:j.step+1,total:j.stages.length,
   use:j.ready?(target>=partTwoStart?'Travel to '+goal.action:goal.action):'',
   angle:Math.round(direction/3)*3};
 const signature=[j.step,data.use,data.angle].join('/');
 if(j.signature!==signature){j.signature=signature;send('objective',data)}
}

// The exported spatial index can miss even a large floor triangle during
// a strafe in Fontaine's arena. Query the original upward faces directly
// after a missed/low handset contact. Preserve the two lower side aisles,
// slopes, injector steps, and the normal collision code at the perimeter.
function readArena(mesh){
 const lines=new TextDecoder().decode(mesh).split(/\r?\n/);
 const [n,m]=lines[1].split(' ').map(Number);
 const vertices=[null,...lines.slice(2,n+2).map(line=>line.split(' ').map(x=>x/65536))];
 const floors=[];floors.faces=[];
 for(let t=n+2;t<n+m+2;t++){
   const [a,b,c,,,nz]=lines[t].split(' ').map(Number);
   floors.faces.push([vertices[a],vertices[b],vertices[c]]);if(nz<=30000)continue;
   const [x,y,z]=vertices[a],[x2,y2,z2]=vertices[b],[x3,y3,z3]=vertices[c];
   const ax=x2-x,ay=y2-y,bx=x3-x,by=y3-y,det=ax*by-bx*ay;
   if(Math.abs(det)<.0001)continue;
   floors.push((u,v)=>{
     const r=((u-x)*by-(v-y)*bx)/det,s=(ax*(v-y)-ay*(u-x))/det;
     if(r>=-.00001&&s>=-.00001&&r+s<=1.00001)return z+1+r*(z2-z)+s*(z3-z);
   });
 }
 return floors;
}
function supportArena(){
 const view=playerView();
 if(!journey?.arena||!canWalk(view))return;
 const [x,y,h]=objectivePosition(view),at=(view.cam+172)>>2,W=game.W;
 let floor=-Infinity;
 for(const triangle of journey.arena){
   const contact=triangle(x,y);
   if(contact>floor&&contact<=Math.max(h,journey.lastHeight??h)+6)floor=contact;
 }
 if(Number.isFinite(floor)&&h<floor-.08&&floor-h<14){
   W[at+1]=Math.round(floor*65536);
   sample={actor:view.player,hit:true,point:[W[at],W[at+1],W[at+2]]};
 }
 journey.lastHeight=W[at+1]/65536;
}
