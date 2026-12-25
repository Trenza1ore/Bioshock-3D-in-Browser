// Exercise the actual UI handlers and worker in Node with minimal DOM doubles.
// This checks event routing, structured clones and pixels, not browser layout.
'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {resolveObjectURL}=require('node:buffer'),{Worker}=require('node:worker_threads');
const dist=path.resolve(__dirname,'../dist'),standalone=process.argv[2],file=n=>fs.readFileSync(path.join(dist,n));
const html=fs.readFileSync(standalone||path.join(dist,'index.html'),'utf8');
const all=[],elements=new Map(),frames=[],storage=new Map(),outgoing=[],incoming=[];
let thread;
const mock=(o={})=>Object.assign(o,{append(...children){(this.children??=[]).push(...children)},getAttribute(k){return this[k]},style:{setProperty(k,v){this[k]=v}},click(){this.onclick?.({detail:0})},dataset:{},classList:{toggle(){}},events:{},
  addEventListener(type,fn){this.events[type]=fn},
  getBoundingClientRect(){return {x:0,y:0,width:150,height:150}},
  setPointerCapture(){},setAttribute(k,v){this[k]=k==='hidden'?true:v},removeAttribute(k){delete this[k]},focus(){},matches(){return false},
  showModal(){this.open=true},close(){this.open=false;this.events.close?.()}});
for(const [tag] of html.matchAll(/<[a-z][^>]*>/gi)){
 const id=tag.match(/\sid="([^"]+)"/)?.[1],key=tag.match(/data-key="([^"]+)"/)?.[1];
 if(!id&&!key)continue;
 const el=mock({id,hidden:tag.includes(' hidden')});el.dataset.key=key;
 if(/^<input/.test(tag))for(const m of tag.matchAll(/(min|max|step|value)="([^"]+)"/g))el[m[1]]=m[2];
 if(id){assert(!elements.has(id),'Duplicate element ID '+id);elements.set(id,el)}
 all.push(el);
}
function get(id){assert(elements.has(id),'No element '+id);return elements.get(id)}
if(standalone)get('workerSource').textContent=html.split('id="workerSource">')[1].split('</script>')[0];
const previews=new Set();
get('floorPlan').getContext=()=>({
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 putImageData(img){
   let h=0;for(let i=0;i<img.data.length;i++)h=Math.imul(h,31)+img.data[i]|0;
   assert(h);previews.add(h);
 }
});
get('screen').getContext=()=>({
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 putImageData(img){let h=0;for(let i=0;i<img.data.length;i+=29)h=Math.imul(h,31)+img.data[i]|0;frames.push(h)}
});
class Channel{
 constructor(url){
   this.ready=(async()=>{
     const src=standalone?await resolveObjectURL(url).text():file(url).toString();
     const head=`const {parentPort}=require('node:worker_threads');
        global.self=global;
        global.postMessage=(data,transfer)=>parentPort.postMessage(data,transfer);
        global.importScripts=(...names)=>{for(const n of names)require('node:vm').runInThisContext(require('node:fs').readFileSync(require('node:path').join(${JSON.stringify(dist)},n),'utf8'))};
        parentPort.on('message',data=>self.onmessage({data}));`;
     thread=new Worker(head+"\nrequire('node:vm').runInThisContext("+JSON.stringify(src)+");",{eval:true});
     thread.on('message',data=>{incoming.push(data.type);this.onmessage({data})});
     thread.on('error',err=>{throw err});
   })()
 }
 async postMessage(data,transfer){outgoing.push(data.type==='key'?data.data:['move','look','turn','wheel','autoLock','preferences','pause','tile','digits','hackChoice'].includes(data.type)?[data.type,data.data]:data.type);await this.ready;thread.postMessage(data,transfer)}
}
const body=mock(),dom=mock({body,createElement:()=>mock(),getElementById:get,querySelector:()=>null,
 querySelectorAll(q){if(q==='button[data-key]')return all.filter(x=>x.dataset.key);return all.filter(x=>x.dataset.key===q.match(/"(.+)"/)?.[1])}});
