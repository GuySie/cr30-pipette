/* The page. */
"use strict";
const $=id=>document.getElementById(id);
const el=(t,p={},...k)=>{const e=document.createElement(t);Object.assign(e,p);e.append(...k);return e};
/* ---- state ---- */
const KEY='cr30-pipette';let S={items:[],sel:null,pin:null},link=null,busy=false,gone=null,lastSpd='';
try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&Array.isArray(x.items))S=x}catch{}
let warned=false;const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{if(!warned){warned=true;say('The browser is not saving colors. Export them before you close this page.',1)}}};
const say=(t,e=0)=>{$('status').textContent=t;$('status').className=e?'err':''};
const get=id=>S.items.find(i=>i.id===id);
const ready=()=>say(`Connected to ${link.id||'CR30'}. `+(matchMedia('(pointer:coarse)').matches?'Tap Measure.':'Press Measure or the space bar.'));
function ui(){const c=!!link;$('go').disabled=!c||busy;$('ble').hidden=c;$('usb').hidden=c||!navigator.serial;$('off').hidden=!c;$('off').disabled=$('ble').disabled=$('usb').disabled=busy}
function lost(){if(link)say('The CR30 disconnected, probably because it went to sleep. Press its button, then Measure.',1)}
async function connect(C){busy=true;ui();const l=new C;l.onpress=onButton;l.onlost=lost;try{say('Choose your CR30 in the browser window…');await l.open();link=l;ready()}
 catch(e){try{await l.close()}catch{}
  if(e?.step==='choose'){Ble.listAll=true;say(`No CR30 chosen (${e.message}). Press its button to wake it, then connect again. The list will now show every nearby device; pick the one starting with CM.`,1)}
  else if(e?.name==='NotFoundError')say('No CR30 chosen. If it was not listed, press its button to wake it and try again.',1);
  else say(`Could not connect${e?.step?` (step: ${e.step})`:''}: ${e?.message||e||'no reason given'}`,1)}busy=false;ui()}
async function job(fn){if(busy||!link)return;busy=true;ui();try{if(!link.up){say('Reconnecting…');await link.open()}await fn()}catch(e){say(e?.message||String(e||'Something went wrong. Try again.'),1)}busy=false;ui()}
function add(spds){const spd=WL.map((_,i)=>spds.reduce((a,s)=>a+s[i],0)/spds.length);
 if(!spd.every(isFinite))throw Error('The CR30 returned an invalid spectrum. Try again.');
 const X=xyz(spd,'D65/2'),r=rgbOf(X),L=spds.map(s=>labOf(xyz(s,'D65/2'),W['D65/2'].wp));let sp=0;L.forEach((a,i)=>L.slice(i+1).forEach(b=>sp=Math.max(sp,dE(a,b))));
 const it={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),spd:spd.map(v=>+v.toFixed(4)),hex:hexOf(r),t:new Date().toISOString(),n:spds.length,spread:+sp.toFixed(2)};
 it.name=describe(lab(it));S.items.unshift(it);S.sel=it.id;lastSpd=JSON.stringify(spds.at(-1));save();draw()}
const measure=()=>job(async()=>{const n=+$('avg').value,o=[];for(let i=0;i<n;i++){say(n>1?`Scanning ${i+1} of ${n}. Keep it still.`:'Scanning…');o.push(await link.scan())}add(o);ready()});
/* A press of the CR30's own button sends unrequested bytes. Fetch the scan it just made, then take the rest of the average. */
const onButton=()=>job(async()=>{const n=+$('avg').value,first=await link.read();if(JSON.stringify(first)===lastSpd)return say('Same reading as before, so nothing was added.');
 const o=[first];for(let i=1;i<n;i++){say(`Scanning ${i+1} of ${n}. Keep it still.`);o.push(await link.scan())}add(o);ready()});
