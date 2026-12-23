const fs=require('fs'),dir=__dirname;process.chdir(dir)
let worker=fs.readFileSync(process.env.WORKER||'worker.js','utf8')
let extra=fs.readFileSync(process.argv[2]||'probe','utf8')
let init=`
let self={},clock=0,performance={now:()=>clock},setTimeout=()=>0,clearTimeout=()=>{},postMessage=({type,data})=>{if(type==='frame')globalThis.frame=data;if(globalThis.sfx&&['sound','voltage'].includes(type))globalThis.sfx.push([clock,type,data]);if(['error','levelReady','notice','sequence','voltage'].includes(type))console.log(type,data)};
let fileSet={};for(let k of fs.readdirSync('.'))if(/^(bio.*(dat|idx|mod)|.*rgba|arrival|title|areas.*|story.json|audio.json)$/.test(k))fileSet[k]=new Uint8Array(fs.readFileSync(k));
`
let go=`
self.onmessage({data:{type:'init',files:fileSet}});launchLevel(16);
function step(n=1){for(let k=0;k<n;k++){clock+=50;run();if(devMap!==16)throw Error('aborted')}}
function snap(name){fs.writeFileSync(name+'.raw',Buffer.from(globalThis.frame.buffer))}
let {W,B,H}=game;let rd=a=>W[a>>2],hex0=n=>(n>>>0).toString(16)
while(entering)step();let {player:p,cam:c}=playerView(),scene=rd(rd(0x225900)+216),at=(c+172)>>2
function drainBoss(key='use'){
 moveStick(0,-1);step(89);moveStick(0,0);step(3);
 if(!journey.remaining||journey.boss.active||!drainReady(playerView()))throw Error('Missing encounter');
 for(let i=0;i<6&&journey.remaining;i++){input('advance','use',true);input('advance','use',false)}
 input('drain',key,true);input('drain',key,false)
 for(let i=0;i<90&&!journey.boss.active;i++)step();
 if(!journey.released||!journey.boss.active||journey.boss.energy!==750)throw Error('Missing release')
}
function status(){console.log(mode,objectivePosition(playerView()).map(x=>x.toFixed(1)),H[(p+332)>>1],Array.from(W.slice(at+3,at+6)))}
`
new Function('fs',init+worker+go+extra)(fs)
