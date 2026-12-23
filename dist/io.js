'use strict';
const byId=id=>document.getElementById(id),body=document.body,screenView=byId('screen');
const ctx=screenView.getContext('2d',{alpha:false}),img=ctx.createImageData(320,240);
const rgba=new Uint32Array(img.data.buffer),rgb=new Uint32Array(65536);
for(let i=0;i<65536;i++){
 const r=i>>>11,g=i>>5&63,b=i&31;
 rgb[i]=0xff000000|(b<<3|b>>2)<<16|(g<<2|g>>4)<<8|(r<<3|r>>2);
}
let worker,mode='loading',loaded=false,audio,clips,clipData,master,muted=false,allowAudio=false;
const playing=new Map(),decoded=new Map(),saveKey='rapture.7705.save';
const post=(type,data)=>worker?.postMessage({type,data});
function decode64(str){
 const data=atob(str),bytes=new Uint8Array(data.length);
 for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);return bytes;
}
function encode64(bytes){
 let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);
}
async function unpack(name){
 let raw;
 if(window.packaged)raw=decode64(window.packaged[name]);
 else{
   const r=await fetch('./'+name+'.bin');if(!r.ok)throw Error('Game data '+r.status);
   raw=await r.arrayBuffer();
 }
 let bytes=new Uint8Array(raw);
 if(bytes[0]===31&&bytes[1]===139){
   if(!window.DecompressionStream)throw Error('This browser lacks gzip support. Try a current version of Chrome, Safari or Firefox.');
   bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 }
 if(bytes[0]!==9||bytes[5]!== (name==='game'?98:97))throw Error('Could not read the '+name+' bundle. Try reloading the page.');
 let p=0,files=Object.create(null),v=new DataView(bytes.buffer),dec=new TextDecoder();
 while(p<bytes.length){
   let l=bytes[p],len=v.getUint32(p+1,true);p+=5;
   const key=dec.decode(bytes.subarray(p,p+l));p+=l;
   files[key]=bytes.subarray(p,p+len);p+=len;
 }
 return files;
}
function notify(text){
 const el=byId('toast');el.textContent=text;el.hidden=false;
 clearTimeout(notify.t);notify.t=setTimeout(()=>el.hidden=true,2800);
}
function fail(e){
 loaded=false;console.error(e);byId('loading').hidden=false;
 byId('loaderText').textContent='Playback stopped';
 byId('detail').textContent=String(e).slice(0,150);byId('retry').hidden=false;
}
function silence(){for(const s of playing.values())s.node?.stop();playing.clear()}
async function play(id,s){
 if(!audio||!clipData||!allowAudio||!s||s.node||s.requested)return;
 if(!clips[s.key])return;
 s.requested=true;
 try{
   const [off,length]=clips[s.key];
   if(!decoded.has(s.key))decoded.set(s.key,audio.decodeAudioData(clipData.slice(off,off+length).buffer));
   const buffer=await decoded.get(s.key);
   if(playing.get(id)!==s)return;
   const node=s.node=audio.createBufferSource(),gain=audio.createGain();
   node.buffer=buffer;gain.gain.value=Math.min(1,(s.volume??40)/50);
   node.connect(gain).connect(master);node.start();
   node.onended=()=>{if(playing.get(id)===s)playing.delete(id)};
 }catch(e){console.debug('Skipped audio clip',e)}
}
function processSound([id,key,volume]){
 playing.get(id)?.node?.stop();playing.delete(id);
 if(key){const s={key,volume};playing.set(id,s);play(id,s)}
}
function unlock(){
 try{
   if(!audio){
     audio=new(window.AudioContext||window.webkitAudioContext)();
     master=audio.createGain();master.gain.value=muted?0:1;master.connect(audio.destination);
   }
   if(audio.state!=='running'&&!document.hidden)audio.resume().catch(()=>{});
   allowAudio=true;
   for(const [id,s] of playing)play(id,s);
 }catch(e){console.debug('Audio unavailable',e)}
}
function syncAudio(){
 if(!audio)return;
 if(document.hidden||document.querySelector('dialog[open]'))audio.suspend().catch(()=>{});
 else if(allowAudio)audio.resume().catch(()=>{});
}
function mute(set){
 muted=set;
 byId('sound').setAttribute('aria-label',muted?'Unmute':'Mute');
 byId('sound').title=muted?'Unmute (M)':'Mute (M)';
 byId('sound').classList.toggle('off',muted);
 if(master)master.gain.value=muted?0:1;
 try{localStorage.setItem('rapture.muted',muted?'1':'0')}catch{}
}
function handle({data:{type,data,mode:state,arrow}}){
 if(type==='frame'){
   if(state!==mode||!loaded){
     if(loaded&&((state==='play')!==(mode==='play')||mode==='pipes'||state==='pipes'))resetInput();
     mode=state;body.dataset.mode=mode;
     body.classList.toggle('active',mode==='play');
     body.classList.toggle('intro',mode==='film'||mode==='story'||mode==='loading');
     byId('loading').hidden=true;loaded=true;byId('dev').disabled=false;
   }
   for(let i=0;i<76800;i++)rgba[i]=rgb[data[i]];
   ctx.putImageData(img,0,0);
   showCompass(arrow);
 }else if(type==='objective')showGoal(data);
 else if(type==='crossing')crossing(data);
 else if(type==='keypad')openLock(data);
 else if(type==='lockResult')checkLock(data);
 else if(type==='voltage')voltageSound(data);
 else if(type==='sequence')sequence(data);
 else if(type==='checkpoint')storeEntrance(data);
 else if(type==='diary')readPage(data[0],data[1],data[2]);
 else if(type==='dev'){
   setDevSession(data);
 }else if(type==='levelReady'){
   byId('devLoading').hidden=true;resetInput();
 }else if(type==='rescued'){
   resetInput();notify(data);
 }else if(type==='notice')notify(data);
 else if(type==='error')fail(data);
 else if(type==='save'){
   try{if(data)localStorage.setItem(saveKey,encode64(data));else localStorage.removeItem(saveKey)}
   catch{notify('Browser storage unavailable. Saves last until you close the game.')}
 }else if(type==='silence')silence();
 else if(type==='sound')processSound(data);
}
async function init(){
 let save;
 try{
   const file=localStorage.getItem(saveKey);if(file)save=decode64(file);
   mute(localStorage.getItem('rapture.muted')==='1');
 }catch{}
 const game=unpack('game');
 // A missing optional development pack must not block a campaign.
 const prototype=unpack('part2').catch(e=>{console.warn(e);return null});
 unpack('sound').then(f=>{
   clipData=f['audio.bin'];for(const [id,s] of playing)play(id,s)
 }).catch(()=>notify('Audio unavailable'));
 const url=window.workerCode?URL.createObjectURL(new Blob([window.workerCode],{type:'text/javascript'})):'./runner.js';
 worker=new Worker(url);worker.onmessage=handle;worker.onerror=e=>fail(e.message||'Could not start the game thread');
 const files=await game;clips=JSON.parse(new TextDecoder().decode(files['audio.json']));
 const extra=await prototype,transfer=[files.title.buffer];
 if(extra){Object.assign(files,extra);readStory(files);transfer.push(extra['areas.bin'].buffer)}
 else{byId('tab2').disabled=true;byId('tab2').textContent='Part 2 unavailable'}
 readPlans(files);
 worker.postMessage({type:'init',files,save,preferences:{...controlPrefs}},transfer);
}