/* ---- view ---- */
const paint=it=>{if(!it.spd)return it.hex;const r=rgbOf(xyz(it.spd,'D65/2'));return CSS.supports('color','color(srgb 1 1 1)')?`color(srgb ${r.map(v=>v.toFixed(4)).join(' ')})`:it.hex};
const word=d=>d<1?'practically identical':d<2?'very close':d<5?'visibly different side by side':d<10?'similar':'a different color';
async function copy(t){try{await navigator.clipboard.writeText(t);say('Copied '+t)}catch{say('Could not copy. The value is '+t,1)}}
function half(it,cap){const d=el('div');d.style.background=paint(it);d.style.color=lab(it)[0]>55?'#000':'#fff';const b=el('button',{className:'big',textContent:it.hex,title:'Copy hex'});b.onclick=()=>copy(it.hex);d.append(el('div',{className:'cap',textContent:cap}),b);return d}
function draw(){
 const it=get(S.sel),pin=get(S.pin),two=it&&pin&&pin!==it,sw=$('sw');sw.replaceChildren();
 if(it){sw.append(half(it,it.name));if(two)sw.append(half(pin,'Reference: '+pin.name))}
 else sw.append(el('div',{id:'empty'},el('h1',{textContent:'Pick a color from the real world'}),el('p',{textContent:'Wake the CR30, connect it, press it flat against something and measure.'}),el('p',{textContent:'Works best on flat, matte, opaque surfaces wider than its opening.'})));
 $('det').hidden=!it;$('nodet').hidden=!!it;
 if(it){if(document.activeElement!==$('name'))$('name').value=it.name;
  const k=$('ill').value+'/'+$('obs').value,l=lab(it,k),R=rgb8(it.hex),[r,g,b]=R.map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,li=(mx+mn)/2,
  h=!d?0:mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4,s=!d?0:d/(1-Math.abs(2*li-1));
  const v=[['RGB',`rgb(${R.join(' ')})`],['HSL',`hsl(${Math.round(h*60)%360} ${Math.round(s*100)}% ${Math.round(li*100)}%)`]];
  if(l)v.push(['Lab',l.map(x=>x.toFixed(2)).join(', ')],['LCh',[l[0],Math.hypot(l[1],l[2]),(Math.atan2(l[2],l[1])*180/Math.PI+360)%360].map(x=>x.toFixed(2)).join(', ')]);
  $('vals').replaceChildren(...v.flatMap(([n,t])=>{const b=el('button',{textContent:t,title:'Copy '+n});b.onclick=()=>copy(t);return[el('span',{textContent:n}),b]}));
  const N=[];if(it.spd){if(rgbOf(xyz(it.spd,'D65/2')).some(x=>x<-.002||x>1.002))N.push('Outside sRGB, so the hex is the nearest displayable color.');
   if(it.n>1)N.push(`Average of ${it.n} scans, which differ by ΔE ${it.spread.toFixed(2)} at most.`+(it.spread>1?' That is a lot: reseat the CR30 and measure again.':''))}else N.push('Imported from a hex value, so it has no spectrum. Its Lab is D65/2° only.');
  $('note').textContent=N.join(' ');$('pin').textContent=S.pin===it.id?'Clear reference':'Use as reference';
  $('cmp').hidden=!two;if(two){const A=lab(it),B=lab(pin),e=dE(A,B),D=A.map((x,i)=>x-B[i]);const c=$('cmpt');c.replaceChildren(el('div',{textContent:`ΔE00 ${e.toFixed(2)} in daylight: ${word(e)}`}),el('div',{className:'note',textContent:`L* ${D[0]>=0?'+':'−'}${Math.abs(D[0]).toFixed(1)}, a* ${D[1]>=0?'+':'−'}${Math.abs(D[1]).toFixed(1)}, b* ${D[2]>=0?'+':'−'}${Math.abs(D[2]).toFixed(1)}`}));
   if(it.spd&&pin.spd){const w=dE(lab(it,'A/2'),lab(pin,'A/2'));c.append(el('div',{textContent:`ΔE00 ${w.toFixed(2)} under a warm bulb`+(Math.abs(w-e)>1?': the match changes with the light':'')}))}}
  const near=S.items.filter(x=>x!==it).map(x=>[dE(lab(it),lab(x)),x]).sort((a,b)=>a[0]-b[0]).slice(0,3);
  $('near').replaceChildren(...near.length?near.map(([e,x])=>{const i=el('i');i.style.background=paint(x);const b=el('button',{className:'m'},i,el('b',{textContent:x.name}),`ΔE ${e.toFixed(1)}`);b.onclick=()=>pick(x.id);return b}):[el('p',{className:'note',textContent:'Measure or import more colors to see matches.'})]);
  $('spec').hidden=!it.spd;if(it.spd)graph(it,two&&pin.spd?pin:null)}
 $('cnt').textContent=S.items.length?`${S.items.length} saved color${S.items.length>1?'s':''}`:'No saved colors';
 for(const b of['csv','json','gpl'])$(b).disabled=!S.items.length;$('undo').hidden=!gone;
 $('lib').replaceChildren(...S.items.map(x=>{const i=el('i');i.style.background=paint(x);const b=el('button',{className:'chip',title:x.name},i,el('span',{textContent:x.name}),el('small',{textContent:x.hex+(x.id===S.pin?' ref':'')}));b.setAttribute('aria-pressed',x.id===S.sel);b.onclick=()=>pick(x.id);return b}))}
