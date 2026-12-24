// Run the same Worker code as the browser with a deterministic clock.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'../dist');
const read=n=>fs.readFileSync(path.join(root,n),'utf-8');
global.self=global;global.importScripts=(...paths)=>paths.forEach(n=>vm.runInThisContext(read(n),{filename:n}));
let frame,phase,error,scheduled,clock=0,stored,events=[],notes=[],rescues=[];
global.performance={now:()=>clock};
global.setTimeout=f=>{scheduled=f;return 1};global.clearTimeout=()=>scheduled=null;
global.postMessage=({type,data,mode})=>{
 if(type==='frame'){phase=mode;frame=data}
 if(type==='save')stored=data;
 if(type==='error')error=data;
 if(type==='rescued')rescues.push({time:clock,data});
 if(type==='sound'&&data[1])notes.push(data[1]);
};
const msg=(type,data)=>{self.onmessage({data:{type,data}});assert(!error,error)};
const key=(name,down=true)=>msg('key',[name,name,down]);
function tick(n=1,ms=55){
 for(let i=0;i<n;i++){
  const f=scheduled;assert(f,'timer must be queued');scheduled=null;clock+=ms;f();assert(!error,error);
  if(events.at(-1)!==phase)events.push(phase);
 }
}
function tap(name,n=3){key(name);tick(1);key(name,false);tick(n)}
function pixels(){let z=0;for(let c of frame)z=(Math.imul(z,31)+c)|0;return z}
function show(n){console.log(n,phase,events,pixels(),notes.length);if(process.env.DUMP) fs.writeFileSync('frame'+n+'.raw',frame)}
async function smoke(){
 let offline=process.argv[2],html=offline?fs.readFileSync(offline,'utf-8'):'';
 if(offline){
   global.window=global;global.packaged=JSON.parse(html.match(/window\.packaged\s*=\s*(.*?);\n/)[1]);
   vm.runInThisContext(html.split('id="workerSource">')[1].split('</script>')[0]);
 }else{
   global.window=global;
   global.fetch=async name=>new Response(fs.readFileSync(path.join(root,name)));
   global.importScripts('runner.js');
 }
 const exportCache=process.env.CACHE?require('./cache.cjs')():null;
 const io=read('io.js');
 vm.runInThisContext(io.slice(io.indexOf('function decode64'),io.indexOf('function notify')));
 const payload=await unpack('game'),sound=await unpack('sound');
 Object.assign(payload,await unpack('part2'));
 const index=JSON.parse(new TextDecoder().decode(payload['audio.json']));
 for(const [offset,length] of Object.values(index))assert(offset+length<=sound['audio.bin'].length);
 self.onmessage({data:{type:'init',files:payload}});
 show(0);assert.equal(phase,'title');assert.equal(frame.length,76800);
 msg('load','arrival');show(1);assert.equal(phase,'play');
 if(process.env.REVIVAL)return require("./revival.cjs")({msg,tick,tap,phase:()=>phase,pixels,stored:()=>stored});
 if(process.env.COMBAT)return require('./combat.cjs')({msg,tick,tap,phase:()=>phase,pixels,stored:()=>stored});
 if(process.env.VENDING){
   // Medical Pavilion A, facing the Circus of Values from 16 units away.
   msg('level',2);
   for(let i=0;entering&&i<480;i++)tick();
   tick(3);assert.equal(phase,'play');
   const a=(playerView().cam+172)>>2,w=game.W;
   w.set([-5131337,805227+12*65536,10053353+16*65536],a);
   const deg=180/Math.PI;
   msg('look',[180+Math.atan2(w[a+3],w[a+5])*deg,Math.asin(w[a+4]/65536)*deg]);
   tick(3);msg('move',[0,-1]);tick(10);msg('move',[0,0]);tick(3);
   tap('fire',5);assert.equal(phase,'menu');
   const first=frame.slice(120*320,210*320);
   tap('down');assert.notDeepEqual(frame.slice(120*320,210*320),first);
   tap('rsk',8);assert.equal(phase,'play');
   tap('fire');assert.equal(phase,'menu');
   tap('lsk');assert.equal(phase,'offer');
   msg('hackChoice',1);tick(8);assert.equal(phase,'play');
   msg('resumeCampaign');assert.equal(phase,'play');
 }
 if(process.env.COMPASS)require('./compass.cjs')({msg,tick,html});
 if(process.env.TONIC)require('./tonic.cjs')({msg,tick,tap,phase:()=>phase});
 if(process.env.HACK5A)require('./hack5a.cjs')({msg,tick,tap,phase:()=>phase});
 if(process.env.PART2||process.env.PASSAGES)require('./story.cjs')({msg,key,tick,phase:()=>phase,stored:()=>stored,rescues});
 if(process.env.LEVELS)require("./levels.cjs")({msg,tick,tap,phase:()=>phase,pixels,stored:()=>stored,rescues});
 if(process.env.RESCUE)require('./rescue.cjs')({msg,tick,phase:()=>phase,now:()=>clock,rescues});
 if(process.env.MOTION)require("./motion.cjs")({msg,tick,show,pixels});
 if(process.env.ROUTE||process.env.THEATER){
   // Walk from the bathysphere to the blocked doorway at a fixed input rate.
   const route='1 up 55 -3 right 15 -2 left 36 -2 right 4 -1 up 48 -3 right 3 -1 up 80 -3 left 18 -2 right 2 -1 up 85 -2 down 12 -1 right 4 -2 right 4 -1 strafeR 8 -3 left 7 -2 up 10 -2 use 1 -4 right 9 -1 up 11 -2 use 1 -5 left 20 -2';
   function inputs(seq){
     let action;
     for(let item of seq.split(' ')){
       if(item[0]==='-'){key(action,false);tick(-Number(item),50)}
       else if(Number(item)){tick(+item,50)}
       else{action=item;key(item)}
     }
   }
   inputs(route);show(12);assert.equal(pixels(),198220019,'wrench prompt');
   inputs('use 1 -4');show(13);assert.equal(pixels(),-1406294388,'wrench equipped');
   inputs('right 3 -1 up 6 -2 fire 45 -4 ok 1 -7 up 48 -2');show(14);assert.equal(pixels(),-1596446425,'at the barricade');
   if(process.env.THEATER){
     inputs('ok 1 -5'); // stand after the crawl
     require('./theater.cjs')({msg,tick,show,phase:()=>phase});
   }
   msg('load','arrival');
 }
 const start=pixels();key('up');tick(18);key('up',false);tick(2);show(2);
 assert.notEqual(start,pixels());
 key('right');tick(8);key('right',false);tick(2);show(3);
 tap('back',8);assert.equal(phase,'menu');show(4);
 for(let i=0;i<5;i++)tap('down',5);
 tap('ok',60);show(5);assert.equal(stored.length,105000);
 tap('ok',5);msg('load','title');tap('ok',28);show(6);assert.equal(phase,'menu');
 if(process.env.LONG){
   for(let i=0;i<2;i++)tap('down',5);
   tap('ok',20);show(7);tap('ok',28);show(8);tap('ok',180);show(9);assert.equal(phase,'play');
   msg('load','title');tap('ok',30);tap('down',6);tap('ok',20);tap('up',5);tap('ok',200);show(10);
   tap('rsk',28);show(11);assert.equal(phase,'story');
 }
 if(exportCache)exportCache();
 console.log('Framebuffer, navigation, movement, pause and save tests passed.');
}
smoke().catch(e=>{console.error(e);process.exitCode=1});
