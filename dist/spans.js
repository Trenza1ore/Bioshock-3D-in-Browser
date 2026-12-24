/* The three most common scan converters in 1.5.2.1. Each entry follows
   its ARM prologue, just as the first scanline begins. Return via the
   matching epilogue with the saved guest registers intact. These routines
   are optional. Set fast=false to use individual ARM instructions. */
// Track the last 3D color at each pixel. Store RGB565 + 1 so black
// remains distinct from pixels untouched by the scan converters.
const SCENE={base:0,c:new Uint32Array(320*240)};
function installSpans(blocks,base){
 function done(r,W,s,bytes){
   let i=s+(bytes>>2);
   for(let j=4;j<=11;j++)r[j]=W[i++];
   r[14]=W[i++];r[13]=i<<2;
   r[16]=0;r[17]=1;r[18]=0;
   return r[14];
 }
 function affine(r,W,H,B,blend){
   const s=r[13]>>>2,alpha=W[s],tex=W[s+1],pal=W[s+2]>>>1,
    mx=W[s+3],my=W[s+4],sx=Math.min(W[s+5]&255,31),sy=Math.min(W[s+6]&255,31),
    target=W[s+7]>>>1,zb=W[s+(blend?33:31)]>>>1,
    ix=blend?W[s+14]:W[s+12],iy=blend?W[s+13]:W[s+11],iz=W[s+(blend?15:13)],
    du=W[s+(blend?12:10)],dv=W[s+(blend?11:9)],dz=W[s+(blend?10:8)],
    dx=W[s+(blend?19:17)],stride=W[s+(blend?20:18)],dw=W[s+(blend?16:14)];
   let width=W[s+(blend?17:15)],idx=W[s+(blend?18:16)],x=r[blend?7:5],
    u=blend?W[s+9]:r[9],v=blend?W[s+8]:r[10],z=r[11],rows=W[s+(blend?21:19)];
   for(;rows>=0;rows--){
     let n=(width+65535)>>16,j=idx+(x>>16),a=u,b=v,c=z;
     for(let i=0;i<n;i++,j++,a=a+ix|0,b=b+iy|0,c=c+iz|0){
       const depth=c>>16;
       if(H[zb+j]>=depth)continue;
       const color=H[pal+B[tex+((b>>sy)&my)+(((a>>16)>>sx)&mx)]];
       if(color===alpha)continue;
       if(blend){
         const prev=H[target+j];
         H[target+j]=(prev&color)+(((prev^color)&0xf7de)>>>1);
       }else H[target+j]=color;
       SCENE.c[target+j-SCENE.base]=H[target+j]+1;
       H[zb+j]=depth;
     }
     idx+=stride;width=width+dw|0;x=x+dx|0;u=u+du|0;v=v+dv|0;z=z+dz|0;
   }
   return done(r,W,s,blend?88:80);
 }
 blocks[(base+0x96d54)>>2]=(r,W,H,B)=>affine(r,W,H,B,false);
 blocks[(base+0x96f78)>>2]=(r,W,H,B)=>affine(r,W,H,B,true);
 blocks[(base+0x97654)>>2]=function perspective(r,W,H,B){
   const s=r[13]>>>2,alpha=W[s+1],tex=W[s+2],pal=W[s+3]>>>1,mx=W[s+4],my=W[s+5],
    sx=Math.min(W[s+6]&255,31),sy=Math.min(W[s+7]&255,31),target=W[s+8]>>>1,
    dz=W[s+9],dv=W[s+10],du=W[s+11],iy=W[s+12],ix=W[s+13],iz=W[s+14],
    dw=W[s+15],dx=W[s+18],stride=W[s+19],zb=W[s+31]>>>1,
    recip=W[W[(base+0x977b0)>>2]>>>2]>>>2;
   let idx=r[7],u=r[8],v=r[9],z=r[10],x=W[s+17],width=W[s+16];
   for(let rows=W[s];rows>=0;rows--){
     x=x+dx|0;idx+=stride;u=u+du|0;v=v+dv|0;z=z+dz|0;
     let n=(width+65535)>>16,j=idx+(x>>16),a=u,b=v,c=z-iz|0;
     for(let i=0;i<n;i++,j++,a=a+ix|0,b=b+iy|0,c=c+iz|0){
       const depth=c>>>16;
       if(H[zb+j]>=depth)continue;
       const f=W[recip+depth]>>8;
       const color=H[pal+B[tex+(((Math.imul(f,b)>>7)>>sy)&my)+(((Math.imul(f,a)>>23)>>sx)&mx)]];
       if(color!==alpha){H[target+j]=color;H[zb+j]=depth;SCENE.c[target+j-SCENE.base]=color+1}
     }
     width=width+dw|0;
   }
   return done(r,W,s,80);
 };
 // ARM compiler's signed and unsigned integer divmod entrypoints.
 blocks[(base+0x564)>>2]=r=>{let d=r[0],n=r[1];r[0]=n/d;r[1]=n%d;return r[14]};
 blocks[(base+0x63c)>>2]=r=>{let d=r[0]>>>0,n=r[1]>>>0;r[0]=n/d;r[1]=n%d;return r[14]};
}
