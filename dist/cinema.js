// The Part 2 DAT contains the original artwork. Its two surviving scripts
// specify 240x125 cells at Y=0/128, but neither contains ending timings.
'use strict';
const cinema=byId('cinema'),filmArt=byId('filmArt');
const stillURL=name=>window.stills?.[name]||'scenes/'+name;
function endingReel(kind,order,times){
 return order.map((id,i)=>({
   name:'cutscene_'+kind+'end_'+(1+(id>>1))+'.png',bottom:id%2,ms:times[i]
 }));
}
const endings={
 // Read the diploma before the ring, following the embedded captions.
 good:endingReel('good',[0,1,2,3,4,5,6,7,9,8,10,11],
     [2100,2000,1300,1000,1150,2450,2300,3600,2600,2600,2700,4000]),
 bad:endingReel('bad',[0,1,2,3,4,5,6,7,8,9,10,11,12,13],
     [2400,2900,1600,2000,1600,1300,1550,1250,1200,1200,1350,1850,1300,3800])
};
let autoExit=false,onFilmClose=null,reel=[],panel=0,filmTimer,running=false,finished=false,generation=0;
function showEndings(active){
 byId('tabFilm').setAttribute('aria-pressed',String(active));
 byId('endings').hidden=!active;byId('levelOptions').hidden=active;
 if(active){
   for(const tab of ['tab1','tab2'])byId(tab).setAttribute('aria-pressed','false');
   for(const key of ['good','bad'])byId(key+'Thumb').src=stillURL(endings[key][0].name);
 }
}
function filmButtons(){
 byId('filmToggle').textContent=finished?'Replay':running?'Pause':'Play';
 byId('filmPrev').disabled=!panel;
 byId('filmNext').disabled=panel===reel.length-1;
}
function pauseFilm(){
 clearTimeout(filmTimer);generation++;running=false;
 if(cinema.open)filmButtons();
}
function showPanel(n,play){
 pauseFilm();
 panel=Math.max(0,Math.min(n,reel.length-1));
 running=play&&!document.hidden;finished=false;
 const frame=reel[panel],stamp=generation;
 filmArt.style.top=frame.bottom?'-102.4%':'0%';
 byId('filmCaption').hidden=!frame.text;
 byId('filmCaption').textContent=frame.text||'';
 byId('filmScreen').hidden=!frame.name;
 if(frame.name)filmArt.src=stillURL(frame.name);
 byId('filmCount').textContent=(panel+1)+' / '+reel.length;
 byId('filmProgress').style.width=100*(panel+1)/reel.length+'%';
 filmButtons();
 // Start the clock only when this panel is ready. Decoding an old
 // frame after a seek or close must not restart playback.
 const ready=()=>{
   if(stamp!==generation||!cinema.open||!running)return;
   filmTimer=setTimeout(()=>{
     if(stamp!==generation)return;
     if(panel+1<reel.length)showPanel(panel+1,true);
     else if(autoExit)cinema.close();
     else{running=false;finished=true;filmButtons()}
   },frame.ms);
 };
 if(frame.name&&filmArt.decode)filmArt.decode().then(ready,()=>{
   if(stamp!==generation)return;
   pauseFilm();byId('filmCount').textContent='Panel unavailable';
 });
 else ready();
}
function playReel(title,frames,auto=false,done=null){
 autoExit=auto;onFilmClose=done;
 byId('skipFilm').hidden=!auto;cinema.classList.toggle('chapter',auto);
 reel=frames;byId('filmTitle').textContent=title;
 cinema.showModal();if(auto)syncPause();showPanel(0,true);
}
function toggleFilm(){
 if(running)pauseFilm();else showPanel(finished?0:panel,true);
}
byId('tabFilm').onclick=()=>showEndings(true);
byId('goodEnding').onclick=()=>playReel('Good ending',endings.good);
byId('badEnding').onclick=()=>playReel('Bad ending',endings.bad);
byId('filmToggle').onclick=byId('filmScreen').onclick=toggleFilm;
byId('filmPrev').onclick=()=>showPanel(panel-1,false);
byId('filmNext').onclick=()=>showPanel(panel+1,false);
byId('skipFilm').onclick=()=>cinema.close();
cinema.addEventListener('close',()=>{
 pauseFilm();
 if(autoExit){
   autoExit=false;const done=onFilmClose;onFilmClose=null;
   if(done)done();syncPause();
 }
});
cinema.addEventListener('keydown',e=>{
 if(e.code==='Space'||e.code==='ArrowLeft'||e.code==='ArrowRight'){
   e.preventDefault();e.stopPropagation();
   if(e.code==='Space'){if(!e.repeat)toggleFilm()}
   else showPanel(panel+(e.code==='ArrowLeft'?-1:1),false);
 }
});
