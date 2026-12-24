'use strict';
const WIDTH=320,HEIGHT=240,APPID=0x1097028;
function machine(rom,files,io={}){
 const mem=new ArrayBuffer(48<<20),W=new Int32Array(mem),B=new Uint8Array(mem),H=new Uint16Array(mem);
 const log=io.log||(()=>{}),warn=io.warn||(()=>{}),cpu=processor(mem,host,io),call=cpu.call;
 const spaces=[[0x200000,mem.byteLength-0x300000]],allocated=new Map(),objects=new Map(),callbacks=[],vt={};
 let now=10000, timers=[],frames=0,applet=0,handle=0,used=0,next=0x1000,display=0,device=0,front=0;
 // Normal reads in a frame see the scheduler time. A guest can also poll
 // for time *inside* one callback. Medical Pavilion uses (uptime + rand%10)
 // modulo 34 to shuffle its hacking board, rejecting duplicate picks.
 // Give a busy loop a millisecond of guest time every 32 clock reads.
 let clockReads=0;
 function milliseconds(){
   if(++clockReads===32){clockReads=0;now++}
   return now|0;
 }
 function alloc(size){
   size&=0x7fffffff;
   const n=Math.max(8,Math.ceil(size/8)*8);
   for(let i=0;i<spaces.length;i++){
     let [a,len]=spaces[i];if(len<n)continue;
     if(len===n)spaces.splice(i,1);else spaces[i]=[a+n,len-n];
     allocated.set(a,n);used+=n;B.fill(0,a,a+n);return a;
   }
   throw Error('Allocation '+size+' at '+hex(cpu.r[14]-BASE));
 }
 function free(p){
   let n=allocated.get(p);if(!n){if(p)warn('bad free',hex(p));return}
   used-=n;allocated.delete(p);
   let i=0;while(i<spaces.length&&spaces[i][0]<p)i++;
   if(i<spaces.length&&p+n===spaces[i][0])n+=spaces.splice(i,1)[0][1];
   if(i&&spaces[i-1][0]+spaces[i-1][1]===p)spaces[i-1][1]+=n;else spaces.splice(i,0,[p,n]);
 }
 function realloc(p,size){
   if(!size){free(p);return 0}
   const a=alloc(size);if(p){B.copyWithin(a,p,p+Math.min(allocated.get(p)||0,allocated.get(a)));free(p)}return a;
 }
 const get=p=>W[p>>>2],put=(p,x)=>{W[p>>>2]=x},st=i=>get(cpu.r[13]+4*i);
 function str(p,wide=false,max=8192){
   let s='',m=wide?H:B,k=wide?p>>>1:p;
   for(let i=0;i<max&&m[k+i];i++)s+=String.fromCharCode(m[k+i]);return s;
 }
 function write(p,s,wide=false,n=1e6){
   const m=wide?H:B,k=wide?p>>>1:p;
   let i=0;for(;i<s.length&&i<n-1;i++)m[k+i]=s.charCodeAt(i);
   if(n>0)m[k+i]=0;return i;
 }
 function format(fmt,start,ptr){
   let i=start;
   const arg=()=>ptr?get(ptr+4*i++):i<4?cpu.r[i++]:st(i++-4);
   return fmt.replace(/%([-+ 0#]*)(\d*)(?:\.(\d+))?[hl]*([dixXucsp%])/g,(_,flags,w,prec,type)=>{
     if(type==='%')return '%';
     let x=arg(),v=type==='s'?str(x):type==='c'?String.fromCharCode(x):type==='u'?String(x>>>0):'xXp'.includes(type)?(x>>>0).toString(16):String(x);
     if(type==='X')v=v.toUpperCase();
     if(prec&&type==='s')v=v.slice(0,+prec);
     return flags.includes('-')?v.padEnd(Math.min(w,1024)):v.padStart(Math.min(w,1024),flags.includes('0')?'0':' ');
   })
 }
 B.set(rom,BASE);
 for(const [name,methods] of Object.entries(slots)){
   vt[name]=next;
   for(const method of methods){
     put(next,0x8000+callbacks.length*4);next+=4;callbacks.push([name,method]);
   }
 }
 put(BASE-4,vt.HELPERS);
 function object(type,state={},len=40){
   const p=alloc(len);put(p,vt[type]);objects.set(p,{type,refs:1,...state});return p;
 }
 function bitmap(w,h){
   const pix=alloc(w*h*2),p=object('BITMAP',{pix,w,h});
   put(p+8,pix);put(p+16,-1);put(p+20,w|h<<16);put(p+24,w*2);put(p+28,0x1010);return p;
 }
 const shell=object('SHELL');
 display=object('DISPLAY');device=bitmap(WIDTH,HEIGHT);front=device;
 const screen=()=>{SCENE.base=get(device+8)>>>1;return H.subarray(SCENE.base,SCENE.base+WIDTH*HEIGHT)};
 function query(id,out){
   let ty=({0x1002000:'SOUNDPLAYER',0x1004004:'IMAGE',0x100100c:'MEMASTREAM',0x1001001:'DISPLAY',0x1001002:'HEAP',0x1001003:'FILEMGR',0x102d575:'FILEMGR',0x100550d:'MEDIAUTIL',0x1001056:'SOUND',0x1005501:'MEDIA',0x100550a:'MEDIA'})[id];
   if(id===0x1005000){put(out,0);return 1} // No remote data service
   if(!ty){warn('unknown class',hex(id));put(out,0);return 1}
   let p=ty==='DISPLAY'?display:object(ty);put(out,p);return 0;
 }
 function info(name,out){
   if(!files[name])return 1;
   put(out,0);put(out+4,0);put(out+8,files[name].length);write(out+12,name,false,64);return 0;
 }
 const audio=JSON.parse(new TextDecoder().decode(files['audio.json']));
 function assignSound(obj,ptr){
   const data=get(ptr+4),size=get(ptr+8);
   if(size<1||size>1000000||data<0||data+size>B.length)return;
   function clipKey(length){
     let hash=0;
     for(let i=0;i<length;i++)hash=Math.imul(hash,31)+B[data+i]|0;
     return length+'-'+hex(hash);
   }
   obj.clip=clipKey(size);
   // In Part 2 the camera alert sometimes reuses the shared buffer
   // before SetInfo consumes a queued combat sound. Recover only when
   // the overlapping bytes match the original alert exactly and the
   // queued length identifies just one sound. Some cues are shorter
   // than the alert and have only its first few packets in memory.
   const alert=files['alert.qcp'];
   if(!audio[obj.clip]&&io.partTwo?.()&&alert&&size>194&&
      alert.subarray(0,size).every((byte,i)=>B[data+i]===byte)){
     const candidates=Object.keys(audio).filter(k=>k.startsWith(size+'-'));
     if(candidates.length===1)obj.clip=candidates[0];
   }
   if(!audio[obj.clip])warn('missing clip',obj.clip,B[ptr],str(data,false,8));
 }
 function host(pc,r){
   const entry=callbacks[(pc-0x8000)>>>2];if(!entry)throw Error('Unknown trap '+hex(pc));
   const [type,name]=entry,a=r[0],b=r[1],c=r[2],d=r[3],obj=objects.get(a);
   if(io.traceCalls)log(hex(r[14]-BASE),type,name,hex(a),hex(b),hex(c),hex(d),hex(st(0)),hex(st(1)));
   if(name==='AddRef')return ++obj.refs;
   if(name==='Release'){
     if(!obj||a===device||a===display||a===shell)return 1;
     if(--obj.refs>0)return obj.refs;
     if(obj.stops&&io.sound)io.sound(a,null);
     if(obj.dirty&&io.save)io.save(obj.file,files[obj.file]);
     if(obj.pix)free(obj.pix);
     objects.delete(a);free(a);return 0;
   }
   if(type==='HELPERS'){
     switch(name){
       case 'f_op':case 'f_calc':case 'f_cmp':{
         let f=new Float64Array(r.buffer),x=f[0],y=f[1],op=st(0);
         if(name==='f_cmp')return +[x<y,x<=y,x===y,x>y,x>=y][op-4];
         if(name==='f_calc')f[0]=Math[({10:'floor',11:'ceil',12:'sqrt',16:'sin',17:'cos',18:'abs',19:'tan'})[c]](x);
         else f[0]=op===9?Math.pow(x,y):op===0?x+y:op===1?x-y:op===2?x*y:x/y;
         return r[0];
       }
       case 'malloc':return alloc(a);
       case 'free':case 'sysfree':free(a);return 0;
       case 'realloc':return realloc(a,b);
       case 'memset':B.fill(b,a,a+c);return a;
       case 'memmove':B.copyWithin(a,b,b+c);return a;
       case 'memcmp':for(let i=0;i<c;i++)if(B[a+i]!==B[b+i])return B[a+i]-B[b+i];return 0;
       case 'strlen':return str(a,false,1<<20).length;
       case 'wstrlen':return str(a,true).length;
       case 'strncpy':case 'strcpy':case 'strlcpy':case 'strcat':{
         let s=str(b);if(name==='strcat')s=str(a)+s;
         if(name==='strncpy'){B.fill(0,a,a+c);B.copyWithin(a,b,b+Math.min(c,s.length))}
         else write(a,s,false,name==='strlcpy'?c:1e6);
         return name==='strlcpy'?s.length:a;
       }
       case 'wstrcpy':write(a,str(b,true),true);return a;
       case 'strcmp':case 'strncmp':case 'stricmp':case 'strnicmp':{
         let x=str(a),y=str(b);if(name.includes('i')){x=x.toLowerCase();y=y.toLowerCase()}
         if(name.includes('n')){x=x.slice(0,c);y=y.slice(0,c)}
         return x<y?-1:x>y?1:0;
       }
       case 'strchr':case 'strrchr':case 'strstr':{
         const x=str(a)+'\0',i=name==='strstr'?x.indexOf(str(b)):name==='strchr'?x.indexOf(String.fromCharCode(b)):x.lastIndexOf(String.fromCharCode(b));return i<0?0:a+i;
       }
       case 'sprintf':return write(a,format(str(b),2));
       case 'snprintf':return write(a,format(str(c),3),false,b);
       case 'vsprintf':return write(a,format(str(b),0,c));
       case 'vsnprintf':return write(a,format(str(c),0,d),false,b);
       case 'dbgprintf':if(io.debug)log('dbg',format(str(a),1));return 0;
       case 'strtowstr':return write(b,str(a),true,c>>1);
       case 'wstrtostr':return write(b,str(a,true),false,c);
       case 'atoi':return parseInt(str(a),10)||0;
       case 'GetAppInstance':return applet;
       case 'aee_GetTimeMS':case 'aee_GetUpTimeMS':return milliseconds();
       case 'aee_GetSeconds':return 1200000000+Math.floor(now/1000);
       case 'aee_GetJulianDate':{
         let dt=new Date(Date.UTC(1980,0,6)+(a||1200000000+Math.floor(now/1000))*1000);
         H.set([dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate(),dt.getUTCHours(),dt.getUTCMinutes(),dt.getUTCSeconds(),dt.getUTCDay()],b>>1);return 0;
       }
       case 'aee_GetRand':for(let i=0;i<b;i++)B[a+i]=Math.random()*256;return 0;
       case 'GetFSFree':case 'GetRAMFree':return (40<<20)-used;
       case 'GetAEEVersion':return 0x04000200;
     }
   }else if(type==='SHELL'){
     switch(name){
       case 'CreateInstance':return query(b,c);
       case 'SetTimer':timers.push({at:now+Math.max(b,1),fn:c,arg:d});return 0;
       case 'CancelTimer':timers=timers.filter(t=>t.fn!==b||t.arg!==c);return 0;
       case 'GetDeviceInfoEx':return 1;
       case 'GetDeviceInfo':
         B.fill(0,b,b+44);H.set([WIDTH,HEIGHT,0,0,8,1,0,16],b>>>1);
         put(b+24,40<<20);put(b+28,200);put(b+40,0x20206e65);return 0;
       case 'GetPrefs':return 1;
       case 'CloseApplet':if(io.exit)io.exit();return 0;
     }
   }else if(type==='HEAP'){
     switch(name){
       case 'Malloc':return alloc(b);
       case 'Realloc':return realloc(b,c);
       case 'Free':free(b);return 0;
       case 'CheckAvail':return 1;
       case 'GetMemStats':return used;
     }
   }else if(type==='FILEMGR'){
     const file=str(b).replace(/^.*[\\/]/,'').toLowerCase();
     switch(name){
       case 'Test':return files[file]?0:1;
       case 'GetInfo':return info(file,c);
       case 'OpenFile':{
         log('open',file,c,files[file]?.length);
         if(!files[file]&&!(c&4))return 0;
         if(!files[file])files[file]=new Uint8Array(0);
         return object('FILE',{file,pos:c&8?files[file].length:0});
       }
       case 'GetFreeSpace':if(b)put(b,64<<20);return 48<<20;
       case 'Remove':if(!files[file])return 1;delete files[file];if(io.save)io.save(file,null);return 0;
       case 'GetLastError':return 0;
     }
   }else if(type==='FILE'){
     const {file,pos}=obj,buf=files[file];
     switch(name){
       case 'Read':{
         let n=Math.max(0,Math.min(c,buf.length-pos));B.set(buf.subarray(pos,pos+n),b);obj.pos+=n;return n}
       case 'Write':{
         if(pos+c>buf.length){files[file]=new Uint8Array(pos+c);files[file].set(buf)}
         files[file].set(B.subarray(b,b+c),pos);obj.pos+=c;obj.dirty=true;return c;
       }
       case 'Seek':obj.pos=(b===2?pos:b===1?buf.length:0)+c;return b===2&&!c?obj.pos:0;
       case 'GetInfo':return info(file,b);
       case 'SetCacheSize':return 0;
     }
   }else if(type==='SOUNDPLAYER'||type==='MEDIA'){
     switch(name){
       case 'RegisterNotify':obj.notify=b;obj.arg=c;return 0;
       case 'SetInfo':assignSound(obj,b);return 0;
       case 'SetVolume':obj.volume=b;return 0;
       case 'GetVolume':return 0;
       case 'GetInfo':return obj.stops?32:31;
       case 'Play':{
         const clip=audio[obj.clip];
         if(clip){
           obj.stops=now+clip[2];if(io.sound)io.sound(a,obj.clip,obj.volume??40);
           if(io.debug)log('play',clip[3],obj.volume);
         }else obj.stops=now+100;
         return 0;
       }
       case 'Stop':case 'Pause':
         if(obj.stops&&io.sound)io.sound(a,null);
         obj.stops=0;return 0;
       case 'SetMediaParm':if(b===1&&c>0x10000)assignSound(obj,c);return 0;
       case 'GetState':return obj.stops?2:1;
     }
   }else if(type==='MEDIAUTIL'&&name.startsWith('CreateMedia')){
     const player=object('MEDIA');put(c,player);assignSound(objects.get(player),b);return 0;
   }else if(type==='MEMASTREAM'){
     if(name==='Set'||name==='SetEx'){obj.data=b;obj.len=c;return 0}
   }else if(type==='IMAGE'){
     switch(name){
       case 'SetStream':{
         const src=objects.get(b),v=new DataView(mem,src.data);
         obj.w=obj.dw=v.getUint32(16);obj.h=obj.dh=v.getUint32(20);obj.x=obj.y=0;
         obj.data=files[src.len+'.rgba'];obj.dst=front;return 0;
       }
       case 'GetInfo':H.set([obj.w,obj.h,1,0,obj.w],b>>1);return 1;
       case 'SetParm':
         if(b===0){obj.dw=c;obj.dh=d}
         if(b===1){obj.x=c;obj.y=d}
         if(b===3&&c===7)obj.dst=d;
         return 0;
       case 'Draw':case 'DrawFrame':{
         let dst=objects.get(obj.dst)||objects.get(front),pix=get((objects.has(obj.dst)?obj.dst:front)+8)>>>1;
         let dx=name==='Draw'?b:c,dy=name==='Draw'?c:d;
         let x0=Math.max(-dx,0,-obj.x),x1=Math.min(obj.dw,dst.w-dx,obj.w-obj.x);
         for(let y=Math.max(-dy,0,-obj.y);y<Math.min(obj.dh,dst.h-dy,obj.h-obj.y);y++){
           let q=(obj.w*(obj.y+y)+obj.x+x0)*4,j=pix+(dy+y)*dst.w+dx+x0;
           for(let x=x0;x<x1;x++,q+=4,j++){
             const px=obj.data;if(px[q+3]>=128)H[j]=(px[q]&248)<<8|(px[q+1]&252)<<3|px[q+2]>>3;
           }
         }return 0;
       }
     }
   }else if(type==='DISPLAY'){
     switch(name){
       case 'GetDeviceBitmap':put(b,device);return 0;case 'GetDestination':return front;
       case 'SetDestination':front=b||device;return 0;
       case 'Update':frames++;if(io.frame)io.frame(screen(),frames);return 0;
       case 'Backlight':case 'SetAnnunciators':case 'SetClipRect':return 0;
     }
   }else if(type==='BITMAP'){
     switch(name){
       case 'FillRect':{const idx=b>>1,x=H[idx],y=H[idx+1],w=H[idx+2],h=H[idx+3];for(let j=y;j<Math.min(y+h,obj.h);j++){let z=(obj.pix>>1)+obj.w*j;H.fill(c,z+x,z+Math.min(x+w,obj.w))}return 0}
       case 'QueryInterface':put(c,a);obj.refs++;return 0;
       case 'GetInfo':put(b,obj.w);put(b+4,obj.h);put(b+8,16);return 0;
     }
   }
   warn('missing',type,name,hex(a),hex(b),hex(c),hex(d),'at',hex(r[14]-BASE));return 0;
 }
 function event(id,key=0,param=0){return call(handle,applet,id,key,param)}
 function boot(){
   const out=alloc(64);
   const err=call(BASE,shell,0,out),mod=get(out);
   if(err||!mod)throw Error('Module load '+err);
   const ret=call(get(get(mod)+8),mod,shell,APPID,out);
   applet=get(out);if(ret||!applet)throw Error('Applet load '+ret);
   handle=get(get(applet)+8);
   put(out,0);put(out+4,APPID);put(out+8,display);put(out+16,WIDTH|HEIGHT<<16);
   log('start',hex(applet),hex(handle-BASE),event(0,0,out));
 }
 function tick(dt){
   now+=dt;clockReads=0;
   for(const [ptr,obj] of objects){
     if(obj.stops&&obj.stops<=now){
       obj.stops=0;
       if(obj.notify&&obj.type==='SOUNDPLAYER')call(obj.notify,obj.arg,1,14,0);
     }
   }
   let ready=timers.filter(t=>t.at<=now);timers=timers.filter(t=>t.at>now);
   for(const {fn,arg} of ready)call(fn,arg);
 }
 function key(k,down){if(down){event(0x101,k);event(0x100,k)}else event(0x102,k)}
 // Snapshots are made between guest callbacks, when the stack is empty.
 // Only the used address range and mutable BREW files are serialized.
 function snapshot(){
   const high=Math.max(...allocated.keys()),end=high+allocated.get(high);
   const json=JSON.stringify({version:1,now,clockReads,timers,frames,applet,handle,used,display,device,front,
     spaces,allocated:[...allocated],objects:[...objects].map(([id,obj])=>[id,obj.type==='IMAGE'?{...obj,data:obj.data===files['6487.rgba']?'6487.rgba':'5142.rgba'}:obj]),
     saved:files['savedata.dat']?.length||0});
   const bytes=new TextEncoder().encode(json),out=new Uint8Array(8+bytes.length+end+(files['savedata.dat']?.length||0));
   const header=new DataView(out.buffer);header.setUint32(0,bytes.length,true);header.setUint32(4,end,true);
   out.set(bytes,8);out.set(B.subarray(0,end),8+bytes.length);
   if(files['savedata.dat'])out.set(files['savedata.dat'],8+bytes.length+end);
   return out;
 }
 function restore(bytes){
   const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),size=header.getUint32(0,true),end=header.getUint32(4,true);
   const snap=JSON.parse(new TextDecoder().decode(bytes.subarray(8,8+size)));
   if(snap.version!==1||size+end+8+snap.saved!==bytes.length)throw Error('Incompatible state');
   ({now,clockReads=0,timers,frames,applet,handle,used,display,device,front}=snap);
   spaces.splice(0,spaces.length,...snap.spaces);
   allocated.clear();for(const [a,n] of snap.allocated)allocated.set(a,n);
   objects.clear();for(const [id,obj] of snap.objects){
     if(obj.type==='IMAGE')obj.data=files[obj.data];objects.set(id,obj);
   }
   B.fill(0);B.set(bytes.subarray(8+size,8+size+end));
   if(snap.saved)files['savedata.dat']=bytes.slice(-snap.saved);
 }
 return {boot,tick,key,event,snapshot,restore,cpu,B,H,W,objects,screen,str,get frames(){return frames},get used(){return used},get now(){return now},get timers(){return timers}};
}
