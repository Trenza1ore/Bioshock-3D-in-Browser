// Usage: node trailer.cjs scratch-dir Rapture-Touch.mp4 QR.jpeg output.mp4
// Scratch holds render.py worker captures and art, pipes, bank, rush and conformed C takes.
const fs=require('fs'),path=require('path'),{execFileSync:run}=require('child_process');
const [root,reel,qr,out]=process.argv.slice(2).map(p=>path.resolve(p));
process.chdir(root);
const ff=(...a)=>run('ffmpeg',['-nostdin','-v','error','-y','-filter_threads',2,'-filter_complex_threads',2,...a],{stdio:'inherit'});
const magic=(...a)=>run('magick',a);
const gold='#efc477',ivory='#fff1cd',blue='#86e7d4',ink='#04171b';
const language=process.env.TRAILER_LANG || 'en';
const lines=require('./lines.json');
function copyLine(id){
 const value=lines[id]?.[language];
 if(typeof value!=='string'||!value.trim()||/[\r\n]/.test(value))throw Error('Invalid line '+id);
 return value;
}
function txt(x,y,t,z,c=ivory,font='Bebas Neue',ls=1){
 if(/[一-鿿，。？《》／]/u.test(t)){
  const width=x===377?635:x===640?1120:x===430?690:x===998?350:x===253?400:460;
  const units=Array.from(t).reduce((n,ch)=>n+(ch.charCodeAt(0)<128?.68:1),0);
  ls=z>=36?1:Math.min(ls,2);
  z=Math.min(z<20?24:z,Math.floor((width-ls*t.length)/units));
  font=z>=36?'Noto Serif CJK SC':'Noto Sans CJK SC';
 }
 const value=t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 return `<text x="${x}" y="${y}" fill="${c}" font-size="${z}" text-anchor="middle" font-family="${font}" font-weight="${font.startsWith('Noto')&&z>=36?700:400}" letter-spacing="${ls}">${value}</text>`;
}
const box=(x,y,w,h,f=ink,c=gold,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${c}"/>`;
const line=(x,y,a,b,c=gold)=>`<path d="M${x} ${y}L${a} ${b}" stroke="${c}"/>`;
function pic(file,x,y,w,h){return `<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" xlink:href="data:image/png;base64,${fs.readFileSync(file).toString('base64')}"/>`}
function svg(file,s){
 fs.writeFileSync(file,`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1920" height="1080" viewBox="0 0 1280 720"><defs>
 <linearGradient id="metal" x2=".2" y2="1"><stop stop-color="#fff4c9"/><stop offset=".5" stop-color="#edc07c"/><stop offset="1" stop-color="#b78746"/></linearGradient>
 <linearGradient id="steel" x2=".9" y2=".3"><stop stop-color="#182529"/><stop offset=".15" stop-color="#93a09c"/><stop offset=".32" stop-color="#324248"/><stop offset=".93" stop-color="#132225"/><stop offset="1" stop-color="#8b9997"/></linearGradient></defs>${s}</svg>`)
}
function ornament(x,y,w=180){
 let s=line(x-w,y,x-22,y)+line(x+22,y,x+w,y)+line(x-w*.68,y+5,x-32,y+5)+line(x+32,y+5,x+w*.68,y+5);
 for(const d of [-1,0,1])s+=`<path fill="${d?gold:blue}" d="M${x+12*d} ${y-9+4*Math.abs(d)} l4 ${9-4*Math.abs(d)} -4 ${9-4*Math.abs(d)} -4 -${9-4*Math.abs(d)}Z"/>`;return s
}
function rim(){
 let s=box(25,25,1230,670,'none','#c89851')+box(32,32,1216,656,'none','#906d3c');
 for(let x of [0,1280])for(let y of [0,720])s+=`<g transform="translate(${x} ${y}) scale(${x?-1:1} ${y?-1:1})"><path stroke="${gold}" fill="none" d="M18 145V55H55V18H145 M24 120V65H65V24H120 M40 90V40H90 M47 47L90 90"/></g>`;
 return s
}
const metal='url(#metal)',tag=(x,y,t)=>txt(x,y,t,19,blue,'Jost',4);
function phone(){
 let s=box(0,0,370,566,'url(#steel)','#9aa8a4',43)+box(7,7,356,552,'#0a1117','#151616',39)+box(20,20,330,312,'#020508','#39474b',24);
 s+=box(140,32,90,5,'#253034','#434949',2)+txt(185,63,'NOKIA',18,'#d3d7d8','Montserrat',3)+pic('title.png',25,73,320,240);
 s+=box(24,344,322,81,'url(#steel)','#4a5f60',18)+box(134,341,102,87,'#10181b','#afbec2',15)+box(150,352,70,65,'url(#steel)','#bac3c0',11)+box(157,358,56,53,'#101619','#566165',9);
 for(let j of [0,1]){
  s+=box(29+j*211,350,101,31,'#101519','#495052',8)+line(66+j*211,365,92+j*211,365,ivory)+box(29+j*211,385,101,32,'#101519','#495052',8)+txt(79+j*211,409,'☎',22,j?'#ff695e':'#7bea92','DejaVu Sans');
 }
 for(let i=0;i<12;i++){
  let x=26+i%3*107,y=433+Math.floor(i/3)*29;
  s+=box(x,y,103,26,'#1e292e','#4d5b5e',6)+txt(x+51,y+20,'123456789*0#'[i],19,'#d1d5cc','Jost')
 }
 return '<g transform="translate(732 70) rotate(5 185 283)">'+s+'</g>'
}
function settings(i){
 let s=box(570,161,610,396,'#082229',gold,10)+txt(875,220,'Settings',40,gold);
 for(let j=0;j<2;j++){
  let value=100+5*Math.min(10,Math.max(0,i-j*14)),x=633+(value-(j?25:50))/(j?225:150)*485,y=292+j*92;
  s+=txt(810,y-22,j?'Camera sensitivity':'Walking speed',22,ivory,'Jost')+txt(1090,y-22,value+'%',23,blue)+box(633,y,485,4,ink,'#856741')+box(633,y,x-633,4,blue,blue)+box(x-10,y-9,22,22,gold,ivory,11)
 }
 return s+txt(707,443,'Auto rescue',22,ivory,'Jost')+box(1055,420,62,30,'#12665c',blue,15)+box(1090,423,24,24,blue,ink,12)+box(631,476,488,48,ink,gold,4)+txt(875,509,'Return to solid ground',24,gold)
}
const maps=[['Welcome to Rapture','1A','1B'],['Medical Pavilion','2A','2B'],['Neptune’s Bounty','3A','3B'],['Smuggler’s Hideout','4'],['Fort Frolic','5A','5B'],['Hephaestus','6A','6B'],['Central Control','7'],['Olympus Heights','8A','8B'],['Point Prometheus','9'],['Proving Grounds','10'],['Fontaine','11']];
function menu(code){
 let n=maps.findIndex(row=>row.includes(code)),tab=code==='end'?2:+(n>=4);
 let s=box(505,105,697,515,'#072226',gold,9)+txt(633,174,'DEV MENU',39,gold);
 ['Part 1','Part 2','Endings'].forEach((t,i)=>s+=box(780+i*126,136,112,48,i===tab?gold:ink,gold,4)+txt(836+126*i,169,t,24,i===tab?ink:ivory));
 if(tab===2){
  for(let i=0;i<2;i++)s+=pic((i?'bad':'good')+'Thumb.png',545+320*i,279,295,148)+txt(692+320*i,477,i?'Bad ending':'Good ending',30,gold);
  return s+txt(853,550,'Original artwork  ·  Reconstructed playback',20,ivory,'Jost')
 }
 maps.slice(tab?4:0,tab?11:4).forEach(([title,...ids],i)=>{
  const y=(tab?213:233)+i*(tab?43:65);
  s+=txt(649,y+24,title,20,ivory,'Jost',0);
  ids.forEach((k,j)=>s+=box(760+j*54,y,46,35,k===code?gold:ink,gold,4)+txt(783+j*54,y+26,k,22,k===code?ink:ivory))
 });
 return s+pic(code+'.png',894,218,270,270)+txt(1030,518,code+'  ·  '+maps[n][0],20,blue)+txt(697,568,'$500   ·   7 kits   ·   7 hypos   ·   5 Auto-Hacks',17,ivory,'Jost',0)+box(917,540,225,48,gold,ivory,4)+txt(1030,573,'START '+code,26,ink)
}
const deck=(small,large,sub='')=>rim()+tag(640,244,small)+ornament(640,284,230)+txt(640,407,large,112,metal)+txt(640,469,sub,28,ivory,'Jost');
const left=(tagline,a,b,x=265)=>tag(x,252,tagline)+txt(x,342,a,68,metal)+txt(x,415,b,68,metal)+ornament(x,467,137);
const titleCard=()=>rim()+tag(430,158,copyLine('end.1'))+txt(430,229,copyLine('end.2'),59,ivory)+ornament(430,268,237)+txt(430,414,copyLine('end.3'),141,metal)+txt(430,483,copyLine('end.4'),55,blue,'Bebas Neue',11)+txt(430,549,copyLine('end.5'),19,gold,'Jost')+box(817,133,362,362,'white',gold,7)+txt(998,538,copyLine('end.6'),26,gold,'Bebas Neue',3)+line(133,585,1147,585)+txt(640,636,'github.com/Trenza1ore/Bioshock-3D-in-Browser',31,ivory,'Jost')+txt(640,672,copyLine('end.7'),18,blue,'Jost');
const raw=(n,i=0)=>['-f','rawvideo','-pix_fmt','rgb565le','-s','320x240','-framerate',14,'-skip_initial_bytes',153600*i,'-i',n+'.raw'];
function prepare(){
 ff(...raw('art'),'-frames:v',1,'title.png');
 for(let k of ['1A','2A','3B','4','5A','8B','9'])magic(k+'.bmp','-transparent','#ff00ff',k+'.png');
 for(let k of ['good','bad'])magic(k+'.png','-crop','256x128+0+0','+repage',k+'Thumb.png');
 magic('ocean.png','-resize','1920x1080^','-gravity','center','-extent','1920x1080','-fill','#00131b','-colorize','62%','sea.png');
}
const ui=(i)=>['-ss',i/14,'-i',reel];
let cursor=0,clips=[],sounds=[];
const cue=(t,name,v=.28)=>sounds.push([t,name,v]);
const seq=(pattern,fps=10)=>['-framerate',fps,'-i',pattern+'%03d.svg'];
function take(name,duration,inputs,filter,fade=.1){
 const index=clips.length,frames=Math.round(duration*30);
 console.log(cursor,name);
 clips.push(name+'.mp4');
 cursor+=duration;
 if(process.env.ONLY&&!process.env.ONLY.split(',').includes(name))return;
 ff(...inputs,'-filter_complex',filter+`,setsar=1,fps=30,tpad=stop_mode=clone:stop_duration=${duration},trim=end_frame=${frames},`+(fade?`fade=in:0:${Math.max(1,Math.round(fade*30))},`:'')+'format=yuv420p[v]',
 '-map','[v]','-frames:v',frames,'-an','-c:v','libx264','-crf',16,'-preset','veryfast','-threads',5,'-g',60,'-video_track_timescale',90000,name+'.mp4')
}
function card(name,duration,art,animated=false){
 const frames=duration*30;
 if(animated)for(let i=0;i<duration*10;i++)svg(name+String(i).padStart(3,'0')+'.svg',art(i));
 else svg(name+'.svg',art);
 let end=name==='end',still=['-i','sea.png','-i',name+'.svg'];
 if(animated)take(name,duration,['-loop',1,'-framerate',10,'-i','sea.png',...seq(name)],'[0][1]overlay=shortest=1,format=yuv420p',.16);
 else if(end)take(name,duration,[...still,'-i',qr],'[0][1]overlay[card];[2]scale=492:492:flags=lanczos[q];[card][q]overlay=1251:225,loop=loop=200:size=1:start=0,setpts=N/30/TB',.35);
 else take(name,duration,still,`[0][1]overlay,scale=2880:1620,zoompan=z='1+0.032*on/${frames}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=${frames}:s=1920x1080:fps=30`,.3)
}
function play(name,duration,start,speed=1){
 take(name,duration,ui(start),`[0]setpts=(PTS-STARTPTS)/${speed},fps=30,scale=1920:1080:flags=lanczos`,.05)
}
function panel(name,duration,source,first,rate,art,x=580,y=105,w=640){
 const count=Math.ceil(duration*rate);
 for(let i=0;i<count;i++)svg(name+String(i).padStart(3,'0')+'.svg',rim()+box(x-7,y-7,w+14,w*.75+14,'none',gold,5)+box(x-3,y-3,w+6,w*.75+6,'none',gold)+art(i));
 const args=raw(source,first);args[args.indexOf('-framerate')+1]=rate;
 take(name,duration,['-loop',1,'-framerate',rate,'-i','sea.png',...args,...seq(name,rate)],`[1]scale=${w*1.5}:${w*1.125}:flags=neighbor[g];[0][g]overlay=${x*1.5}:${y*1.5}:shortest=1[b];[b][2]overlay=shortest=1`,.14)
}
function edit(){
 card('phone',5,rim()+phone()+tag(377,222,copyLine('phone.1'))+txt(377,330,copyLine('phone.2'),94,metal)+txt(377,421,copyLine('phone.3'),78,ivory)+ornament(377,479));
 card('back',4,deck(copyLine('back.1'),copyLine('back.2'),copyLine('back.3')));
 // One stationary title and frame across the two original cinematics.
 const movie=(name,i,fps)=>raw(name,i).map(v=>v===14?fps:v);
 svg('welcome.svg',rim()+box(573,113,654,494,'none',gold,5)+box(577,117,646,486,'none',gold)+
    left(copyLine('welcome.1'),copyLine('welcome.2'),copyLine('welcome.3'),296)+txt(296,520,copyLine('welcome.4'),27,ivory,'Jost'));
 take('welcome',5,['-loop',1,'-framerate',30,'-i','sea.png','-i','welcome.svg',...movie('deep',254,19),...movie('deep',1380,26)],
   '[0][1]overlay[bg];[2]fps=30,format=yuv444p,setpts=PTS-STARTPTS,fps=30[g];[3]fps=30,format=yuv444p,setpts=PTS-STARTPTS,fps=30[p];'+
   '[g][p]xfade=transition=fade:duration=0.6:offset=1.8,trim=duration=5,scale=960:720:flags=neighbor[vw];[bg][vw]overlay=870:180:shortest=1,fade=out:st=4.76:d=0.24',.26);
 // Overlap both flights by 16 frames without extending the three-second shot.
 take('swim',3,[...movie('bank',8,30),...movie('rush',18,30)],
   '[0]format=yuv444p,setpts=PTS-STARTPTS,fps=30[b];[1]format=yuv444p,setpts=PTS-STARTPTS,fps=30[r];'+
   '[b][r]xfade=transition=fadeblack:duration=0.533333:offset=1.4,trim=duration=3,crop=320:180:0:46,scale=1920:1080:flags=neighbor,fade=out:st=2.74:d=0.26',.22);
 // Only the map change fades. Both impacts in the first fight remain in view.
 take('encounters',12,['-i',path.join(path.dirname(reel),'Wrench-and-Carriage-V4.mp4')],
   "[0]fps=30,fade=out:st=7.2:d=0.3:enable='lt(t,7.5)',fade=in:st=7.5:d=0.32:enable='gte(t,7.5)',scale=1920:1080:flags=lanczos",.15);
 take('plasmid',3,ui(10),'[0]fps=30,scale=1920:1080:flags=lanczos',0);
 card('keys',3,rim()+tag(640,191,copyLine('keys.1'))+txt(640,316,copyLine('keys.2'),83,metal)+ornament(640,368)+txt(640,455,copyLine('keys.3'),32,ivory,'Jost'));
 const taps=JSON.parse(fs.readFileSync('pipes.json')).states;
 panel('pipesGame',5,'pipes',25,20,i=>{
  const cell=taps[i+25].tile||taps[i+24].tile||taps[i+23].tile;
  return left(copyLine('pipes.1'),copyLine('pipes.2'),copyLine('pipes.3'),280)+(cell?box(580+276+54*cell[0],120+38+54*cell[1],54,54,'none',blue)+box(580+275+54*cell[0],120+37+54*cell[1],56,56,'none',blue):'')
 },580,120);
 const saved=35; // Take C, with its actual automatic return.
 panel('safety',2.5,'saved',0,20,i=>i<saved?left(copyLine('fall.1'),copyLine('fall.2'),copyLine('fall.3'),286):left(copyLine('rescue.1'),copyLine('rescue.2'),copyLine('rescue.3'),286)+(lines['rescue.4'][language] ? txt(286,536,copyLine('rescue.4'),21,ivory,'Jost') : ''),580,120);
 card('maps',4.5,i=>rim()+left(copyLine('maps.1'),copyLine('maps.2'),copyLine('maps.3'),253)+menu(['1A','2A','3B','4'][Math.min(3,Math.floor(i/12))]),true);
 card('below',4,deck(copyLine('below.1'),copyLine('below.2'),copyLine('below.3')));
 card('second',3,i=>rim()+left(copyLine('second.1'),copyLine('second.2'),copyLine('second.3'),253)+menu(i<6?'4':i<17?'5A':i<24?'8B':'9'),true);
 card('part2',4,deck(copyLine('part2.1'),copyLine('part2.2'),copyLine('part2.3')));
 play('metroGame',2,91);play('city',3,133);play('blast',2,175);
 // Preserve the last three native captions. Each cut is timed to the same audio stem.
 const editList=JSON.parse(fs.readFileSync('encounter/edit.json'));
 for(const [name,first,duration,speed] of editList){
  const tail=name==='drain'?',fade=out:st=3.0:d=0.2':name==='storm'?',fade=out:st='+(duration-.14)+':d=0.14':'';
  take(name,duration,['-ss',first/20,'-i','encounter/fight.mp4'],'[0]settb=AVTB,setpts=(PTS-STARTPTS)/'+speed+',fps=30,scale=1920:1080:flags=lanczos'+tail,name==='speech'?.12:name==='storm'?.2:0);
 }
 card('end',7,titleCard());
 if(Math.abs(cursor-90)>.001)throw Error('Unexpected duration '+cursor)
}
prepare();edit();
function mix(){
 // Short handset chime followed by the player's own score and sound effects.
 const tone=[659,988,1318].map((hz,i)=>'0.22*sin(2*PI*'+hz+'*t)*exp(-6*max(0,t-'+i*.15+'))*gte(t,'+i*.15+')').join('+');
 ff('-f','lavfi','-i',"aevalsrc='"+tone+"':s=44100:d=1.6",'ring.wav');
 cue(0,'ambience',.17);cue(.56,'ring.wav',.65);cue(2.25,'title_music.mid',.36);
 cue(5,'big_daddy_bang_on_vent',.18);cue(9,'pipe_squeaking_bg',.16);cue(11,'swim',.25);cue(13.9,'ambience',.13);
 cue(14,'sliding_door',.14);cue(15.7,'waterfall',.12);
 cue(18.43,'pick_up',.32);cue(21.71,'bread_attack_2',.25);
 for(const t of [23.43,24]){cue(t-.1,'wrench_swish',.3);cue(t,'wrench_body_hit',.4)}
 // The MIDI has a long silent tail. Crossfade into the handset recording here.
 cue(23.65,'title_music.qcp',.145);cue(24.5,'ambience',.08);
 cue(24.5+33/14,'electrobolt',.41);cue(24.5+37/14,'enemy_electrocuted',.28);
 cue(24.5+57/14,'wrench_swish',.32);cue(24.5+58/14,'wrench_body_hit',.49);
 cue(39.6,'suspense_bg',.22);
 cue(29+20/14,'incinerate',.43);cue(31.7,'equip_weapon',.25);
 cue(32,'water dripping',.14);
 for(const [i,n] of JSON.parse(fs.readFileSync('pipes.json')).track)if(i>=25&&i<125)cue(35+(i-25)/20,n,.32);
 cue(38.81,'Goal_alert',.22);
 cue(40.44,'debris_fall',.25);cue(41.75,'player_resurrected',.27);cue(42,'ambience',.1);
 for(const t of [42.5,43.7,44.9,46.1,51.6,52.7,53.4])cue(t,'menu_selection',.18);
 cue(47.2,'radio_diary',.23);cue(48.8,'pipe_scrape',.19);
 cue(50.3,'ambience',.18);cue(51,'pipe_squeaking_bg',.14);
 cue(54,'big_daddy_bang_on_vent',.24);cue(58.25,'door_sound',.28);cue(60,'ambience',.16);
 cue(63+16/14,'shotgun_fire',.42);cue(63+22/14,'grenade_explosion',.23);
 ff('-i','jhonycutscene_bg.mid.mp3','-af','atrim=end=11,afade=out:st=9.6:d=1.4','lead.wav');
 cue(54.45,'lead.wav',.8);
 cue(65,'shortcircuitbg',.14);cue(65,'ambience',.18);cue(65.2,'jhonycutscene_bg.mid',.91);
 const cuts=JSON.parse(fs.readFileSync('encounter/edit.json'));
 let at=65;
 for(const [name,first,duration,speed] of cuts){
  ff('-f','s16le','-ar',24000,'-ac',1,'-i','encounter/sound.pcm','-af','atrim=start='+first/20+':duration='+duration*speed+',asetpts=PTS-STARTPTS,atempo='+speed+',apad,atrim=duration='+duration+',afade=in:d=0.012,afade=out:st='+(duration-.03)+':d=0.03',name+'.wav');
  cue(at,name+'.wav',.72);at+=duration;
 }
 // Pitched low drum with a natural decay under the final ten seconds.
 ff('-f','lavfi','-i',"aevalsrc='0.69*sin(2*PI*(55*t+2.5*(1-exp(-43*t))))*exp(-10*t)':s=44100:d=0.65",'impact.wav');
 for(let i=0;i<16;i++) {
   const t=73.2+i*.625;
   cue(t,'impact.wav',i%4===0?.64:.38);
   if(i>=8)cue(t+.3125,'impact.wav',.20);
 }
 cue(76.29,'wrench_body_hit',.31);cue(77.4,'grenade_explosion',.20);
 cue(79.86,'electrobolt',.26);cue(83,'bathysphere_door_open',.17);cue(83.82,'ambience',.13);
 let args=[],fsounds=[];
 sounds.forEach(([time,key,volume],i)=>{
  args.push('-i',key.endsWith('.wav')?key:key+(key.includes('.')?'':'.qcp')+'.mp3');
  const overlap=key==='title_music.qcp'?'afade=in:d=1.2,afade=out:st=20.3:d=1.7,':'';
  fsounds.push(`[${i}:a]aresample=44100,volume=${volume},${overlap}adelay=${Math.round(time*1000)}[a${i}]`)
 });
 const ids=sounds.map((_,i)=>'[a'+i+']').join('');
 fsounds.push(ids+'amix=inputs='+sounds.length+':normalize=0,apad,atrim=end=90,afade=in:d=0.45,afade=out:st=88:d=2,volume=1.4,alimiter=limit=0.78:level=false:latency=true[m]');
 ff(...args,'-filter_complex',fsounds.join(';'),'-map','[m]','-c:a','aac','-b:a','160k','score.m4a');
 fs.writeFileSync('clips.txt',clips.map(n=>'file '+n).join('\n'));
 ff('-f','concat','-safe',0,'-i','clips.txt','-i','score.m4a','-map','0:v','-map','1:a','-c','copy','-bsf:v','h264_metadata=video_full_range_flag=0:colour_primaries=6:transfer_characteristics=6:matrix_coefficients=6','-metadata','title=BioShock 3D in Browser | Return to Rapture','-movflags','+faststart',out)
}
mix()
