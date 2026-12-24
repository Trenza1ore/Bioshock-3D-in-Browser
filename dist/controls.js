'use strict';
const keypad=byId('keypad'),journal=byId('journal'),chapterChoice=byId('chapterChoice');
const guide=byId('guide'),promptBox=byId('prompt'),stick=byId('stick'),knob=byId('knob');
const prefsDialog=byId('preferences'),prefsKey='rapture.controls.v1';
const picker=byId('levelPicker'),plans=new Map();
const areaNames={'1A':'Bathysphere Station','1B':'Kashmir Restaurant','2A':'Emergency Access',
  '2B':'Surgery','3A':'Lower Wharf','3B':'Upper Wharf','4':'Submarine Bay',
  '5A':'Fort Frolic A','5B':'Fort Frolic B','6A':'Hephaestus A','6B':'Hephaestus B',
  '7':'Rapture Central Control','8A':'Olympus Heights A','8B':'Olympus Heights B',
  '9':'Point Prometheus','10':'Proving Grounds','11':'Fontaine'};
const mapCodes=['1A','1B','2A','2B','3A','3B','4','5A','5B','6A','6B','7','8A','8B','9','10','11'];
const remembered=['1A','5A'];
let selection='1A',testing=null;
// Copy only the small floor plans before transferring both bundles to
// the worker. They are 8-bit bottom-up bitmaps with a magenta color key.
function readPlans(files){
 const decode=new TextDecoder();
 for(const pack of [2,4,6,7]){
   const bytes=files['bio'+pack+'.dat'],view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
   const u32=at=>view.getUint32(at,true);
   let p=8;
   for(let i=0;i<u32(4);i++){
     const size=u32(p+6),length=u32(p+10);p+=14;
     const name=decode.decode(bytes.subarray(p,p+length));p+=length;
     const start=u32(p)+8;p+=4;
     const code=name.match(/^level_([1-3][ab]|4)\.bmp$/i)?.[1].toUpperCase();
     if(code)plans.set(code,bytes.slice(start,start+size));
   }
 }
 const areas=files['areas.bin'];
 if(areas)JSON.parse(decode.decode(files['areas.json'])).forEach((entries,i)=>{
   const [,offset,size]=entries.find(([name])=>name==='level_4.bmp');
   plans.set(mapCodes[i+7],areas.slice(offset+8,offset+8+size));
 });
}
function chooseArea(code){
 showEndings(false);
 selection=code;
 const second=mapCodes.indexOf(code)>=7;
 remembered[Number(second)]=code;
 byId('part1').hidden=second;byId('part2').hidden=!second;
 byId('tab1').setAttribute('aria-pressed',String(!second));
 byId('tab2').setAttribute('aria-pressed',String(second));
 byId('devNote').textContent=second?'Dev starts a temporary run. Your Part 2 checkpoint stays safe.':'Your game stays paused. Test saves are temporary.';
 for(const area of mapCodes)byId('stage'+area).setAttribute('aria-pressed',String(area===code));
 byId('launchLevel').textContent=(testing===code?'Restart ':'Start ')+code;
 byId('areaName').textContent=code+' · '+areaNames[code];
 const bytes=plans.get(code),canvas=byId('floorPlan');
 if(!bytes)return;
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(256,256);
 const start=new DataView(bytes.buffer,bytes.byteOffset).getUint32(10,true);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const k=54+4*bytes[start+256*(255-y)+x],i=4*(256*y+x);
   if(bytes[k]===255&&!bytes[k+1]&&bytes[k+2]===255)continue;
   image.data[i]=bytes[k+2];image.data[i+1]=bytes[k+1];image.data[i+2]=bytes[k];image.data[i+3]=255;
 }
 ctx.putImageData(image,0,0);
}
function setDevSession(code){
 testing=code;
 if(!code)linkedRun=false;
 byId('devLabel').textContent=code?'Dev · '+code:'Dev';
 byId('dev').classList.toggle('testing',!!code);
 byId('dev').setAttribute('aria-label',code?'Dev menu, testing '+code:'Dev menu');
 byId('leaveTest').hidden=!code;
 byId('titleReturn').textContent=code?(linkedRun?'Return to title':'Leave test'):'Title screen';
 if(!code)byId('devLoading').hidden=true;
 if(code)selection=code;
}
for(const code of mapCodes)byId('stage'+code).onclick=()=>chooseArea(code);
byId('tab1').onclick=()=>chooseArea(remembered[0]);
byId('tab2').onclick=()=>chooseArea(remembered[1]);
byId('dev').onclick=()=>{
 if(!loaded)return;
 chooseArea(testing||selection);
 picker.showModal();syncPause();
 byId('stage'+selection).focus({preventScroll:true});
};
byId('launchLevel').onclick=()=>{
 if(!testing)byId('leaveTest').textContent=mode==='title'?'Return to title':'Resume game';
 resetInput();silence();unlock();
 byId('toast').hidden=true;
 byId('devStatus').textContent='Loading '+selection+' · '+areaNames[selection];
 byId('devLoading').hidden=false;
 linkedRun=false;post('level',mapCodes.indexOf(selection));picker.close();
};
byId('leaveTest').onclick=()=>{post('resumeCampaign');picker.close()};
const controlPrefs={walk:100,look:100,autoRescue:true};
const rescueSwitch=byId('autoRescue');
const sliders=[['walk',byId('walkSpeed'),byId('walkValue')],['look',byId('lookSpeed'),byId('lookValue')]];
function showPreferences(values){
 controlPrefs.autoRescue=values?.autoRescue!==false;
 rescueSwitch.checked=controlPrefs.autoRescue;
 for(const [key,input,output] of sliders){
   const raw=values?.[key],min=Number(input.min),max=Number(input.max),step=Number(input.step);
   const percent=Number.isFinite(raw)?Math.max(min,Math.min(max,Math.round(raw/step)*step)):100;
   controlPrefs[key]=percent;
   input.value=String(percent);
   input.style.setProperty('--fill',100*(percent-min)/(max-min)+'%');
   output.textContent=percent+'%';
   input.setAttribute('aria-valuetext',percent+' percent');
 }
}
function readPreferences(){
 let saved;
 try{saved=JSON.parse(localStorage.getItem(prefsKey))}catch{}
 showPreferences(saved);
}
function changePreferences(next){
 showPreferences(next);post('preferences',{...controlPrefs});
 try{
   localStorage.setItem(prefsKey,JSON.stringify(controlPrefs));
   byId('settingsNote').textContent='Changes save automatically in this browser.';
 }catch{byId('settingsNote').textContent='Storage unavailable. Changes last for this session.'}
}
readPreferences();
for(const [key,input] of sliders){
 input.oninput=()=>changePreferences({...controlPrefs,[key]:Number(input.value)});
}
rescueSwitch.onchange=()=>changePreferences({...controlPrefs,autoRescue:rescueSwitch.checked});
byId('defaults').onclick=()=>changePreferences({walk:100,look:100,autoRescue:true});
byId('recover').onclick=()=>{resetInput();post('recover');prefsDialog.close()};
byId('settings').onclick=()=>{prefsDialog.showModal();syncPause()};
byId('settingsDone').onclick=()=>prefsDialog.close();
const actions=new Map(),heldKeys=new Map(),arrows=['up','down','left','right','strafeL','strafeR'];
const bindings={KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',ArrowUp:'up',ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',KeyQ:'strafeL',KeyE:'strafeR',KeyX:'ammo',KeyJ:'fire',KeyZ:'fire',KeyK:'use',KeyC:'ok',Enter:'ok',NumpadEnter:'ok',KeyR:'lsk',KeyV:'rsk',Escape:'back',Backspace:'back',KeyP:'back',BracketLeft:'lsk',BracketRight:'rsk',ShiftLeft:'speed'};
let stickPointer=null,viewPointer=null;
function panelOpen(){return guide.open||promptBox.open||prefsDialog.open||picker.open||cinema.open||journal.open||chapterChoice.open||keypad.open}
function sendKey(id,action){
 if(!loaded||!action||panelOpen()||actions.get(id)===action)return;
 clearKey(id);actions.set(id,action);
 if(action==='speed')post('boost',true);else post('key',[id,action,true]);
 mark(action,true);
}
function clearKey(id){
 const action=actions.get(id);
 if(!action)return;
 actions.delete(id);
 if(action==='speed')post('boost',false);else post('key',[id,action,false]);
 if(![...actions.values()].includes(action))mark(action,false);
}
function mark(action,val){
 document.querySelectorAll('[data-key="'+action+'"]').forEach(b=>b.classList.toggle('pressed',val));
 if(stickPointer==null&&arrows.includes(action)){
   const dir=[...actions.values()];
   const left=mode==='play'?'strafeL':'left',right=mode==='play'?'strafeR':'right';
   moveKnob(+dir.includes(right)-dir.includes(left),+dir.includes('down')-dir.includes('up'));
 }
}
function resetInput(){
 stickPointer=viewPointer=null;heldKeys.clear();byId('tileTarget').hidden=true;
 for(const id of [...actions.keys()])clearKey(id);
 post('clear');moveKnob(0,0)
}
function moveKnob(x,y){
 const scale=39/Math.max(1,Math.hypot(x,y));
 knob.style.transform='translate('+x*scale+'%,'+y*scale+'%)';
}
function joystick(e){
 const rect=stick.getBoundingClientRect(),rad=rect.width*.32;
 let x=(e.clientX-rect.x-rect.width/2)/rad,y=(e.clientY-rect.y-rect.height/2)/rad;
 const length=Math.hypot(x,y);
 moveKnob(x,y);
 if(mode==='play'){
   if(length<=.18){post('move',[0,0]);return}
   // Suppress small sideways drift near either axis. Full deflection
   // produces unit speed, including on diagonals.
   if(Math.abs(x)<length*.15)x=0;
   if(Math.abs(y)<length*.15)y=0;
   const scale=Math.min(1,(length-.18)/.82)/Math.hypot(x,y);
   post('move',[x*scale,y*scale]);return;
 }
 const vertical=Math.abs(y)>=Math.abs(x);
 if(length>.25&&!vertical)sendKey('jx',x<0?'left':'right');else clearKey('jx');
 if(length>.25&&vertical)sendKey('jy',y<0?'up':'down');else clearKey('jy');
}
stick.onpointerdown=e=>{
 if(stickPointer!==null||!loaded||panelOpen())return;
 e.preventDefault();unlock();stick.setPointerCapture(e.pointerId);stickPointer=e.pointerId;joystick(e)
};
stick.onpointermove=e=>{if(stickPointer===e.pointerId)joystick(e)};
stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{
 if(e.pointerId===stickPointer){
   stickPointer=null;clearKey('jy');clearKey('jx');
   if(mode==='play')post('move',[0,0]);
   moveKnob(0,0);
 }
};
for(const b of document.querySelectorAll('button[data-key]')){
 b.onpointerdown=e=>{
   e.preventDefault();unlock();b.setPointerCapture(e.pointerId);sendKey('p'+e.pointerId,b.dataset.key)
 };
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>clearKey('p'+e.pointerId);
 b.onclick=e=>{if(!e.detail){unlock();sendKey('access',b.dataset.key);clearKey('access')}};
}
// A drag rotates the native game camera. Use total travel in screen units,
// never a timed keypad turn. Movement, looking and firing can each be held
// by a different finger. Non-control space beside the canvas accepts drags.
const surface=byId('console');
function chooseHackButton(choice){
 if(!loaded||panelOpen()||mode!=='offer')return;
 unlock();post('hackChoice',choice);
}
byId('chooseHack').onclick=()=>chooseHackButton(0);
byId('cancelHack').onclick=()=>chooseHackButton(1);
// Native coordinates are in the displayed 320 × 240 game, independent
// of CSS scale, device pixel ratio and the decorative frame.
function hackTarget(e){
 const rect=screenView.getBoundingClientRect();
 const x=(e.clientX-rect.x)*320/rect.width,y=(e.clientY-rect.y)*240/rect.height;
 if(mode==='offer'){
   if(y>=152&&y<207&&x>=43&&x<271)return (y>=181?2:0)+(x<158?0:1);
 }else if(mode==='pipes'){
   if(x>=124&&x<320&&y>=205&&y<240)return 'flow';
   const col=Math.floor((x-138)/27),row=Math.floor((y-19)/27);
   if(col>=0&&col<6&&row>=0&&row<6)return [col,row];
 }
}
function showTile(cell){
 const marker=byId('tileTarget');
 marker.hidden=!Array.isArray(cell);
 if(marker.hidden)return;
 marker.style.left=(138+27*cell[0])/3.2+'%';
 marker.style.top=(19+27*cell[1])/2.4+'%';
}
function startView(e,onScreen){
 if(viewPointer||!loaded||panelOpen()||(!onScreen&&mode!=='play'))return;
 if(!onScreen&&e.target?.closest('button,header,#stick,.picture'))return;
 e.preventDefault();unlock();
 const owner=onScreen?screenView:surface;
 owner.setPointerCapture(e.pointerId);
 const width=Math.max(1,screenView.getBoundingClientRect().width);
 viewPointer={id:e.pointerId,x:e.clientX,y:e.clientY,dragged:false,mode,play:mode==='play',
    tap:onScreen,button:e.button,sensitivity:180/width};
 if(mode==='pipes'||mode==='offer'){
   viewPointer.initial=viewPointer.target=hackTarget(e);
   showTile(viewPointer.target);
 }
}
function look(e){
 const p=viewPointer;
 if(p?.id!==e.pointerId)return;
 if(p.mode==='pipes'&&mode==='pipes'){
   if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>7){
     const hit=hackTarget(e);
     p.target=Array.isArray(p.initial)&&Array.isArray(hit)?hit:
       p.initial==='flow'&&hit==='flow'?'flow':undefined;
     showTile(p.target);
   }
   return;
 }
 if(!p.play||mode!=='play')return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(!p.dragged&&Math.hypot(dx,dy)<4)return;
 if(!dx&&!dy)return;
 p.x=e.clientX;p.y=e.clientY;p.dragged=true;
 post('look',[dx*p.sensitivity,dy*p.sensitivity*.86]);
}
function finishView(e){
 const p=viewPointer;
 if(p?.id!==e.pointerId)return;
 if(e.type==='pointerup'){
   look(e);
   if(p.tap&&!p.dragged&&p.mode===mode){
     if(mode==='offer'){
       if(p.target!==undefined&&p.target===hackTarget(e))chooseHackButton(p.target);
     }else if(mode==='pipes'){
       if(Array.isArray(p.target)){
         clearKey('jx');clearKey('jy');post('tile',p.target);
       }
       else if(p.target==='flow'&&hackTarget(e)==='flow'){
         sendKey('tap','ok');clearKey('tap');
       }
     }else if(mode==='hack'){
       // The worker rechecks that this is still a page when the tap
       // arrives. A late tap must never turn into the board's Flow key.
       post('hackContinue');
     }else if(mode!=='hackWait'){
       sendKey('tap',p.play?(p.button===2?'use':'fire'):'ok');clearKey('tap');
     }
   }
 }
 showTile(null);viewPointer=null;
}
screenView.onpointerdown=e=>startView(e,true);
surface.onpointerdown=e=>startView(e,false);
for(const node of [surface,screenView]){
 node.onpointermove=look;
 node.onpointerup=node.onpointercancel=node.onlostpointercapture=finishView;
}
document.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||panelOpen())return;
 if(['Enter','Space'].includes(e.code)&&e.target.matches('button:focus-visible'))return;
 if(e.code==='KeyG'&&currentGoal){e.preventDefault();if(!e.repeat)byId('objective').click();return}
 if(['KeyM','KeyH','KeyF','KeyL','Comma'].includes(e.code)){
   e.preventDefault();if(!e.repeat)byId(({KeyM:'sound',KeyH:'controls',KeyF:'fullscreen',KeyL:'dev',Comma:'settings'})[e.code]).click();return;
 }
 let action=bindings[e.code];
 if(mode==='play'&&e.code==='KeyA')action='strafeL';
 if(mode==='play'&&e.code==='KeyD')action='strafeR';
 if(e.code==='Space')action=mode==='play'?'use':mode==='pipes'?'fire':'ok';
 if(/^(Digit|Numpad)[0-9]$/.test(e.code))action='num'+e.code.slice(-1);
 if(!action)return;
 e.preventDefault();if(e.repeat||heldKeys.has(e.code))return;
 unlock();heldKeys.set(e.code,action);sendKey(e.code,action);
});
window.addEventListener('keyup',e=>{heldKeys.delete(e.code);clearKey(e.code)});
function syncPause(){
 resetInput();post('pause',!!(panelOpen()||document.hidden));syncAudio()
}
window.addEventListener('blur',resetInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseFilm();syncPause()});
for(const dialog of [guide,promptBox,prefsDialog,picker,journal,chapterChoice,keypad])dialog.addEventListener('close',syncPause);
const aa=byId('fxaa'),showAA=()=>{aa.style.opacity=smooth?'1':'.4';aa.setAttribute('aria-pressed',smooth)};
showAA();
aa.onclick=()=>{smooth=!smooth;showAA();try{localStorage.setItem('rapture.fxaa',smooth?'1':'0')}catch(e){}if(drawn)present()};
byId('controls').onclick=()=>{guide.showModal();syncPause()};
byId('guideDone').onclick=()=>guide.close();
byId('titleReturn').onclick=()=>{
 guide.close();
 if(testing)post('resumeCampaign');
 else if(mode!=='title'){promptBox.showModal();syncPause()}
};
byId('cancel').onclick=()=>promptBox.close();
byId('reset').onclick=()=>{post('load','title');promptBox.close()};
byId('retry').onclick=()=>location.reload();
byId('sound').onclick=()=>{mute(!muted);unlock()};
byId('fullscreen').onclick=async()=>{
 try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
   else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();
   else throw Error();
 }catch{notify('Full screen is unavailable in this browser. Rotate the device for a wider view.')}
};
document.addEventListener('fullscreenchange',()=>{byId('fullscreen').classList.toggle('on',!!document.fullscreenElement);resetInput()});
window.addEventListener('resize',resetInput);
let currentGoal=null,chapterFilms,ryanLines,entrance,linkedRun=false;
const entranceKey='rapture.part2.entrance.v1';
function storeEntrance(data){
 entrance=data;linkedRun=true;
 byId('titleReturn').textContent='Return to title';
 try{localStorage.setItem(entranceKey,JSON.stringify(entrance))}
 catch{notify('Storage unavailable. Part 2 checkpoints last until you close the game.')}
}
function readStory(files){
 chapterFilms=JSON.parse(new TextDecoder().decode(files['slides.json']));
 ryanLines=JSON.parse(new TextDecoder().decode(files['story.json']))[4].speech;
 try{
   const previous=JSON.parse(localStorage.getItem(entranceKey));
   if(previous&&mapCodes.indexOf(previous.code)>=7&&typeof previous.back==='boolean'&&
     (!previous.back||['5A','6A','8A'].includes(previous.code)))entrance=previous;
 }catch{}
 byId('partTwo').hidden=false;
}
function showGoal(data){
 currentGoal=data;byId('objective').hidden=!data;
 if(!data)return;
 const label=data.use?'Use · '+data.use:data.title;
 byId('goalName').textContent=label;
 byId('objective').setAttribute('aria-label',label+'. Open objective');
 byId('objective').classList.toggle('ready',!!data.use);
}
function readPage(label,title,text,hint=''){
 byId('journalLabel').textContent=label;
 byId('journalTitle').textContent=title;
 byId('journalText').textContent=text;
 byId('journalHint').textContent=hint;
 journal.showModal();syncPause();
}
byId('journalDone').onclick=()=>journal.close();
byId('objective').onclick=()=>{
 const g=currentGoal;if(!g||mode!=='play')return;
 const note=g.code==='9'&&g.step<=2?'The Big Daddy carries the Suit Control System, shown as “Unknown”. Follow the arrow to Little Wonders and press Use to take the separate sample.':
   g.code==='10'?'The escort is unfinished. Follow the original route through the atrium to the lift.':
   g.code==='11'?'Drain Fontaine with the syringe, defeat him and return to the injector for the ending choices.':
   g.code==='7'&&g.step===2?'Press Crouch or C to fit under the vent. Press it again to stand on the other side.':
   g.use==='Enter code'?'Press Use to open the keypad. Read diary shows the clue.':
   g.code==='5B'?'The photo targets use the original locations. Move close and press Use or Space to collect the photo.':
   'Follow the arrow. When the prompt turns green, press Use or Space.';
 readPage(areaNames[g.code]+' · '+g.step+' / '+g.total,g.title,g.detail||note,g.detail?note:'');
};
function crossing(code){
 resetInput();silence();byId('devLoading').hidden=false;
 byId('devStatus').textContent='Loading '+code+' · '+areaNames[code];
}
function voltageSound(cue){
 if(cue==='cancel'){processSound([-701,null,0]);return}
 const file=cue==='friendly'?'security_bot_hacked_whir.qcp':cue==='sentry'?'bot_fire.qcp':cue==='deploy'?'security_bot_activate.qcp':cue==='needle'?'little_sister_insert_needle.qcp':cue==='drain'?'little_sister_extract_adam.qcp':cue==='break'?'grenade_explosion.qcp':cue==='ignite'?'incinerate.qcp':cue==='blast'?'grenade_explosion.qcp':cue==='throw'?'grenade_launcher_fire.qcp':cue==='charge'?'electrobolt.qcp':cue==='hit'?'enemy_electrocuted.qcp':null;
 if(!file||!clips)return;
 const key=Object.keys(clips).find(k=>clips[k][3]===file);
 if(key)processSound([cue==='sentry'?-704:cue==='needle'?-703:(cue==='charge'||cue==='ignite')?-701:-702,key,36]);
}

