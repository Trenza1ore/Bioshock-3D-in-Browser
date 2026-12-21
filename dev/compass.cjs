// COMPASS=1 node dev/smoke.cjs [standalone.html]
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
module.exports=({msg,tick,html})=>{
 const source=html?html.slice(html.indexOf('const compassCenter='),html.indexOf('let lastCompass=')):fs.readFileSync(__dirname+'/../dist/compass.js','utf8');
 const {compassMesh:mesh,compassSVG}=vm.runInNewContext(source+'\n({compassMesh,compassSVG})');
 const ahead=[0,0,0,1,1,0];
 assert.match(compassSVG(ahead),/^<circle cx="160.00" cy="29.00".*fill-opacity="0?\.52".*<polygon/);
 for(let i=0;i<36;i++)for(const pitch of [-.96,0,.96]){
   const a=i*Math.PI/18,c=Math.cos(pitch),s=Math.sin(pitch);
   const view=[Math.sin(a),0,-s*Math.cos(a),c,c*Math.cos(a),s];
   assert.match(compassSVG(view),/^<circle cx="160.00" cy="29.00" r="26"/);
   for(const face of mesh(view))for(const [x,y] of face.points)
     assert(Math.hypot(x-160,y-29)<26,'arrow must stay inside the top disc');
 }
 assert.match(html||fs.readFileSync(__dirname+'/../dist/game.css','utf8'),/#compass:not\(\[hidden\]\) \+ #objective\{max-width:39%/);
 const {routeView}=vm.runInThisContext('({routeView})');
 const W=new Int32Array(64);
 W.set([0,0,65536,0,65536,0,-65536,0,0],184>>2);
 assert.equal(routeView(W,0,0,0,0),null);
 function direction(...delta){
   const faces=mesh(routeView(W,0,...delta));
   assert(faces.every(f=>f.points.flat().every(Number.isFinite)));
   const rim=faces.find(f=>f.points.length===8).points;
   return rim[0].map((n,i)=>n-rim[4][i]);
 }
 assert(Math.abs(direction(0,0,1)[1])<16, "level route should be shallow");
 assert(direction(0,0,1)[1]<0 && direction(0,0,1)[2]>0);
 assert(direction(0,0,-1)[1]>0 && direction(0,0,-1)[2]<0);
 assert(direction(1,0,0)[0]<0 && direction(-1,0,0)[0]>0);
 assert(direction(0,1,2)[1]<direction(0,-1,2)[1]);
 direction(0,1,0);direction(0,-1,0);
 const send=global.postMessage;
 let arrow;
 global.postMessage=m=>{if(m.type==='frame')arrow=m.arrow;send(m)};
 try{
   msg('level',7);
   for(let i=0;i<500&&!arrow;i++)tick();
   tick(6);assert(arrow?.[4]>.95,JSON.stringify(arrow));
   msg('look',[0,25]);tick(4);assert(arrow[2]>.25,JSON.stringify(arrow));
   msg('look',[90,-25]);tick(4);assert(arrow[0]<-.95,JSON.stringify(arrow));
   msg('look',[90,0]);tick(4);assert(arrow[4]<-.95,JSON.stringify(arrow));
   msg('resumeCampaign');tick(4);assert.equal(arrow,null);
 }finally{global.postMessage=send}
 console.log('Passed 3D compass geometry, Fort Frolic camera turns, pitch and exit.');
};