const context=mock({console,URL,document:dom,Worker:Channel,Blob,TextDecoder,Response,DecompressionStream,
 atob,btoa,fetch:async name=>new Response(file(name)),setTimeout,clearTimeout,localStorage:{
 getItem:n=>storage.get(n),setItem:(n,v)=>storage.set(n,v),removeItem:n=>storage.delete(n)},
 AudioContext:class{state='running';createGain(){return {gain:{},connect(){return this}}}
 createBufferSource(){return {connect(x){return x},start(){},stop(){}}}
 async decodeAudioData(buffer){assert(buffer.byteLength>0);return {}}suspend(){return Promise.resolve()}resume(){return Promise.resolve()}}
});
context.window=context;vm.createContext(context);
for(const [,tag,code] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){
 if(tag.includes('text/plain'))continue;
 const src=tag.match(/src="(.+)"/)?.[1];const source=src?file(src).toString():code;
 // campaign.cjs provides its own deterministic worker.
 vm.runInContext(require.main===module?source:source.replace('init().catch(fail);',''),context,{filename:src||'game.html'});
}
const delay=ms=>new Promise(f=>setTimeout(f,ms));
async function waitFor(ok,condition){
 for(let i=0;i<650;i++){
   if(!get('retry').hidden)throw Error(get('detail').textContent);
   if(ok())return;
   await delay(20)
 }
 throw Error(condition+' timed out in '+body.dataset.mode);
}
const phase=name=>waitFor(()=>body.dataset.mode===name,name);
const touch=(id,x,y)=>({pointerId:id,clientX:x,clientY:y,pointerType:'touch',preventDefault(){}});
async function check(){
 await phase('title');assert(get('loading').hidden);assert(frames.length);
 const full=get('fullscreen'),root=dom.documentElement={};
 const checkView=label=>assert.equal(full['aria-label'],label);
 for(const prefix of ['', 'webkit']){
   const request=prefix?'webkitRequestFullscreen':'requestFullscreen';
   const exit=prefix?'webkitExitFullscreen':'exitFullscreen';
   const set=el=>{dom[prefix?'webkitFullscreenElement':'fullscreenElement']=el;dom.events[prefix+'fullscreenchange']()};
   root[request]=()=>set(root);dom[exit]=()=>set(null);
   await full.onclick();checkView('Exit full screen');
   await full.onclick();checkView('Full screen');
   delete root[request];delete dom[exit];
 }
 await full.onclick();checkView('Full screen');assert.equal(get('toast').textContent,'This browser does not support fullscreen :-(');
 get('toast').textContent='';
 root.requestFullscreen=()=>Promise.reject(Error('Denied'));
 await full.onclick();checkView('Full screen');
 assert.equal(get('toast').textContent,'This browser does not support fullscreen :-(');
 let immersive=true;
 context.GameWindow={isFullscreen:()=>immersive,toggleFullscreen(){immersive=!immersive;dom.events.gamefullscreenchange()}};
 dom.events.gamefullscreenchange();checkView('Exit full screen');
 await full.onclick();checkView('Full screen');
 await full.onclick();checkView('Exit full screen');
 delete context.GameWindow;delete root.requestFullscreen;dom.events.fullscreenchange();
 console.log('Fullscreen routing passed for browser, WebKit, denied viewer and APK.');
 const dialog=get('preferences'),walking=get('walkSpeed'),camera=get('lookSpeed'),rescue=get('autoRescue');
 const config=()=>JSON.parse(storage.get('rapture.controls.v1'));
 const set=(el,n)=>{el.value=String(n);el.oninput()};
 const rates=()=>outgoing.filter(a=>a[0]==='preferences').at(-1)?.[1];
 const openSettings=()=>get('settings').click();
 assert.equal(get('walkValue').textContent,'100%');
 assert.equal(get('lookValue').textContent,'100%');
 assert.equal(rescue.checked,true);
 // A player upgrading from an earlier release has just the two sliders.
 vm.runInContext('showPreferences({walk:95,look:105})',context);
 assert.equal(rescue.checked,true);assert.equal(walking.value,'95');assert.equal(camera.value,'105');
 openSettings();assert(dialog.open);assert.deepEqual(outgoing.at(-1),['pause',true]);
 rescue.checked=false;rescue.onchange();
 set(walking,70);set(camera,175);
 assert.equal(get('walkValue').textContent,'70%');assert.equal(get('lookValue').textContent,'175%');
 assert.deepEqual(config(),{walk:70,look:175,autoRescue:false});assert.equal(rates().autoRescue,false);
 assert.equal(rates().walk,70);assert.equal(rates().look,175);
 get('settingsDone').click();assert(!dialog.open);assert.deepEqual(outgoing.at(-1),['pause',false]);
 // Restore the saved values using the same startup code as a fresh page.
 vm.runInContext('showPreferences(null);readPreferences()',context);
 assert.equal(walking.value,'70');assert.equal(camera.value,'175');assert.equal(rescue.checked,false);
 assert(!html.includes('id="quick"'));
 vm.runInContext("post('load','arrival')",context);await phase('play');
 context.events.keydown({code:'Comma',target:body,preventDefault(){}});
 assert(dialog.open);assert.deepEqual(outgoing.at(-1),['pause',true]);
 const countPaused=outgoing.length;
 context.events.keydown({code:'ArrowUp',target:walking,preventDefault(){throw Error('slider key intercepted')}});
 assert.equal(outgoing.length,countPaused,'slider adjustment reached keypad');
 get('defaults').click();assert.equal(rates().walk,100);assert.equal(rates().look,100);
 assert.deepEqual(config(),{walk:100,look:100,autoRescue:true});assert.equal(rates().autoRescue,true);
 assert.equal(rescue.checked,true);assert.equal(walking.value,'100');assert.equal(camera.value,'100');
 get('settingsDone').click();assert(!dialog.open);assert.deepEqual(outgoing.at(-1),['pause',false]);
 console.log('Settings pause, independent sliders, persistence, keyboard handling, defaults and resume passed.');
 const enhanced=get('enhanced');
 assert.equal(enhanced.checked,true);
 enhanced.checked=false;enhanced.onchange();assert.equal(storage.get('rapture.enhanced'),'0');
 enhanced.checked=true;enhanced.onchange();assert.equal(storage.get('rapture.enhanced'),'1');
 const aa=get('fxaa');
 assert.equal(String(aa['aria-pressed']),'true');
 const start=frames.at(-1);

 const stick=get('stick'),fire=all.find(x=>x.dataset.key==='fire');
 const screen=get('screen');
 assert(!all.some(x=>/^strafe/.test(x.dataset.key)),'Separate strafe buttons removed');
 const moves=()=>outgoing.filter(x=>x[0]==='move').map(x=>x[1]);
 const looks=()=>outgoing.filter(x=>x[0]==='look').map(x=>x[1]);
 const keys=()=>outgoing.filter(x=>Array.isArray(x)&&x.length===3).map(x=>x.join('.'));
 stick.onpointerdown(touch(1,75,75));assert.equal(moves().at(-1).join(','),'0,0');
 stick.onpointermove(touch(1,145,75));assert.equal(moves().at(-1).join(','),'1,0');
 stick.onpointermove(touch(1,5,75));assert.equal(moves().at(-1).join(','),'-1,0');
 stick.onpointermove(touch(1,75,6));assert.equal(moves().at(-1).join(','),'0,-1');
 fire.onpointerdown(touch(2,25,25));
 await waitFor(()=>frames.at(-1)!==start,'forward motion');
 // Compare the same rendered frame without advancing the worker.
 const [raw,filtered,mask]=vm.runInContext('[frame,rgba.slice(),scene]',context);
 assert(filtered.some((pixel,i)=>pixel!==raw[i]),'AA did not affect the 3D scene');
 assert(filtered.every((pixel,i)=>mask[i]||pixel===raw[i]),'AA changed an unmasked pixel');
 aa.click();
 assert.equal(storage.get('rapture.fxaa'),'0');
 assert(vm.runInContext('rgba.every((c,i)=>c===frame[i])',context));
 aa.click();
 assert.equal(storage.get('rapture.fxaa'),'1');
 assert.deepEqual(vm.runInContext('rgba',context),filtered);
 stick.onpointermove(touch(1,130,20));const [ux,uy]=moves().at(-1);
 assert(ux>.70&&uy<-.70&&Math.hypot(ux,uy)<=1.00001);
 screen.onpointerdown(touch(4,30,90));screen.onpointermove(touch(4,45,75));
 screen.onpointermove(touch(4,60,50));screen.onpointerup({...touch(4,60,50),type:'pointerup'});
 assert.equal(looks().length,2);
 assert(looks().every(([x,y])=>x>0&&y<0));
 assert(Math.abs(looks()[0][0]+looks()[1][0]-36)<.01);
 assert(!keys().some(x=>x.startsWith('tap.')),'Swipe fired weapon');
 // Keep walking and firing while dragging the Attack thumb past the button.
 fire.onpointermove(touch(2,27,26));assert.equal(looks().length,2,'Attack jitter moved the camera');
 fire.onpointermove(touch(2,-75,75));
 assert.equal(looks().length,3);
 assert.equal(looks().at(-1)[0],-120);
 assert(Math.abs(looks().at(-1)[1]-51.6)<.01);
 assert.equal(keys().at(-1),'p2.fire.true');assert.equal(moves().at(-1)[0],ux);
 fire.onpointerup({...touch(2,-75,75),type:'pointerup'});
 fire.onpointermove(touch(2,5,0));assert.equal(looks().length,3);
 stick.onpointerup(touch(1,75,6));
 assert.equal(moves().at(-1).join(','),'0,0');
 assert.deepEqual(keys().slice(-2),['p2.fire.true','p2.fire.false']);
 for(const end of ['onpointercancel','onlostpointercapture']){
   fire.onpointerdown(touch(12,50,50));fire[end](touch(12,80,80));
   fire.onpointermove(touch(12,110,90));assert.equal(looks().length,3);
   assert.deepEqual(keys().slice(-2),['p12.fire.true','p12.fire.false']);
 }
 const field=get('console');
 field.onpointerdown(touch(10,114,28));field.onpointermove(touch(10,78,61));
 field.onpointercancel({...touch(10,78,61),type:'pointercancel'});
 assert(looks().at(-1)[0]<0&&looks().at(-1)[1]>0);
 screen.onpointerdown(touch(9,30,50));screen.onpointerup({...touch(9,31,50),type:'pointerup'});
 assert.deepEqual(keys().slice(-2),['tap.fire.true','tap.fire.false']);
 const keystroke=code=>{context.events.keydown({code,target:body,preventDefault(){}});context.events.keyup({code})};
 keystroke('KeyA');keystroke('KeyD');
 assert.deepEqual(keys().slice(-4),['KeyA.strafeL.true','KeyA.strafeL.false','KeyD.strafeR.true','KeyD.strafeR.false']);
 // Real control handlers with browser-owned pointer lock events simulated.
 const keyButton=slot=>vm.runInContext('keyButtons.get("'+slot+'")',context);
 get('controls').click();
 const lock=get('autoLock');
 assert.equal(lock.checked,false);assert(!storage.has('rapture.autoLock'));
 for(const enabled of [true,false]){
   lock.checked=enabled;lock.onchange();
   assert.deepEqual(outgoing.at(-1),['autoLock',enabled]);
   assert.equal(storage.get('rapture.autoLock'),enabled?'1':'0');
   lock.checked=!enabled;vm.runInContext('readAutoLock()',context);assert.equal(lock.checked,enabled);
 }
 const hints=get('sideGuideSwitch');
 assert.equal(hints.checked,true);hints.checked=false;hints.onchange();
 assert.equal(storage.get('rapture.sideHints'),'0');
 hints.checked=true;vm.runInContext('readSideHints()',context);assert.equal(hints.checked,false);
 hints.checked=true;hints.onchange();
 const badges=slot=>vm.runInContext('sideRows.find(r=>r.slots.includes("'+slot+'")).keys',context).children;
 keyButton('up').click();keystroke('KeyS');
 assert.equal(badges('up').at(-4).textContent,'S');
 const bindings=()=>JSON.parse(storage.get('rapture.bindings.v1'));
 assert.equal(bindings().keys.up,'KeyS');assert.equal(bindings().keys.down,'KeyW');
 const primary=get('primaryMouse');
 primary.value='use';primary.onchange();assert.equal(bindings().mouse[0],'use');
 assert.equal(badges('primary').at(-1).textContent,'Use');
 get('resetKeys').click();get('guideDone').click();
 assert.equal(badges('primary').at(-1).textContent,'Attack');
 assert.equal(bindings().keys.up,'KeyW');assert.equal(primary.value,'fire');
 assert.equal(config().walk,100);
 const turn=()=>outgoing.filter(a=>a[0]==='turn').at(-1)[1].join(',');
 context.events.keydown({code:'ArrowUp',target:body,preventDefault(){}});
 assert.equal(turn(),'0,-1');
 keystroke('ArrowRight');assert.equal(turn(),'0,-1');
 context.events.keyup({code:'ArrowUp'});assert.equal(turn(),'0,0');
 const mouse={...touch(99,50,50),pointerType:'mouse',button:0};
 screen.requestPointerLock=()=>{dom.pointerLockElement=screen;dom.events.pointerlockchange()};
 dom.exitPointerLock=()=>{dom.pointerLockElement=null;dom.events.pointerlockchange()};
 const keysBeforeLock=keys().length;
 screen.onpointerdown(mouse);assert.equal(dom.pointerLockElement,screen);
 assert.equal(keys().length,keysBeforeLock);
 dom.events.mousemove({movementX:25,movementY:-10});
 assert.equal(looks().at(-1)[0],4);assert(looks().at(-1)[1]<0);
 dom.events.mousedown(mouse);dom.events.mouseup(mouse);
 assert.deepEqual(keys().slice(-2),['mouse0.fire.true','mouse0.fire.false']);
 const beforeEscape=keys().length;
 dom.exitPointerLock();keystroke('Escape');
 assert.equal(keys().length,beforeEscape,'Escape must not pause or go back');
 screen.onpointerdown(mouse);
 get('controls').click();assert.equal(dom.pointerLockElement,null);get('guideDone').click();
 delete screen.requestPointerLock;
 console.log('Passed key swaps, reset, camera axes, mouse capture routing and dialog release.');
 // Walk a little so there is an earlier safe position to return to.
 stick.onpointerdown(touch(15,75,6));
 await delay(580);openSettings();get('recover').click();
 assert(!dialog.open);assert(outgoing.includes('recover'));
 await waitFor(()=>incoming.includes('rescued'),'manual return');
 assert.equal(get('toast').textContent,'Returned to solid ground');
 const afterRescue=moves().length;
 stick.onpointermove(touch(15,145,75));
 assert.equal(moves().length,afterRescue,'Old touches must not restart motion');
 console.log('Passed rescue preferences, manual return and stick release.');
 const wheel=deltaY=>context.events.wheel({deltaY,deltaMode:0,timeStamp:Date.now(),preventDefault(){}});
 const countBeforeWheel=outgoing.length;wheel(100);
 assert.equal(outgoing.length,countBeforeWheel,'Wheel must not affect gameplay');
 const pause=get('pause');pause.onpointerdown(touch(3,1,1));pause.onpointerup(touch(3,1,1));await phase('menu');
 const advance=async action=>{
   const n=frames.length;action();await waitFor(()=>frames.length>=n+7,'pause menu input');
 };
 await advance(()=>{});await advance(()=>{wheel(-100);wheel(-100)}); // Resume -> Quit -> Options
 await advance(()=>keystroke('Enter'));
 await advance(()=>wheel(100));await advance(()=>wheel(100)); // Volume -> View -> Auto-lock
 await advance(()=>keystroke('Enter'));
 assert(lock.checked);assert.equal(storage.get('rapture.autoLock'),'1');
 get('controls').click();lock.checked=false;lock.onchange();get('guideDone').click();
 await advance(()=>keystroke('Enter'));assert(lock.checked,'Options must follow the Controls toggle');
 await advance(()=>keystroke('Enter'));assert(!lock.checked);assert.equal(storage.get('rapture.autoLock'),'0');
 await advance(()=>keystroke('KeyP'));keystroke('KeyP');await phase('play');
 console.log('Passed pause wheel navigation and two-way auto lock-on sync.');
 keystroke('KeyL');
 assert(get('levelPicker').open);assert.deepEqual(outgoing.at(-1),['pause',true]);
 // Replace film clock only. Exercise natural completion, seek and replay
 // while the original game remains paused under both dialogs.
 get('tabCombat').click();assert(!get('combatPanel').hidden&&get('levelOptions').hidden);
 for(let i=0;i<6;i++){get('fight'+i).click();assert(get('matchShot').src.startsWith('data:image/jpeg'))}
 get('tab1').click();
 vm.runInContext("sequence('endings')",context);
 const art=get('filmArt'),film=get('cinema'),before=outgoing.length;
 const timers=new Map(),oldTimeout=context.setTimeout,oldClear=context.clearTimeout;
 context.setTimeout=(f,d)=>{timers.set(f,d);return f};
 context.clearTimeout=f=>timers.delete(f);
 for(const [name,total] of [['good',12],['bad',14]]){
   get(name+'Ending').click();assert(film.open);
   const seen=new Set();
   for(let j=0;j<total;j++){
     const src=art.src;
     const bytes=standalone?Buffer.from(src.split(',')[1],'base64'):file(src);
     assert.equal(bytes.readUInt32BE(16),256);assert.equal(bytes.readUInt32BE(20),256);
     seen.add(src+' '+art.style.top);
     assert.equal(get('filmCount').textContent,(j+1)+' / '+total);
     assert.equal(timers.size,1);
     const [next,ms]=[...timers][0];assert(ms>=1000);timers.delete(next);next();
   }
   assert.equal(seen.size,total);assert.equal(get('filmToggle').textContent,'Replay');
   get('filmToggle').click();assert.equal(get('filmCount').textContent,'1 / '+total);
   get('filmScreen').click();assert.equal(timers.size,0);
   get('filmNext').click();assert.equal(get('filmCount').textContent,'2 / '+total);
   get('filmPrev').click();assert.equal(get('filmCount').textContent,'1 / '+total);
   get('filmToggle').click();film.close();assert.equal(timers.size,0);
 }
 context.setTimeout=oldTimeout;context.clearTimeout=oldClear;
 assert.equal(outgoing.length,before);get('finalChoice').close();assert(get('levelPicker').open);get('tab1').click();
 console.log('Passed both endings, all 26 panels, stepping, replay and return to the paused Dev menu.');
 for(const code of ['1A','1B','2A','2B','3A','3B','4'])get('stage'+code).click();
 assert.equal(get('launchLevel').textContent,'Start 4');
 assert(!get('tab2').disabled);
 get('tab2').click();assert(get('part1').hidden&&!get('part2').hidden);
 for(const code of ['5A','5B','6A','6B','7','8A','8B','9','10','11'])get('stage'+code).click();
 assert.equal(previews.size,17);
 get('tab1').click();assert.equal(get('stage4')['aria-pressed'],'true');
 get('tab2').click();assert.equal(get('launchLevel').textContent,'Start 11');
 get('launchLevel').click();assert(!get('devLoading').hidden);
 await waitFor(()=>get('devLoading').hidden,'Part 2 launch');
 assert.equal(get('devLabel').textContent,'Dev · 11');
 get('dev').click();assert.equal(get('launchLevel').textContent,'Restart 11');
 get('tab1').click();get('stage1A').click();get('launchLevel').click();
 await waitFor(()=>get('devLoading').hidden,'Part 1 launch');
 assert.equal(get('devLabel').textContent,'Dev · 1A');
 get('dev').click();get('leaveTest').click();
 await waitFor(()=>get('devLabel').textContent==='Dev','resume campaign');
 assert.equal(body.dataset.mode,'play');assert(!storage.has('rapture.7705.save'));
 get('dev').click();get('tabCombat').click();get('fight5').click();
 get('matchHD').checked=true;get('launchLevel').click();
 await waitFor(()=>get('devLoading').hidden,'Rapture’s Finest');
 await phase('play');keystroke('KeyP');await phase('menu');
 assert(!elements.has('retryFight'));
 keystroke('KeyP');await phase('play');
 get('dev').click();assert(!get('combatPanel').hidden);
 get('matchHD').checked=false;get('launchLevel').click();
 await waitFor(()=>get('devLoading').hidden,'Original graphics');await phase('play');
 get('dev').click();get('leaveTest').click();
 await waitFor(()=>get('devLabel').textContent==='Dev','Resume after combat');
 console.log('Combat Test: launch, pause, restart, graphics and return passed.');
 console.log('Passed 17 previews, keyboard and touch menu launch, part switching and return.');
 get('controls').onclick();assert(get('guide').open);
 get('titleReturn').onclick();assert(get('prompt').open);get('reset').onclick();await phase('title');
 get('dev').click();get('stage1A').click();get('launchLevel').click();
 await phase('play');get('dev').click();assert.equal(get('leaveTest').textContent,'Return to title');
 get('leaveTest').click();await phase('title');
 const entranceKey='rapture.part2.entrance.v1';
 assert(!storage.has(entranceKey),'Dev visits must not create checkpoints');
 get('partTwo').click();assert(get('cinema').open);
 assert(get('filmCaption').textContent.includes('1960'));
 get('filmNext').click();assert(get('filmArt').src);get('skipFilm').click();
 await phase('play');await waitFor(()=>!get('objective').hidden,'first objective');
 await waitFor(()=>get('compass').innerHTML?.includes('<polygon')&&!get('compass').hidden,'3D compass');
 assert.equal(get('devLabel').textContent,'Dev · 5A');
 const savedEntrance=JSON.parse(storage.get(entranceKey));
 assert.equal(savedEntrance.code,'5A');assert.equal(savedEntrance.inventory.kits,7);
 keystroke('KeyG');assert(get('journal').open);
 assert.equal(get('journalTitle').textContent,'Reach the bathysphere');
 get('journalDone').click();
 // Isolate keypad event routing. The two actual door objects and correct
 // combinations are tested against the running guest in story.cjs.
 context.handle({data:{type:'keypad',data:{title:'Office',clue:['Pablo','Diary','Code 0126']}}});
 assert(get('keypad').open);get('readClue').click();assert(!get('doorClue').hidden);
 assert(get('doorClue').textContent.includes('0126'));
 get('dial3').click();get('dialUndo').click();get('dial0').click();
 for(const digit of '127')get('keypad').events.keydown({code:'Digit'+digit,preventDefault(){},stopPropagation(){}});
 assert.deepEqual(outgoing.at(-1),['digits','0127']);
 context.handle({data:{type:'lockResult',data:false}});
 assert(get('dialHint').textContent.includes('Incorrect'));
 for(const digit of '0126')get('dial'+digit).click();
 assert.deepEqual(outgoing.at(-1),['digits','0126']);
 context.handle({data:{type:'lockResult',data:true}});assert(!get('keypad').open);
 get('dev').click();get('stage11').click();get('launchLevel').click();
 await waitFor(()=>get('devLoading').hidden,'isolated Dev run');
 assert.equal(get('devLabel').textContent,'Dev · 11');
 assert.deepEqual(JSON.parse(storage.get(entranceKey)),savedEntrance);
 get('dev').click();get('leaveTest').click();await phase('title');
 assert(get('compass').hidden,'compass hidden after leaving Part 2');
 get('partTwo').click();assert(get('chapterChoice').open);
 assert.equal(get('chapterTitle').textContent,'Fort Frolic A');
 get('continueChapter').click();await phase('play');
 await waitFor(()=>!get('objective').hidden,'resumed objective');
 assert.equal(get('devLabel').textContent,'Dev · 5A');
 assert.deepEqual(JSON.parse(storage.get(entranceKey)),savedEntrance);
 get('dev').click();get('leaveTest').click();await phase('title');
 assert(!storage.has('rapture.7705.save'));
 console.log('Passed Part 2 recap, journal, keypad, Dev isolation and title checkpoint resume.');
 assert(incoming.includes('sound'));assert(!incoming.includes('error'));
 get('sound').onclick();assert.equal(storage.get('rapture.muted'),'1');
 keystroke('Enter');await phase('menu');
 const count=moves().length;
 stick.onpointerdown(touch(5,145,75));stick.onpointerup(touch(5,145,75));
 assert.equal(moves().length,count);assert.deepEqual(keys().slice(-2),['jx.right.true','jx.right.false']);
 // Exercise both native on-screen buttons and the larger touch controls.
 screen.getBoundingClientRect=()=>({x:20,y:40,width:640,height:480});
 const tileTap=(x,y)=>{
   const p=touch(57,20+2*x,40+2*y);
   screen.onpointerdown(p);screen.onpointerup({...p,type:'pointerup'});
 };
 vm.runInContext("mode='offer'",context);
 tileTap(100,168);tileTap(214,168);get('chooseHack').click();get('cancelHack').click();
 assert.deepEqual(outgoing.slice(-4),[0,1,0,1].map(i=>['hackChoice',i]));
 const countBefore=outgoing.length;tileTap(160,70);
 assert.equal(outgoing.length,countBefore,'Offer background must not confirm');
 vm.runInContext("mode='pipes'",context);
 tileTap(151,32);tileTap(287,168);tileTap(205,113);
 const tileCount=outgoing.length;
 tileTap(137,32);tileTap(300,160);tileTap(151,181);
 assert.equal(outgoing.length,tileCount,'Taps outside the puzzle should be ignored');
 assert.equal(JSON.stringify(outgoing.slice(-3)),JSON.stringify([['tile',[0,0]],['tile',[5,5]],['tile',[2,3]]]));
 const cancel=touch(58,322,104);
 screen.onpointerdown(cancel);assert(!get('tileTarget').hidden);
 screen.onpointercancel({...cancel,type:'pointercancel'});
 assert(get('tileTarget').hidden);assert.equal(outgoing.length,tileCount);
 screen.onpointerdown(cancel);
 const dragged=touch(58,594,376);
 screen.onpointermove(dragged);
 screen.onpointerup({...dragged,type:'pointerup'});
 assert.equal(JSON.stringify(outgoing.at(-1)),JSON.stringify(['tile',[5,5]]));
 tileTap(212,230);assert.deepEqual(keys().slice(-2),['tap.ok.true','tap.ok.false']);
 keystroke('Space');assert.deepEqual(keys().slice(-2),['Space.fire.true','Space.fire.false']);
 console.log('Passed scaled board hit testing and keyboard tile selection.');
 console.log('Passed launch, arrival snapshot, strafe, diagonal move plus attack, two-axis swipe, pause, keyboard resume, return, sound events, mute and menu.',frames.length,'frames.');
}
// Drive the same pointer handlers from a live campaign replay, with a
// non-integer phone scale and a bezel above and to the left of the board.
function connect(msg,current){
 context.bridge={postMessage:({type,data})=>msg(type,data)};
 context.phaseName=current;
 vm.runInContext('worker=bridge;loaded=true;mode=phaseName',context);
}
module.exports=(msg,current,x,y)=>{
 connect(msg,current);
 const screen=get('screen'),scale=353/320;
 screen.getBoundingClientRect=()=>({x:18,y:76,width:353,height:240*scale});
 const e=touch(91,18+scale*x,76+scale*y);
 screen.onpointerdown(e);screen.onpointerup({...e,type:'pointerup'});
};
module.exports.pad=(msg,current,tick)=>{
 connect(msg,current);
 const hold=(node,event,frames)=>{
   node.onpointerdown(event);tick(frames,36);node.onpointerup(event);tick(1,36);
 };
 return {
   stick:(x,y,frames=1)=>hold(get('stick'),touch(34,75+x*62,75+y*62),frames),
   press:id=>hold(get(id),touch(35,0,0),1),
   click:id=>get(id).click()
 };
};
if(require.main===module)check().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>thread?.terminate());