function graph(it,pin){const N='http://www.w3.org/2000/svg',g=$('g'),m=(t,a,x)=>{const e=document.createElementNS(N,t);for(const k in a)e.setAttribute(k,a[k]);if(x!=null)e.textContent=x;g.append(e)};g.replaceChildren();
 const top=Math.max(...it.spd,...(pin?pin.spd:[]),1),st=[2,5,10,20,25].find(s=>top<=4*s)||25,mx=st*4,X=w=>34+(w-400)*1.2,Y=v=>160-Math.min(v,mx)/mx*148;
 for(let i=0;i<5;i++){m('line',{x1:34,x2:394,y1:Y(i*st),y2:Y(i*st),stroke:'#b0b0b0'});m('text',{x:28,y:Y(i*st)+4,'text-anchor':'end'},i*st+(i==4?'%':''))}
 for(const w of[400,500,600,700])m('text',{x:X(w),y:180,'text-anchor':w==700?'end':w==400?'start':'middle'},w+(w==700?' nm':''));
 const path=s=>s.map((v,i)=>(i?'L':'M')+X(WL[i]).toFixed(1)+' '+Y(v).toFixed(1)).join('');
 if(pin)m('path',{d:path(pin.spd),fill:'none',stroke:'#1a1a1a','stroke-width':1.5,'stroke-dasharray':'4 4'});
 m('path',{d:path(it.spd),fill:'none',stroke:'#1a1a1a','stroke-width':2.5,'stroke-linejoin':'round'});if(pin)m('text',{x:394,y:10,'text-anchor':'end'},'Dashed: reference')}
const pick=id=>{S.sel=id;$('name').blur();save();draw()};
async function dl(n,t,m){const F=new File([t],n,{type:m});if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[F]})){try{await navigator.share({files:[F]});return}catch(e){if(e.name==='AbortError')return}}
 const a=el('a',{href:URL.createObjectURL(new Blob([t],{type:m})),download:n});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
