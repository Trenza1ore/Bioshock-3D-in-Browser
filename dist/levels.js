/* Nokia 7705 / 1.5.2.1. All offsets are within the supplied applet.
   These entry points run between callbacks, only for a selected test map. */
'use strict';
const devMaps=['1A','1B','2A','2B','3A','3B','4','5A','5B','6A','6B','7','8A','8B','9','10','11'];
const partTwoStart=7;
const maxDevCash=500; // Handset wallet limit. ADAM is a separate balance.

// The applet only knows seven map slots. Use the last slot in the test
// snapshot and replace its resource pointers, keeping the ARM code intact.
// The original file and directory are restored on the next snapshot load.
function mountArea(game,files,index,back){
 const {B,W}=game,word=a=>W[a>>>2],allocate=n=>game.cpu.call(BASE+0xf5204,n);
 const pack=files['bio7.dat'],data=files['areas.bin'];
 const entries=JSON.parse(new TextDecoder().decode(files['areas.json']))[index];
 const directory=0x28a84c,orig=word(directory+4),count=word(directory+8);
 if(count!==50||!orig||!entries)throw Error('Unexpected map directory');
 const names=new Map();
 for(let j=0;j<count;j++)names.set(game.str(word(orig+40*j+28)),j);
 const space=allocate(4+(count+entries.length)*40)+4;
 B.copyWithin(space,orig,orig+count*40);
 const size=entries.reduce((n,[,,len])=>n+8+len,pack.length);
 const overlay=new Uint8Array(size);
 overlay.set(pack);
 let pos=pack.length,num=count;
 for(const [name,offset,length] of entries){
   if(offset<0||offset+8+length>data.length)throw Error('Invalid area resource');
   const j=names.get(name)??num++,a=space+40*j;
   const str=allocate(name.length+1);
   B.set(new TextEncoder().encode(name+'\0'),str);
   // id, data size, name size, record offset, unused, name pointer, flags
   W.set([j<count?word(a):j+1,length,name.length,pos,0,0,0,str,0,0],a>>2);
   overlay.set(data.subarray(offset,offset+8+length),pos);
   // A direct B start has no parent snapshot. On returning, use
   // the other spawn record from the actual A map, preserving byte size.
   if(devMaps[devMap]==='11'&&name.endsWith('hideout.txt'))journey.arena=readArena(overlay.subarray(pos+8,pos+8+length));
   if(back&&name.endsWith('.lvl')){
     const raw=overlay.subarray(pos+8,pos+8+length);
     const sep='#\r\n}\r\n',blocks=new TextDecoder().decode(raw).split(sep);
     if(!blocks[1].startsWith('2\r\n'))throw Error('Alternate entrance missing');
     const first=blocks[1].slice(3);blocks[1]='2\r\n'+blocks[2];blocks[2]=first;
     raw.set(new TextEncoder().encode(blocks.join(sep)));
   }
   pos+=8+length;
 }
 W[(space-4)>>2]=num;
 W[(directory+4)>>2]=space;
 W[(directory+8)>>2]=num;
 files['bio7.dat']=overlay;
}

function enterMap(game,index){
 // The arrival snapshot already has map 0 open, beyond the scripted intro.
 if(!index)return;
 const W=game.W,manager=W[0x225900>>2];
 W[(manager+0x108)>>2]=index;
 // Same transition as ON_LEVEL_EXIT, after its objective checks.
 game.cpu.call(BASE+0x47ed0);
}

