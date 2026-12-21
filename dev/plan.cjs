// Build a 256 x 256 indexed BREW map from the collision triangles. The
// development .pos files have "undefined undefined" instead of coordinates.
const fs=require('node:fs');
const {mesh,sectors,spawn}=JSON.parse(fs.readFileSync(0,'utf8'));
const rows=mesh.trim().split(/\r?\n/).map(s=>s.trim().split(/\s+/).map(Number));
const [count,num]=rows[1],vertices=[null,...rows.slice(2,2+count)];
const triangles=rows.slice(2+count,2+count+num).filter(t=>t[5]>30000)
  .map(t=>t.slice(0,3).map(i=>vertices[i]));
const plane=triangles.flat();
function bounds(k){
 const xs=plane.map(v=>v[k]);
 const min=Math.min(...xs),max=Math.max(...xs);
 return [(max+min)/2,max-min];
}
const [cx,w]=bounds(0),[cy,h]=bounds(1),scale=232/Math.max(w,h);
const project=([x,y])=>[128+(x-cx)*scale,128-(y-cy)*scale];
const near=([a,b,c,d,e,f])=>{
 const x=(a+d)/2,y=(b+e)/2;
 let best,dist=Infinity;
 for(const t of triangles){
   const u=(t[0][0]+t[1][0]+t[2][0])/3,v=(t[0][1]+t[1][1]+t[2][1])/3;
   const ds=(u-x)**2+(v-y)**2;
   if(ds<dist){best=[u,v];dist=ds}
 }
 return project(best).map(Math.round);
};
const bitmap=Buffer.alloc(1078+65536);
bitmap.write('BM');
for(const [at,value] of [[2,bitmap.length],[10,1078],[14,40],[18,256],[22,256],[26,0x80001],[34,65536],[46,256]])
 bitmap.writeUInt32LE(value,at);
[0xff00ff,0x376866,0x52918a,0x6eaea3,0x98d2bc,0xf2d193,0x0c3033,0xffefb5].forEach((c,i)=>bitmap.writeUInt32LE(c,54+i*4));
const offset=(x,y)=>1078+(255-y)*256+x;
const edge=([a,b],[c,d],x,y)=>(x-a)*(d-b)-(y-b)*(c-a);
const [cz,depth]=bounds(2);
for(const tri of triangles){
 const [a,b,c]=tri.map(project),xx=[a[0],b[0],c[0]],yy=[a[1],b[1],c[1]];
 const layer=Math.min(4,Math.max(1,Math.floor(3+4*(tri[0][2]-cz)/(depth||1))));
 for(let y=Math.floor(Math.min(...yy));y<Math.max(...yy);y++)for(let x=Math.floor(Math.min(...xx));x<Math.max(...xx);x++){
   const side=[edge(a,b,x+.5,y+.5),edge(b,c,x+.5,y+.5),edge(c,a,x+.5,y+.5)];
   if(Math.min(...side)>=0||Math.max(...side)<=0){
     const i=offset(x,y);bitmap[i]=Math.max(layer,bitmap[i]);
   }
 }
}
const [sx,sy]=project(spawn).map(Math.round);
for(let y=1;y<255;y++)for(let x=1;x<255;x++){
 const i=offset(x,y),d=(x-sx)**2+(y-sy)**2;
 if(!bitmap[i]&&[i-1,i+1,i-256,i+256].some(j=>bitmap[j]&&bitmap[j]<5))bitmap[i]=5;
 if(d<=36)bitmap[i]=d<=16||d>=29?7:6;
}
process.stdout.write(JSON.stringify({bmp:bitmap.toString('base64'),markers:sectors.map(near)}));
