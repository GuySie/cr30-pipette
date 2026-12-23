/* CR30 over Bluetooth LE and USB. No page code. */
"use strict";
/* ---- CR30 protocol ---- */
const sum=a=>a.reduce((x,y)=>x+y,0)&255,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const bleFrame=(...p)=>{const a=[0xBB,...p,0xFF];return Uint8Array.from([...a,sum(a)])};
const usbFrame=(s,c,u)=>{const a=new Uint8Array(60);a.set([s,c,u]);a[58]=255;a[59]=sum(a.subarray(0,59));return a};
const floats=(u,o,n)=>{const d=new DataView(u.buffer,u.byteOffset);return[...Array(n)].map((_,i)=>d.getFloat32(o+4*i,true))};
const text=(u,o)=>{let s='';while(u[o]&&s.length<30)s+=String.fromCharCode(u[o++]);return s};
class Link{
 onpress=()=>{};onlost=()=>{};buf=[];want=0;res=null;last=0;up=false;
 feed(b){if(this.res){this.buf.push(...b);if(this.buf.length>=this.want){const r=this.res;this.res=null;r(Uint8Array.from(this.buf))}}
  else if(Date.now()-this.last>700){clearTimeout(this.t);this.t=setTimeout(()=>this.onpress(),400)}}
 async cmd(frame,op,n,ms=3000){let e;for(let i=0;i<2;i++){try{return await this.once(frame,op,n,ms)}catch(x){e=x;if(!this.up)break;await sleep(150)}}throw e}
 async once(frame,op,n,ms){this.buf=[];this.want=n;let t;
  const p=new Promise((ok,no)=>{this.res=ok;t=setTimeout(()=>no(Error('The CR30 did not answer. Press its button to wake it, then try again.')),ms)});p.catch(()=>{});
  try{await this.send(frame);const r=await p;if(r.length!==n||r[1]!==op||sum(r.subarray(0,-1))!==r[n-1])throw Error('The CR30 sent an incomplete reply. Try again.');return r}
  finally{clearTimeout(t);this.res=null;this.last=Date.now()}}
}
class Ble extends Link{
 async open(){if(!this.dev){this.dev=await navigator.bluetooth.requestDevice({filters:[{services:[0xffe0]},{namePrefix:'CM'}],optionalServices:[0xffe0]});
   this.dev.addEventListener('gattserverdisconnected',()=>{this.up=false;this.onlost()})}
  const s=await(await this.dev.gatt.connect()).getPrimaryService(0xffe0);this.c=await s.getCharacteristic(0xffe1);
  if(!this.on){this.on=e=>{const v=e.target.value;this.feed(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))}}
  this.c.removeEventListener('characteristicvaluechanged',this.on);this.c.addEventListener('characteristicvaluechanged',this.on);
  await this.c.startNotifications();await sleep(500);this.up=true;
  this.id=text(await this.cmd(bleFrame(0x12,1,0,0,0,0,0),0x12,200),67)}
 async send(fr){const w=b=>this.c.writeValueWithoutResponse?this.c.writeValueWithoutResponse(b):this.c.writeValue(b);await w(Uint8Array.of(1));await w(fr);await sleep(10)}
 async read(){const r=await this.cmd(bleFrame(2,16,0,0,0,0,0),2,200);if(r[3]||r[7]!==31)throw Error('The CR30 returned something other than a spectrum.');return floats(r,8,31)}
 async scan(){const n=crypto.getRandomValues(new Uint8Array(4)),a=await this.cmd(bleFrame(1,0,...n,0),1,10,6000);if(a[3])throw Error('The scan failed. Seat the CR30 flat and try again.');return this.read()}
 async close(){this.dev?.gatt.disconnect()}
}
class Usb extends Link{
 async open(){if(!this.port)this.port=await navigator.serial.requestPort({filters:[{usbVendorId:0x1a86}]});
  await this.port.open({baudRate:19200});this.up=true;this.loop();await sleep(250);
  this.last=Date.now();this.id=text(await this.cmd(usbFrame(0xAA,0x0A,1),0x0A,60),19)}
 async loop(){try{this.r=this.port.readable.getReader();for(;;){const{value,done}=await this.r.read();if(done)break;this.feed(value)}}catch{}
  try{this.r.releaseLock();await this.port.close()}catch{}if(this.up){this.up=false;this.onlost()}}
 async send(fr){const w=this.port.writable.getWriter();try{await w.write(fr)}finally{w.releaseLock()}}
 async read(){const o=[];for(const p of[0x10,0x11,0x12])o.push(...floats(await this.cmd(usbFrame(0xBB,1,p),1,60),6,12));await this.cmd(usbFrame(0xBB,1,0x13),1,60);return o.slice(0,31)}
 async scan(){await this.cmd(usbFrame(0xBB,1,0),1,60,6000);return this.read()}
 async close(){this.up=false;try{await this.r.cancel()}catch{}}
}