function equipMap(game,player,index){
 const {B,H,W}=game,word=a=>W[a>>2],call=(offset,...args)=>game.cpu.call(BASE+offset,...args);
 const manager=word(0x225900),scene=word(manager+0xd8),map=(manager+0x108)>>2;
 if(W[map]!==index||word(scene+32)!==player)throw Error('Unable to identify the selected map');
 // Fill both consumables to the Nokia carry limits, even before the
 // first weapon pickup. Passage and checkpoint inventories take priority.
 if(!journey?.inventory){
   if(!journey?.linked){
     H[(player+324)>>1]=maxDevCash;
     H[(player+336)>>1]=5; // Automatic Hack Tools, Circus of Values limit
   }
   H[(player+328)>>1]=7; // EVE hypos
   H[(player+330)>>1]=7; // first aid kits
 }
 // Keep the scripted first wrench and Electro Bolt pickups intact.
 if(!devMap)return;
 // First authored pickups: 1A wrench/Bolt, 1B revolver, 2A machine
 // gun, 2B shotgun/Incinerate/Telekinesis, 3A grenade launcher.
 const first=[0,1,2,3,4,0,3,3];
 const stats=word(scene+664);
 // [capacity in gamevalues, reserve on player] in the order used by
 // each weapon's ammo switch. The machine gun swaps the special rounds.
 const rounds=[[],[[237,338],[238,340],[239,342]],[[242,350],[244,354],[243,352]],
   [[247,344],[248,346],[249,348]],[[252,356]]];
 for(const slot of [6,7,5,4,3,2,1,0]){
   const field=player+504+4*slot,weapon=slot<5;
   const item=word(field);
   if(devMap<=first[slot]){
     if(item)B[item+(weapon?91:86)]=0;
     continue;
   }
   if(!item||word(item+(weapon?32:28))!==player)throw Error('Equipment initialization failed');
   B[item+(weapon?91:86)]=1;
   if(!weapon||!slot)continue;
   B[item+148]=0;
   for(const [type,[limit,reserve]] of rounds[slot].entries()){
     const capacity=B[stats+limit],clip=B[item+149];
     if(!clip||clip>capacity)throw Error('Invalid ammunition capacity');
     H[(item+104+16*type)>>1]=clip;
     H[(item+102+16*type)>>1]=H[(player+reserve)>>1]=capacity-clip;
   }
 }
 const plasmids=devMap>=4?[17,18,19]:[17];
 setGenes(game,player,0,plasmids);
 if(devMap>=4)setTonics(game,player,startingTonics(devMap));
 W.fill(1,(scene+372)>>2,(scene+384)>>2); // dismiss first special ammo tutorials
 // Ready the wrench using the same pose and animation as the pickup.
 B[player+560]=B[player+559]=1;
 B[player+558]=B[player+557]=0;
 W[(player+540)>>2]=W[(player+544)>>2]=0;
 call(0xbc9c0,player,1);
 call(0xba58,word(player+448),7,0);
}

// Gene bank order is plasmids, physical, combat, engineering. IDs are
// zero-based Gatherer's Garden entries from the handset's 0xb49f0 table.
function startingTonics(index){
 if(index<4)return [[],[],[]];
 if(index===4)return [[9],[5,3],[10]]; // Medical Pavilion B
 // Leave the optional Alarm Expert gift available on the first 5A visit.
 return [[9,7],[5,3],index>7?[10,4,22]:[10,4]];
}
function setGenes(game,p,group,ids){
 const {W,H}=game,bank=W[(p+440)>>2],slot=W[(bank+group*4)>>2],list=W[(slot+8)>>2]>>1;
 if(H[slot>>1]!==3||!list||ids.length>3)throw Error('Unexpected gene slots');
 H[(slot+2)>>1]=group===3&&devMap>=partTwoStart?3:Math.max(2,ids.length);
 H[(slot+4)>>1]=ids.length;
 H.fill(65535,list,list+3);H.set(ids,list);
}
function setTonics(game,p,groups){
 groups.forEach((ids,i)=>setGenes(game,p,i+1,ids));
}
function readTonics(game,p){
 const {W,H}=game,bank=W[(p+440)>>2];
 return [1,2,3].map(i=>{
   const slot=W[(bank+i*4)>>2],list=W[(slot+8)>>2]>>1;
   return Array.from(H.slice(list,list+3)).filter(id=>id!==65535);
 });
}
