'use strict';
// A small perspective view of a brass direction indicator. Local axes are
// across the blade, normal to its face and along the route, respectively.
// Part 1's marker sits 29 units below the top of the 320 x 240 view.
// Rotate the mesh around this fixed point, independent of the objective text.
const compassCenter=[160,29];
function compassMesh(view){
 const [x,ux,y,uy,z,uz]=view;
 const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
 const unit=v=>{const length=Math.hypot(...v);return v.map(n=>n/length)};
 const axis=unit([x,y,z]),up=[ux,uy,uz];
 const transverse=cross(up,axis);
 const side=unit(Math.hypot(...transverse)>.001?transverse:cross(axis,[0,0,axis[1]<0?-1:1]));
 const top=unit(cross(axis,side));
 // The HUD looks down at the arrow so a level route points into the
 // screen. Limit foreshortening when looking up or descending stairs.
 const pitch=Math.atan2(uz,uy);
 const tilt=Math.max(.33+.88*pitch,Math.atan2(top[2],top[1])+.20);
 const c=Math.cos(tilt),s=Math.sin(tilt);
 const rotate=([a,b,d])=>[a,c*b+s*d,c*d-s*b];
 const [right,normal,forward]=[side,top,axis].map(rotate);
 const [cx,cy]=compassCenter;
 function project([a,b,d]){
   const X=a*right[0]+b*normal[0]+d*forward[0];
   const Y=a*right[1]+b*normal[1]+d*forward[1];
   const Z=a*right[2]+b*normal[2]+d*forward[2];
   const scale=.94*118/(118+Z);
   return [cx+X*scale,cy-Y*scale,Z];
 }
 // Outline winds clockwise when the tip is pointing to the top of the screen.
 const outline=[[0,25],[15,-2],[5,2],[5,-16],[0,-20],[-5,-16],[-5,2],[-15,-2]];
 const rim=outline.map(([a,d])=>project([a,0,d]));
 const base=outline.map(([a,d])=>project([a,-3.8,d]));
 const faces=[];
 function face(points,fill,stroke,width){
   faces.push({points,fill,stroke,width});
 }
 const walls=[];
 for(let i=0;i<rim.length;i++){
   const j=(i+1)%rim.length,p=rim[i],q=rim[j],r=base[i];
   if((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])>=0)continue;
   walls.push({depth:p[2]+q[2],points:[q,p,r,base[j]],light:q[1]<p[1]});
 }
 for(const wall of walls.sort((a,b)=>b.depth-a.depth)){
   face(wall.points,wall.light?'#9b5e23':'#68350f','#281408',.9);
 }
 // Two broad facets and a raised spine keep the tip distinct from the tail.
 const ridge=project([0,2.6,5]),tail=project([0,1.8,-17]);
 const lit=right[0]*.7+right[1]*.5-right[2]*.3;
 const gold=t=>'rgb('+[236+t*18,171+t*47,64+t*55].map(Math.round).join(',')+')';
 face(rim,'#e6ac51','#271706',1.8);
 for(const sign of [1,-1]){
   const idx=i=>rim[(8+i*sign)%8];
   face([rim[0],idx(1),idx(2),ridge],gold(.35-sign*lit*.72),'#eab05a',.25);
   face([ridge,idx(2),idx(3),rim[4],tail],gold(.1-sign*lit*.8),'#ebbb69',.25);
 }
 face([rim[0],ridge,tail,ridge],'none','#ffefb0',.8);
 face(rim,'none','#ffe7a1',.75);
 for(const d of [-7,-12]){
   const mark=[[-3,d],[0,d+2],[3,d],[3,d-2.4],[0,d-.4],[-3,d-2.4]];
   face(mark.map(([a,k])=>project([a,(1-Math.abs(a)/5)*(1.8+(k+17)*.036),k])),
     '#155458','#573317',.32);
 }
 return faces;
}
function compassSVG(view){
 const center=compassCenter;
 const disk='<circle cx="'+center[0].toFixed(2)+'" cy="'+center[1].toFixed(2)+'" r="26" fill="#55585a" fill-opacity=".52"/>';
 return disk+'<g stroke-linejoin="round">'+compassMesh(view).map(({points,fill,stroke,width})=>{
   const coords=points.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ');
   return '<polygon points="'+coords+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
 }).join('')+'</g>';
}
let lastCompass='';
function showCompass(view){
 const node=byId('compass');
 if(!view){
   if(lastCompass){node.setAttribute('hidden','');lastCompass=''}
   return;
 }
 const signature=view.map(v=>Math.round(v*600)).join('/');
 if(signature===lastCompass)return;
 node.innerHTML=compassSVG(view);
 node.removeAttribute('hidden');
 lastCompass=signature;
}
