/* ARMv5 integer block translator for the Nokia 7705 module.
   r[16] is an NZ result, r[17] the carry, r[18] the signed overflow.
   Guest branches change the dispatcher index, never the host call stack. */
'use strict';
const BASE=0x10000, EXIT=0xf000;
const hex=n=>(n>>>0).toString(16);
function processor(mem,host,options={}) {
 const r=new Int32Array(20), B=new Uint8Array(mem), S=new Int8Array(mem),
 H=new Uint16Array(mem), T=new Int16Array(mem), W=new Int32Array(mem),
 D=new DataView(mem), blocks=[], trace=new Int32Array(128);
 if(options.fast!==false)installSpans(blocks,BASE);
 const cond=['!r[16]','r[16]','r[17]','!r[17]','r[16]<0','r[16]>=0','r[18]','!r[18]',
 'r[17]&&r[16]','!r[17]||!r[16]','(r[16]>>>31)==r[18]','(r[16]>>>31)!=r[18]',
 'r[16]&&(r[16]>>>31)==r[18]','!r[16]||(r[16]>>>31)!=r[18]','true','false'];
 let count=0, bi=0,pc=0;
 function wide(hi,lo,a,b,signed,acc) {
   let u=(a&65535)*(b&65535),v=(a>>>16)*(b&65535)+(b>>>16)*(a&65535)+(u>>>16),
   w=(a>>>16)*(b>>>16)+Math.floor(v/65536);
   if(signed) w-=(a<0?b:0)+(b<0?a:0);
   let x=(((v<<16)|(u&65535))>>>0)+(acc?(r[lo]>>>0):0);
   r[hi]=w+(x>=4294967296)+(acc?r[hi]:0);r[lo]=x;
 }
 function shift(x,typ,s,flags){
   s&=255;if(!s)return x;
   if(flags) r[17]=typ===0?(s>32?0:x>>>(32-s)&1):typ===1&&s>32?0:x>>>(typ===2&&s>=32?31:s-1)&1;
   return typ===0?s>=32?0:x<<s:typ===1?s>=32?0:x>>>s:typ===2?x>>Math.min(31,s):x>>>s|x<<(32-s);
 }
 // Hosts that disable dynamic JavaScript compilation use this integer
 // interpreter. Keep the guest code, Thumb support and scanlines identical.
 let jit=options.jit!==false;
 function accepts(cc){
   switch(cc){
    case 0:return !r[16];case 1:return r[16];case 2:return r[17];case 3:return !r[17];
    case 4:return r[16]<0;case 5:return r[16]>=0;case 6:return r[18];case 7:return !r[18];
    case 8:return r[17]&&r[16];case 9:return !r[17]||!r[16];
    case 10:return (r[16]>>>31)===r[18];case 11:return (r[16]>>>31)!==r[18];
    case 12:return r[16]&&(r[16]>>>31)===r[18];case 13:return !r[16]||(r[16]>>>31)!==r[18];
   }
   return true;
 }
 function operand(op,flags){
   const x=r[op&15],t=op>>5&3,n=op>>7&31;
   if(op&16)return shift(x,t,r[op>>8&15],flags);
   if(!n&&t===3){let v=(x>>>1)|(r[17]<<31);if(flags)r[17]=x&1;return v}
   return shift(x,t,n||(!t?0:32),flags);
 }
 function interpret(p){
   const ins=W[p>>>2],cc=ins>>>28;
   if(cc<14&&!accepts(cc))return p+4;
   const op=ins&0xfffffff,rn=op>>>16&15,rd=op>>>12&15,rs=op>>>8&15,rm=op&15;
   const L=op>>20&1,I=op>>25&1,P=op>>24&1,U=op>>23&1;
   r[15]=p+8;
   const a=r[rn],m=r[rm];
   if((op&0xffffff0)===0x12fff10||(op&0xffffff0)===0x12fff30){
     if(op&32)r[14]=p+4;
     return m;
   }
   if((op>>>25)===5){
     if(P||cc===15)r[14]=p+4;
     return p+8+((op<<8)>>6)+(cc===15?1+P*2:0);
   }
   if((op>>>25)===4){
     let mask=op&65535,n=0;
     for(let j=mask;j;j&=j-1)n+=4;
     let pos=(a+(U?P*4:(1-P)*4-n))>>>2;
     while(mask){
       const j=31-Math.clz32(mask&-mask);
       if(L)r[j]=W[pos];else W[pos]=r[j];
       mask&=mask-1;pos++;
     }
     if(op&0x200000)r[rn]=a+(U?n:-n);
     return L&&(op&32768)?r[15]:p+4;
   }
   if((op&0xfc000f0)===0x90){
     r[rn]=Math.imul(m,r[rs])+((op&0x200000)?r[rd]:0);if(L)r[16]=r[rn];return p+4;
   }
   if((op&0xf8000f0)===0x800090){
     wide(rn,rd,m,r[rs],op>>22&1,op>>21&1);if(L)r[16]=r[rn]||+!!r[rd];return p+4;
   }
   if((op&0xfff0ff0)===0x16f0f10){r[rd]=Math.clz32(m);return p+4}
   if((op&0xc000000)===0x4000000||(op&0xe000090)===0x90){
     const extra=!(op&0x4000000),byte=op&0x400000,t=op>>5&3;
     const delta=extra?(byte?(op>>4&240)+rm:m):(I?operand(op,false):op&4095);
     const addr=a+(U?delta:-delta)|0,x=P?addr:a,wb=!P||(op&0x200000);
     if(L){
       if(wb)r[rn]=addr;
       r[rd]=extra?(t===1?H[x>>>1]:t===2?S[x]:T[x>>>1]):byte?B[x]:W[x>>>2];
       return rd===15?r[15]:p+4;
     }
     if(extra){
       if(t===1)H[x>>>1]=r[rd];
       else if(t===2){r[rd]=W[x>>>2];r[rd+1]=W[(x+4)>>>2]}
       else{W[x>>>2]=r[rd];W[(x+4)>>>2]=r[rd+1]}
     }else if(byte)B[x]=r[rd];else W[x>>>2]=r[rd];
     if(wb)r[rn]=addr;
     return p+4;
   }
   if(op>>>26)throw Error('Unknown instruction at '+hex(p-BASE));
   const f=op>>21&15,math=(f>=2&&f<=7)||f===10||f===11;
   let b,out;
   if(I){b=op&255;b=b>>>(rs*2)|b<<(32-rs*2);if(L&&!math&&rs)r[17]=b>>>31}
   else b=operand(op,L&&!math);
   if(math){
     const rev=f===3||f===7,sub=f!==4&&f!==5&&f!==11,u=rev?b:a,v=rev?a:b;
     out=(u>>>0)+(sub?-(v>>>0):v>>>0)+(f>=5&&f<=7?r[17]-(sub?1:0):0);
     if(L){
       r[17]=+(out>=(sub?0:4294967296));r[16]=out;
       r[18]=((sub?u^v:~(u^v))&(u^out))>>>31;
     }
   }else{
     switch(f){
       case 0:case 8:out=a&b;break;case 1:case 9:out=a^b;break;
       case 12:out=a|b;break;case 13:out=b;break;case 14:out=a&~b;break;case 15:out=~b;
     }
     if(L)r[16]=out;
   }
   if(f>=8&&f<=11)return p+4;
   r[rd]=out;return rd===15?r[15]:p+4;
 }
 function decode(p){
   const ins=W[p>>2],op=ins&0x0fffffff,cc=ins>>>28,bit=n=>(op>>n)&1,
    rn=op>>>16&15,rd=op>>>12&15,rs=op>>>8&15,rm=op&15, reg=i=>i===15?''+(p+8):'r['+i+']',
    A=reg(rn),M=reg(rm),X=reg(rs),R=reg(rd),L=bit(20),I=bit(25),P=bit(24),U=bit(23);
   let code='',end=false,target=null;
   function write(i,x){
     if(i===15){end=true;code+='return ('+x+')|0;'}else code+=reg(i)+'='+x+';';
   }
   function sh(flags){
     let n=op>>7&31,t=op>>5&3;
     if(bit(4))return 'shift('+M+','+t+','+X+','+(+flags)+')';
     if(!n){
       if(t==0)return M;
       if(t==3){code+='q=('+M+'>>>1)|(r[17]<<31);'+(flags?'r[17]='+M+'&1;':'');return 'q'}
       n=32;
     }
     if(flags)code+='r[17]=('+M+'>>>'+(t===0?32-n:n-1)+')&1;';
     return ['('+M+'<<'+n+')',n===32?'0':'('+M+'>>>'+n+')','('+M+'>>'+Math.min(n,31)+')','(('+M+'>>>'+n+')|('+M+'<<'+(32-n)+'))'][t]
   }
   const invalid=()=>{code='throw Error("Unsupported instruction '+hex(ins)+' at '+hex(p-BASE)+'");';end=true};
   if((op&0xffffff0)===0x12fff10||(op&0xffffff0)===0x12fff30){
     if(bit(5))code+='q='+M+';r[14]='+(p+4)+';';
     write(15,bit(5)?'q':M);
   }else if((op>>>25)==5){
     target=p+8+((op<<8)>>6);
     if(P||cc===15)code+='r[14]='+(p+4)+';';
     if(cc===15)target+=1+(P<<1);
     write(15,target);
   }else if((op>>>25)==4){
     let regs=[];for(let i=0;i<16;i++)if(bit(i))regs.push(i);
     let n=regs.length*4;
     code+='a='+A+';';
     let ret='';
     regs.forEach((k,j)=>{
       const off=(U?(P?4:0):(P?0:4)-n)+j*4;
       const addr='W[(a+'+off+')>>>2]';
       if(!L)code+=addr+'='+reg(k)+';';
       else if(k===15)ret=addr;
       else write(k,addr);
     });
     if(bit(21))write(rn,'a'+(U?'+':'-')+n);
     if(ret)write(15,ret);
   }else if((op&0xfc000f0)===0x0000090){
     write(rn,'Math.imul('+M+','+X+')'+(bit(21)?'+'+R:''));
     if(L)code+='r[16]='+A+';';
   }else if((op&0xf8000f0)===0x0800090){
     code+='wide('+[rn,rd,M,X,bit(22),bit(21)].join(',')+');';
     if(L)code+='r[16]='+A+'||+!!'+R+';';
   }else if((op&0xfff0ff0)===0x16f0f10)write(rd,'Math.clz32('+M+')');
   else if((op&0xc000000)==0x4000000 || (op&0xe000090)==0x90){
     const extra=!bit(26),type=op>>5&3;
     const off=extra?(bit(22)?(op>>4&240)+rm:M):(I?sh(false):op&4095);
     let ptr=A+(U?'+(':'-(')+off+')',wb=!P||bit(21);
     code+='a=('+ (P?ptr:A)+')|0;';
     if(wb)code+='b='+ptr+';';
     const addr=extra?['', 'H[a>>>1]','S[a]','T[a>>>1]'][type]:bit(22)?'B[a]':'W[a>>>2]';
     if(extra&&!type) invalid();
     else if(extra&&!L&&type>=2){
       if(type==2){write(rd,'W[a>>>2]');write(rd+1,'W[(a+4)>>>2]')}
       else code+='W[a>>>2]='+R+';W[(a+4)>>>2]='+reg(rd+1)+';';
     }else if(L){
       if(wb)write(rn,'b');
       write(rd,addr);
     }else code+=addr+'='+R+';';
     if(wb&&!L)write(rn,'b');
   }else if((op>>>26)===0){
     const f=op>>21&15,math=(f>=2&&f<=7)||f===10||f===11,flags=L&&!math;
     let y;
     if(I){
       let n=rs*2,imm=op&255;
       y='('+((imm>>>n)|(imm<<(32-n)))+')';
       if(flags&&n)code+='r[17]='+(((imm>>>n)|(imm<<(32-n)))>>>31)+';';
     }else y=sh(flags);
     if(math){
       const rev=f===3||f===7,sub=f!==4&&f!==5&&f!==11,carry=f>=5&&f<=7;
       const x1=rev?y:A,x2=rev?A:y;
       const term=carry?(sub?'+r[17]-1':'+r[17]'):'';
       if(L){
         code+='a='+x1+'|0;b='+x2+'|0;v=(a>>>0)'+(sub?'-':'+')+'(b>>>0)'+term+';r[17]=+(v>='+(sub?'0':'4294967296')+');r[16]=v;r[18]=('+(sub?'':'~')+'(a^b)&(a^v))>>>31;';
         if(f!==10&&f!==11)write(rd,'v');
       }else write(rd,x1+(sub?'-':'+')+x2+term);
     }else{
       const expr=[A+'&'+y,A+'^'+y,,,,,,,A+'&'+y,A+'^'+y,,,A+'|'+y,y,A+'&~'+y,'~'+y][f];
       if(L)code+='r[16]='+expr+';';
       if(f!==8&&f!==9)write(rd,L?'r[16]':expr);
     }
   }else invalid();
   return {code,cc:cc===15?14:cc,end,target}
 }
 function compile(start) {
   let p=start,src='',done=false,loop=false;
   for(let i=0;i<72;i++){
     if(i>0&&options.fast!==false&&[0x96d54,0x96f78,0x97654].includes(p-BASE))break;
     let {code,cc,end,target}=decode(p);
     if(target===start){
       code=code.replace(/return .+;/,'if(--lim>0)continue;return '+start+';');loop=true;
     }
     if(cc!==14)code='if('+cond[cc]+'){'+code+'}';
     src+=code+'\n'; p+=4;
     if(end&&cc===14){done=true;break}
     if(end&&cc!==14&&target!==null&&target<p)break;
   }
   if(!done)src+='return '+p+';';
   if(loop)src='let lim=16384;for(;;){'+src+'}';
   src='let a,b,v,q;'+src;
   if(options.block)options.block(start,src);
   try{return Function('r','W','H','B','T','S','wide','shift','"use strict";'+src)}
   catch(e){
     if(!(e instanceof EvalError||e instanceof TypeError))throw e;
     jit=false;
     try{
       if(options.fast!==false&&typeof importScripts==='function'&&self.location?.protocol!=='blob:'){
         importScripts('blocks.js');
         installCache(blocks);
       }
     }catch{ /* Interpreter still works without the optional static cache. */ }
     return null;
   }
 }
 // Thumb-1 runtime support (primarily the compiler's C++ array helpers).
 function thumb(pc){
   const p=pc-1,x=H[p>>1],i=x&7,j=x>>3&7,k=x>>6&7,m=x&255,f=x>>8&7;
   const a=r[i],b=r[j],c=r[k];
   function sum(u,v,sub=false,extra=0){
     let t=(u>>>0)+(sub?-(v>>>0):v>>>0)+extra;
     r[17]=+(t>=(sub?0:4294967296));r[16]=t;r[18]=((sub?u^v:~(u^v))&(u^t))>>>31;
     return t|0;
   }
   if(x<0x1800){
     let type=x>>11,n=x>>6&31;r[i]=r[16]=shift(b,type,n||(!type?0:32),true);
   }else if(x<0x2000)r[i]=sum(b,x&1024?k:c,x&512);
   else if(x<0x4000){
     if(x<0x2800)r[f]=r[16]=m;else if(x<0x3000)sum(r[f],m,true);else r[f]=sum(r[f],m,x&2048);
   }else if(x<0x4400){
     let y;const op=x>>6&15;
     switch(op){
       case 0:y=a&b;break;case 1:y=a^b;break;
       case 2:case 3:case 4:y=shift(a,op-2,b,true);break;
       case 5:y=sum(a,b,false,r[17]);break;case 6:y=sum(a,b,true,r[17]-1);break;
       case 7:y=shift(a,3,b,true);break;case 8:r[16]=a&b;break;
       case 9:y=sum(0,b,true);break;case 10:sum(a,b,true);break;case 11:sum(a,b);break;
       case 12:y=a|b;break;case 13:y=Math.imul(a,b);break;case 14:y=a&~b;break;case 15:y=~b;
     }
     if(y!==undefined)r[i]=r[16]=y;
   }else if(x<0x4800){
     const dest=i+(x>>4&8),src=x>>3&15,v=src===15?p+4:r[src],u=dest===15?p+4:r[dest];
     if(f===7){if(x&128)r[14]=pc+2;return v}
     if(f===5)sum(u,v,true);
     else {let t=f===6?v:u+v;if(dest===15)return t|1;r[dest]=t}
   }else if(x<0x5000)r[f]=W[(p+4>>>2)+m];
   else if(x<0x6000){
     const q=b+c;
     switch(x>>9&7){
       case 0:W[q>>>2]=a;break;case 1:H[q>>>1]=a;break;case 2:B[q]=a;break;
       case 3:r[i]=S[q];break;case 4:r[i]=W[q>>>2];break;case 5:r[i]=H[q>>>1];break;
       case 6:r[i]=B[q];break;case 7:r[i]=T[q>>>1];
     }
   }else if(x<0xa000){
     const size=x<0x7000||x>=0x9000?2:x<0x8000?0:1,arr=[B,H,W][size],addr=x>=0x9000?(r[13]>>>2)+m:(b>>>size)+(x>>6&31),d=x>=0x9000?f:i;
     if(x&2048)r[d]=arr[addr];else arr[addr]=r[d];
   }else if(x<0xb000) r[f]=((x&2048)?r[13]:((p+4)&~3))+4*m;
   else if(x<0xb100)r[13]+=(m&127)*(m&128?-4:4);
   else if((x&0xf600)===0xb400){
     if(x&2048){
       for(let l=0;l<8;l++)if(x>>l&1){r[l]=W[r[13]>>2];r[13]+=4}
       if(x&256){let y=W[r[13]>>2];r[13]+=4;return y|1}
     }else{
       if(x&256)W[(r[13]-=4)>>2]=r[14];
       for(let l=7;l>=0;l--)if(x>>l&1)W[(r[13]-=4)>>2]=r[l];
     }
   }else if(x>=0xc000&&x<0xd000){
     let v=r[f];for(let l=0;l<8;l++)if(x>>l&1){if(x&2048)r[l]=W[v>>2];else W[v>>2]=r[l];v+=4}
     if(!(x&2048&&x>>f&1))r[f]=v;
   }else if(x>=0xd000&&x<0xde00){
     let z=r[16]===0,n=r[16]<0,h=!!r[17],v=!!r[18];
     if([z,!z,h,!h,n,!n,v,!v,h&&!z,!h||z,n===v,n!==v,!z&&n===v,z||n!==v][x>>8&15])return pc+4+((m<<24)>>23);
   }else if(x>=0xe000&&x<0xe800)return pc+4+((x<<21)>>20);
   else if(x>=0xf000&&x<0xf800)r[14]=p+4+((x<<21)>>9);
   else if(x>=0xf800||(x&0xf800)===0xe800){
     let y=r[14]+((x&2047)*2);r[14]=pc+2;return x&4096?y|1:y&~3;
   }else throw Error('Unknown Thumb opcode '+hex(x));
   return pc+2;
 }
 function call(addr,...args){
   pc=addr;r[13]=mem.byteLength-1024;r[14]=EXIT;
   for(let i=0;i<4;i++)r[i]=args[i]||0;
   let pendingDraw=null;
   let left=jit?10000000:100000000;
   try{
     while(pc!==EXIT){
       if(--left<=0)throw Error('Guest cycle limit');
       if(options.profile)options.profile[pc>>>2]++;
       if(options.trace)trace[bi++&127]=pc;
       // Nokia 7705 clamps each indexed draw to 1,950 indices. Split
       // larger model draws on triangle boundaries, retaining the same
       // transformed vertices, material and depth buffer for the remainder.
       if(pc===BASE+0x1f1c0&&r[8]===6&&r[6]===0x1403){
         const limit=W[(r[4]+100)>>2],count=r[5];
         const resume=W[(r[13]+20)>>2]; // saved LR after push {r4-r8,lr}
         if(count>limit&&limit>=3&&W[(r[4]+44)>>2]&&
            (resume===BASE+0x92438||resume===BASE+0x92494)){
           const batch=limit-limit%3;
           pendingDraw={resume,count:count-batch,indices:r[7]+batch*2};
           r[5]=batch;
         }
       }else if(pendingDraw&&pc===pendingDraw.resume){
         r[0]=6;r[1]=pendingDraw.count;r[2]=0x1403;r[3]=pendingDraw.indices;
         r[14]=pc;pendingDraw=null;pc=BASE+0x1f198;continue;
       }
       // Manual aim replaces the handset's slope-based auto-centering.
       if(pc===BASE+0xa4eb4&&options.manualLook?.(r[0])){pc=r[14];continue}
       // Dispatch the movement adapter at the game's two translation helpers.
       if((pc===BASE+0x59e04||pc===BASE+0xf51a0)&&options.movement)options.movement(pc-BASE,r);
       // Nokia 7705 floor query, just before its stack unwinds. The saved
       // fourth argument is the actor. A real hit ended by copying the
       // surface normal (+20). Both miss paths copied a position (+8),
       // even the out-of-map path that sets the game's success flag.
       if(pc===BASE+0x2a8b4&&options.floorProbe){
         const result=W[(r[4]+24)>>2],sp=r[13]>>2;
         if(fontaineFloor(W[sp+48],W[sp+57]-BASE,result))r[0]=result+20;
         options.floorProbe(W[sp+48],W[sp+57]-BASE,result,r[0]===result+20);
       }
       // On map 11, lift the handset enemy gauge above the taller head.
       // Both the bezel and fill share an atlas and a vertical centre.
       if(pc===BASE+0x20d10&&journey?.arena&&W[(r[13]>>2)+6]===55&&
          ((r[6]===50&&W[(r[4]>>2)+3]===193)||(r[6]===52&&W[(r[4]>>2)+3]===204))){
         r[6]-=40;W[(r[13]>>2)+6]-=40;
       }
       // Both native melee and scripted projectiles enter the same
       // player handler. Sender, recipient and event id must all match.
       if(pc===BASE+0x339ac&&journey?.boss?.active&&!journey.boss.done&&
          W[r[1]>>2]===journey.boss.actor&&W[(r[1]+4)>>2]===r[0]&&B[r[1]+8]===17){
         const damage=W[(r[1]+16)>>2];
         if(damage&&r[1]!==journey.boss.message)B[damage]=Math.round(3*B[damage]);
       }
       if(journey?.arena){
        const boss=journey.boss,bot=boss?.escort;
        if(bot&&pc===BASE+0x3722c&&r[0]===boss.actor&&W[r[1]>>2]===bot.actor&&B[r[1]+8]===17){
         r[0]=0;pc=r[14];continue;
        }
        if(bot&&pc===BASE+0x20d10&&W[(bot.player+1008)>>2]===bot.actor&&r[6]===12&&W[(r[4]>>2)+3]===204&&W[(r[13]>>2)+6]===15){
         const sp=r[13]>>2;
         const width=Math.max(1,Math.min(39,Math.round(39*W[(bot.actor+336)>>2]/450)));
         r[5]=Math.round(65536*39/width);W[sp+1]=W[sp+5]=W[sp+9]=115+width;W[sp+3]=W[sp+7]=width;
        }
        if(pc===BASE+0x1f198&&r[1]===546&&W[(r[4]+296)>>2]===186){
         if(!journey.released){thrustMesh(r[4],true);r[3]+=240;r[1]=426}else r[1]=120;
        }
        if(pc===BASE+0x1f198&&r[1]===1680&&!journey.released)thrustMesh(r[4],false);
        if(boss&&pc===BASE+0x1f198&&r[1]===96&&W[(W[(boss.actor+816)>>2]+144)>>2]===r[4]){
         if(!journey.released)restraints(boss,r[4]);else r[1]=0;
        }
        if(boss&&!journey.released){
         if(pc===BASE+0x3722c&&r[0]===boss.actor&&B[r[1]+8]===17){r[0]=0;pc=r[14];continue}
         if(pc===BASE+0xd584c&&r[0]===boss.actor){r[0]+=0x410;r[1]=0;r[2]=1;pc=BASE+0xd3a48;continue}
         if(pc===BASE+0x1f198&&r[1]===1797)boundPose(boss,r[3]);
        }
       }
       // Once the palm has a visible world pose, hold the actor during windup.
       // Keep the applet model pass active and release AI on launch.
       if(pc===BASE+0xd584c&&journey?.boss?.charge&&r[0]===journey.boss.actor&&journey.boss.charge.palm&&!journey.boss.charge.from){
         r[0]+=0x410;r[1]=0;r[2]=1;pc=BASE+0xd3a48;continue;
       }
       if(pc===BASE+0x1f198&&r[1]===1797&&journey?.boss?.active&&!journey.boss.done)poseArms(journey.boss,r[3]);
       let f=blocks[pc>>>2];
       if(!f || pc&3){
         if(pc<BASE){
           if(pc<=0||pc&3)throw Error('Invalid call '+hex(pc));
           r[0]=host(pc,r)|0;pc=r[14];continue;
         }
         if(pc>=BASE+0x131000)throw Error('Invalid target '+hex(pc));
         if(pc&1){pc=thumb(pc);continue}if(pc&2)throw Error('unaligned');
         if(!jit){pc=interpret(pc);continue}
         f=compile(pc);if(!f){left=100000000;continue}
         blocks[pc>>>2]=f;count++;
       }
       pc=f(r,W,H,B,T,S,wide,shift);
     }
   }catch(e){
     console.error('PC',hex(pc-BASE),'r',Array.from(r,hex).join(' '),'last',Array.from({length:36},(_,i)=>hex(trace[(bi-36+i)&127]-BASE)).join(' '));throw e;
   }
   return r[0];
 }
 return {r,call,decode,get count(){return count}};
}
