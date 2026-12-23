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
/* Full UUIDs and step names: some iOS browsers reject short UUIDs, or fail without a message. */
const SERVICE='0000ffe0-0000-1000-8000-00805f9b34fb',CHAR='0000ffe1-0000-1000-8000-00805f9b34fb';
class Ble extends Link{
 static listAll=false;
 async open(){
  const step=async(name,fn)=>{try{return await fn()}catch(e){const x=Error((e&&(e.message||(typeof e==='string'&&e)))||'no reason given');x.name=e?.name||'Error';x.step=name;throw x}};
  if(!this.dev){
   this.dev=await step('choose',()=>navigator.bluetooth.requestDevice(Ble.listAll?{acceptAllDevices:true,optionalServices:[SERVICE]}:{filters:[{services:[SERVICE]},{namePrefix:'CM'}],optionalServices:[SERVICE]}));
   if(!this.dev){const x=Error('no device returned');x.step='choose';throw x}
   const gone=()=>{if(this.up){this.up=false;this.onlost()}};
   if(this.dev.addEventListener)this.dev.addEventListener('gattserverdisconnected',gone);else this.dev.ongattserverdisconnected=gone}
  const g=await step('connect',()=>this.dev.gatt.connect());
  const s=await step('find the color service',()=>(g||this.dev.gatt).getPrimaryService(SERVICE));
  this.c=await step('find the color channel',()=>s.getCharacteristic(CHAR));
  this.on??=e=>{const v=e.target.value;this.feed(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))};
  this.c.removeEventListener?.('characteristicvaluechanged',this.on);this.c.addEventListener('characteristicvaluechanged',this.on);
  await step('turn on replies',()=>this.c.startNotifications());await sleep(500);this.up=true;
  this.id=text(await step('read the serial number',()=>this.cmd(bleFrame(0x12,1,0,0,0,0,0),0x12,200)),67)}
 async write(b){if(this.c.writeValueWithoutResponse&&!this.plain){try{return await this.c.writeValueWithoutResponse(b)}catch(e){if(!this.c.writeValue)throw e;this.plain=true}}return this.c.writeValue(b)}
 async send(fr){await this.write(Uint8Array.of(1));await this.write(fr);await sleep(10)}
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