const q=s=>/[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
$('ble').onclick=()=>connect(Ble);$('usb').onclick=()=>connect(Usb);$('off').onclick=async()=>{const l=link;link=null;await l.close();say('Disconnected');ui()};
$('go').onclick=measure;$('ill').onchange=$('obs').onchange=draw;
$('name').oninput=e=>{const i=get(S.sel);i.name=e.target.value||i.hex;save();draw()};$('name').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('pin').onclick=()=>{S.pin=S.pin===S.sel?null:S.sel;save();draw()};
$('del').onclick=()=>{const i=S.items.findIndex(x=>x.id===S.sel);gone={i,it:S.items[i],pin:S.pin};S.items.splice(i,1);if(S.pin===gone.it.id)S.pin=null;S.sel=(S.items[i]||S.items[i-1]||{}).id||null;save();draw()};
$('undo').onclick=()=>{S.items.splice(gone.i,0,gone.it);S.pin=gone.pin;S.sel=gone.it.id;gone=null;save();draw()};
$('csv').onclick=()=>dl('cr30-colors.csv',['name,hex,L_D65_2,a_D65_2,b_D65_2,measured,'+WL.map(w=>'R'+w).join(','),...S.items.map(i=>[q(i.name),i.hex,...lab(i).map(v=>v.toFixed(3)),i.t||'',...(i.spd||Array(31).fill(''))].join(','))].join('\n'),'text/csv');
$('json').onclick=()=>dl('cr30-colors.json',JSON.stringify({format:'cr30-pipette',version:1,wavelengths:WL,items:S.items.map(i=>({...i,lab_d65_2:lab(i).map(v=>+v.toFixed(3))}))},null,1),'application/json');
$('gpl').onclick=()=>dl('cr30-colors.gpl','GIMP Palette\nName: CR30 colors\n#\n'+S.items.map(i=>rgb8(i.hex).join(' ')+'\t'+i.name).join('\n')+'\n','text/plain');
$('imp').onclick=()=>$('file').click();
$('file').onchange=async e=>{const F=e.target.files[0];e.target.value='';if(!F)return;const t=await F.text(),o=[],id=()=>Math.random().toString(36).slice(2,12),H=/^#[0-9a-f]{6}$/i;
 try{if(/\.json$/i.test(F.name)){for(const x of JSON.parse(t).items||[])if(H.test(x.hex))o.push({id:id(),name:String(x.name||x.hex).slice(0,80),hex:x.hex.toLowerCase(),t:x.t,n:+x.n||1,spread:+x.spread||0,spd:Array.isArray(x.spd)&&x.spd.length===31&&x.spd.every(Number.isFinite)?x.spd:null})}
 else for(const l of t.split(/\r?\n/)){const c=[...l.matchAll(/("(?:[^"]|"")*"|[^,;\t]*)(?:[,;\t]|$)/g)].map(m=>m[1].replace(/^"|"$/g,'').replace(/""/g,'"').trim());let k=c.findIndex(x=>H.test(x));if(k<0)k=c.findLastIndex(x=>/^[0-9a-f]{6}$/i.test(x));if(k<0)continue;
   const hex=('#'+c[k].replace('#','')).toLowerCase(),own=c.length>=37&&c.slice(6,37).every(x=>x!=='');o.push({id:id(),name:(c.find((x,i)=>i!==k&&x)||hex).slice(0,80),hex,spd:own?c.slice(6,37).map(Number):null,n:1,spread:0})}}catch{}
 for(const x of o)if(x.spd&&!x.spd.every(Number.isFinite))x.spd=null;
 if(!o.length)return say('No colors found. Use a CSV with a name and a hex value on each line, such as: Oak, #b08a5b',1);S.items.push(...o);S.sel??=o[0].id;save();draw();say(`Imported ${o.length} color${o.length>1?'s':''}`)};
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&(!/^(INPUT|SELECT|BUTTON)$/.test(e.target.tagName)||e.target.id==='go')){e.preventDefault();measure()}});
if(!navigator.bluetooth&&!navigator.serial)say('This browser cannot reach the CR30. On an iPhone, open this page in the Bluefy app. Elsewhere, use Chrome or Edge.',1);
if(!navigator.bluetooth)$('ble').disabled=true;ui();if(!navigator.bluetooth)$('ble').disabled=true;
draw();
