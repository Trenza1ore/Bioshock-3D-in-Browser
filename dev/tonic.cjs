// Use the actual 5A pickup, phone dialogs and entrance save format.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
module.exports=({msg,tick,tap,phase})=>{
 const data=vm.runInThisContext('()=>({game,v:playerView(),entering})');
 const inventory=vm.runInThisContext('()=>carryEquipment(playerView().player)');
 function launch(bookmark){
   msg('chapter',bookmark);
   for(let i=0;data().entering&&i<481;i++)tick(1,60);
   tick(12);assert.equal(phase(),'play');
 }
 launch(null);
 assert.deepEqual(inventory().tonics[2],[10,4]);
 const {v,game:{W}}=data(),i=(v.cam+172)>>2;
 W.set([-56,20,-230].map(n=>n*65536),i);
 msg('look',[-90-Math.atan2(W[i+5],W[i+3])*180/Math.PI,0]);tick(7,60);tick(95);
 tap('use',32);assert.equal(phase(),'menu');
 for(let i=0;i<3;i++)tap('ok',32);
 tap('right',6);tap('right',6);tap('lsk',32);
 assert.equal(phase(),'play');
 const earned=inventory();
 assert.deepEqual(earned.tonics[2],[10,4,22]);
 // Test a return to an area that would normally start without Alarm Expert.
 launch({code:'5A',back:true,inventory:earned});assert.deepEqual(inventory().tonics,earned.tonics);
 const skipped=structuredClone(earned);skipped.tonics[2].pop();
 launch({code:'5B',inventory:skipped});assert.deepEqual(inventory().tonics,skipped.tonics);
 launch({code:'5B',inventory:{...earned,tonics:[[999],[],[]]}});assert.deepEqual(inventory().tonics,earned.tonics);
 // Walk into range of the Fort Frolic Gene Bank. Task 25 must
 // expose menu controls both on category selection and inside a slot.
 launch(null);tick(115);
 const cam=(data().v.cam+172)>>2;
 W.set([-158,26,-269].map(n=>n*65536),cam);
 msg('look',[-90-Math.atan2(W[cam+5],W[cam+3])*180/Math.PI,0]);tick(7,60);
 msg('move',[0,-.4]);tick(30);msg('move',[0,0]);tick(25);
 for(const k of ['fire','down','down','down','lsk','rsk']){
   tap(k,32);assert.equal(phase(),'menu','Gene Bank '+k);
 }
 tap('rsk',32);assert.equal(phase(),'play');
 console.log('Passed Gene Bank category, slot selection and exit.');
 msg('resumeCampaign');tick(3);
 console.log('Passed Alarm Expert pickup, third slot and Part 2 inventory restore.');
};
