// Art Deco title panel, in output pixels. PPM keeps the renderer dependency-free.
const W=540,H=432,b=Buffer.alloc(W*H*3);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 const dx=Math.abs(x-270),z=y-148;
 const glow=Math.max(0,1-Math.hypot(dx/320,z/325));
 const ray=(1+Math.cos(44*Math.atan2(dx,z)))*glow;
 let c=[4+6*glow,17+37*glow+3*ray,20+37*glow+4*ray];
 const gold=[216,178,104],deep=[124,95,50];
 // Stepped fan motif and paired hairlines.
 if(dx<79&&y>54&&y<122){
   const col=Math.floor((dx+5)/10);
   if(dx<5+10*col-1&&dx>=10*col-4&&y>54+Math.min(38,col*11)&&y<121-col*3)c=gold;
   if(dx<3&&y>42)c=gold;
 }
 if(dx>92&&dx<190&&[94,98].includes(y))c=deep;
 if(dx>92&&dx<208&&y===90)c=gold;
 if(dx+Math.abs(y-342)<9)c=gold;
 if(dx+Math.abs(y-342)<5)c=[57,204,176];
 if(dx>16&&dx<154&&y===342)c=gold;
 if(dx>24&&dx<123&&y===347)c=deep;
 if(x===530||x===538||y===10||y===421||x===10)c=deep;
 if(x===534||Math.abs(y-216)+Math.abs(x-534)<12)c=gold;
 if(Math.abs(y-216)+Math.abs(x-534)<7)c=[15,69,68];
 for(let a=0;a<3;a++)b[(y*W+x)*3+a]=c[a];
}
process.stdout.write('P6\n540 432\n255\n');process.stdout.write(b);