function sequence(key){
 if(key==='endings'){byId('dev').click();showEndings(true);byId('goodEnding').focus();return}
 if(key==='ryan'){
   readPage('Rapture Central Control','Andrew Ryan',ryanLines.slice(0,-1).join(' '),'Atlas · '+ryanLines.at(-1));return
 }
 playReel('Tenenbaum’s safehouse',chapterFilms[1],true);
}
let combination='',checking=false;
function drawDigits(){
 byId('digits').textContent=combination.padEnd(4,'–').split('').join(' ');
}
function dial(key){
 if(checking)return;
 if(key==='clear')combination='';
 else if(key==='erase')combination=combination.slice(0,-1);
 else combination+=key;
 byId('dialHint').textContent='Enter four digits';
 drawDigits();
 if(combination.length===4){checking=true;post('digits',combination)}
}
function openLock(data){
 checking=false;dial('clear');
 byId('keypadName').textContent=data.title;
 byId('doorClue').textContent=data.clue[0]+' · '+data.clue[2];
 byId('doorClue').hidden=true;
 byId('readClue').setAttribute('aria-expanded','false');
 keypad.showModal();syncPause();byId('dial1').focus({preventScroll:true});
}
function checkLock(success){
 checking=false;
 if(success){keypad.close();return}
 combination='';drawDigits();
 byId('dialHint').textContent=success===false?'Incorrect code. Try again.':'Door unavailable. Reopen the keypad.';
}
byId('readClue').onclick=()=>{
 const clue=byId('doorClue');
 clue.hidden=!clue.hidden;
 byId('readClue').setAttribute('aria-expanded',String(!clue.hidden));
};
for(let i=0;i<=9;i++)byId('dial'+i).onclick=()=>dial(String(i));
byId('dialClear').onclick=()=>dial('clear');
byId('dialUndo').onclick=()=>dial('erase');
keypad.addEventListener('keydown',e=>{
 const num=/^(?:Digit|Numpad)([0-9])$/.exec(e.code);
 if(!num&&e.code!=='Backspace'&&e.code!=='Delete')return;
 e.preventDefault();e.stopPropagation();
 if(!e.repeat)dial(num?num[1]:e.code==='Backspace'?'erase':'clear');
});
function newChapter(){
 playReel('The story so far',chapterFilms[0],true,()=>{crossing('5A');post('chapter',null)});
}
byId('partTwo').onclick=()=>{
 if(!loaded||!chapterFilms||testing)return;
 unlock();byId('leaveTest').textContent='Return to title';
 if(!entrance){newChapter();return}
 byId('chapterTitle').textContent=areaNames[entrance.code]+(entrance.back?' · Return':'');
 chapterChoice.showModal();syncPause();byId('continueChapter').focus();
};
byId('freshChapter').onclick=()=>{chapterChoice.close();newChapter()};
byId('continueChapter').onclick=()=>{
 crossing(entrance.code);post('chapter',entrance);chapterChoice.close();
};
init().catch(fail);
