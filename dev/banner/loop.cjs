'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const [shot,source,out]=process.argv.slice(2),walking=shot!=='watch',front=shot==='front';
const bytes=fs.readFileSync(source),frames=new Uint16Array(bytes.buffer,bytes.byteOffset,bytes.length/2);
const width=220,height=front?156:walking?144:168,N=width*height;
function crop(index){
 const result=new Uint16Array(N);
 for(let y=0;y<height;y++){
   const p=(index*240+y+(front?47:walking?52:46))*320;
   result.set(frames.subarray(p,p+width),y*width);
 }
 return result;
}
function delta(a,b){
 let n=0;
 for(let i=0;i<N;i++)n+=a[i]!==b[i];
 return n;
}
const loop=[];
if(walking){
 // The Bouncer's footsteps shake the camera. Match each rendered pose to
 // an empty view at that same shake phase, then register it on the still set.
 const phases=front?[[5,0],[97,1],[0,2],[1,3],[2,6]]:[[2,0],[73,2],[6,3],[141,6]];
 const views=phases.map(([i,dy])=>[crop(i),dy]);
 if(front){
   // The helmet has just entered the last column of frame 97. Use the
   // same shake phase from frame 29 to recover that strip of background.
   const clear=crop(29);
   for(let p=width-1;p<N;p+=width)views[1][0][p]=clear[p];
 }
 function pass(dst,index){
   const src=crop(index);
   let count=Infinity,plate,dy;
   for(const [ref,shift] of views){
     const n=delta(ref,src);
     if(n<count){count=n;plate=ref;dy=shift}
   }
   assert(count<N*.3,'Unexpected camera pose at '+index);
   for(let p=0;p<N-width*dy;p++)if(src[p]!==plate[p])dst[p+width*dy]=src[p];
 }
 // The three-quarter shot starts earlier to include the Sister entering.
 const [start,stop,advance,empty]=front?[6,70,69,5]:[7,60,59,2];
 for(let i=0;i<(front?84:66);i++){
   const dst=crop(empty);
   if(i>0&&i+start<stop)pass(dst,i+start);
   if(i>=(front?22:13))pass(dst,i+start+advance);
   loop.push(dst);
 }
 assert.equal(delta(loop[0],loop.at(-1)),0);
}else{
 // End just before the next idle cycle. Do not hold or reverse the action.
 for(let i=143;i<368;i++)loop.push(crop(i));
}
const seam=delta(loop.at(-1),loop[0]);
const diffs=loop.slice(1).map((b,i)=>delta(b,loop[i])).sort((x,y)=>x-y);
console.error(shot,loop.length,'frames, seam:',seam,'of',N,'pixels, 95th percentile step:',diffs[Math.floor(.95*diffs.length)]);
assert(seam<=diffs[Math.floor(.95*diffs.length)]);
fs.writeFileSync(out,Buffer.concat(loop.map(f=>Buffer.from(f.buffer))));
