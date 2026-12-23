/* Color math. No page or Bluetooth code. */
"use strict";
const WL=[...Array(31)].map((_,i)=>400+i*10);
/* ---- color math (weights precomputed with colour-science) ---- */
function xyz(s,k){const o=[0,0,0];W[k].w.forEach((w,i)=>{const r=Math.min(100,Math.max(0,s[i]))/100;for(let j=0;j<3;j++)o[j]+=w[j]*r});return o}
const LM=[[3.2406,-1.5372,-.4986],[-.9689,1.8758,.0415],[.0557,-.2040,1.0570]];
const enc=v=>Math.sign(v)*(Math.abs(v)<=.0031308?12.92*Math.abs(v):1.055*Math.abs(v)**(1/2.4)-.055);
const rgbOf=X=>LM.map(r=>enc(r[0]*X[0]+r[1]*X[1]+r[2]*X[2]));
const f=t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116;
function labOf(X,wp){const[a,b,c]=X.map((v,i)=>f(v/wp[i]));return[116*b-16,500*(a-b),200*(b-c)]}
const hexOf=r=>'#'+r.map(v=>Math.round(Math.min(1,Math.max(0,v))*255).toString(16).padStart(2,'0')).join('');
const rgb8=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function hexLab(h){const[r,g,b]=rgb8(h).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return labOf([.4124*r+.3576*g+.1805*b,.2126*r+.7152*g+.0722*b,.0193*r+.1192*g+.9505*b],W['D65/2'].wp)}
const lab=(it,k='D65/2')=>it.spd?labOf(xyz(it.spd,k),W[k].wp):k==='D65/2'?hexLab(it.hex):null;
function dE(A,B){const R=Math.PI/180,[L1,a1,b1]=A,[L2,a2,b2]=B,Cm=(Math.hypot(a1,b1)+Math.hypot(a2,b2))/2,G=.5*(1-Math.sqrt(Cm**7/(Cm**7+25**7))),
 p1=a1*(1+G),p2=a2*(1+G),c1=Math.hypot(p1,b1),c2=Math.hypot(p2,b2),h=(a,b)=>a||b?(Math.atan2(b,a)/R+360)%360:0,h1=h(p1,b1),h2=h(p2,b2),z=!(c1*c2);
 let dh=z?0:h2-h1;if(dh>180)dh-=360;if(dh<-180)dh+=360;
 const dH=2*Math.sqrt(c1*c2)*Math.sin(dh/2*R),L=(L1+L2)/2,C=(c1+c2)/2;let H=h1+h2;if(!z)H=Math.abs(h1-h2)<=180?H/2:H<360?(H+360)/2:(H-360)/2;
 const T=1-.17*Math.cos((H-30)*R)+.24*Math.cos(2*H*R)+.32*Math.cos((3*H+6)*R)-.2*Math.cos((4*H-63)*R),
 SL=1+.015*(L-50)**2/Math.sqrt(20+(L-50)**2),SC=1+.045*C,SH=1+.015*C*T,RT=-2*Math.sqrt(C**7/(C**7+25**7))*Math.sin(60*R*Math.exp(-(((H-275)/25)**2))),
 x=(L2-L1)/SL,y=(c2-c1)/SC,w=dH/SH;return Math.sqrt(Math.max(0,x*x+y*y+w*w+RT*y*w))}
function describe([L,a,b]){const C=Math.hypot(a,b),h=(Math.atan2(b,a)*180/Math.PI+360)%360;
 if(C<5)return L>90?'White':L>70?'Light gray':L>40?'Gray':L>20?'Dark gray':'Black';
 let n=h<15||h>=345?'pink':h<45?'red':h<72?'orange':h<105?'yellow':h<165?'green':h<215?'teal':h<255?'blue':h<295?'blue':h<320?'purple':'magenta';
 if(n==='pink'&&L<50)n='red';if(n==='red'&&L>65)n='pink';if(n==='orange'&&(L<50||C<30))n=L>75?'beige':'brown';if(n==='yellow'&&L<55)n='olive';
 const t=(L<30?'dark ':L>78&&n!=='yellow'&&n!=='beige'?'light ':'')+(C<20&&n!=='beige'&&n!=='brown'?'muted ':C>65?'vivid ':'')+n;return t[0].toUpperCase()+t.slice(1)}
