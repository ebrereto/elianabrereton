import { jobs, extras } from './game.js';
import { drawDecal } from './decals.js';
const sheet = name => new Promise((resolve,reject)=>{
  const image=new Image();
  image.onload=()=>resolve(image);
  image.onerror=reject;
  image.src=name;
});
export async function load() {
  const [a,b]=await Promise.all([sheet('./assets/peel/small.webp'),sheet('./assets/peel/big.webp')]);
  return makeArt(a,b);
}
function surface(w,h) {
  const el=document.createElement('canvas');
  el.width=Math.round(w*2);el.height=Math.round(h*2);
  const c=el.getContext('2d'); c.scale(2,2);
  return c;
}
function rounded(c,x,y,w,h,r,colour) {
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=colour;c.fill();
}
function disk(c,x,y,r,colour) {
  c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=colour; c.fill();
}
function type(c,txt,x,y,size,color,weight='bold'){
  c.fillStyle=color;c.textAlign='center';c.font=weight+' '+size+'px "Arial Rounded MT Bold",Arial,sans-serif';
  c.fillText(txt,x,y);
}
function gloss(c,w,h,intensity) {
  const gradient=c.createLinearGradient(w*.18,0,w*.83,h);
  for(const [p,light] of [[0,.04],[.18,.015],[.43,.9],[.48,.08],[.68,0],[.91,.24],[1,0]])gradient.addColorStop(p,'rgba(255,255,255,'+light*intensity+')');
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
}
function apple(c,a,w,h){
  c.beginPath();c.ellipse(w/2,h/2,w/2,h/2,0,0,Math.PI*2);c.clip();
  c.drawImage(a,856,510,663,469,0,0,w,h);gloss(c,w,h,.25);
}
function ticket(c,w,h){
  rounded(c,0,0,w,h,9,'#ff6957');
  rounded(c,7,7,w-14,h-14,5,'#491b29');rounded(c,9,9,w-18,h-18,4,'#ff725d');
  c.save();c.globalCompositeOperation='destination-out';
  for(const x of [0,w]) disk(c,x,h/2,16,'#000');
  c.restore();
  type(c,'SPECIAL    •    027',w/2,33,16,'#351321');
  type(c,'$1.99',w/2,104,83,'#321727','900');
  c.fillStyle='#321727';
  for(let x=47;x<w-46;x+=4)c.fillRect(x,118,1+((x*13)%7)%3,26);
  c.globalCompositeOperation='source-atop';gloss(c,w,h,.19);
}
function film(c,w,h){
  const g=c.createLinearGradient(0,h,w,0);
  ['#93b4f9','#edcde9','#9fe7fc','#efffb3','#ffbded','#bcaaff','#7bceef'].forEach((color,i)=>g.addColorStop(i/6,color));
  c.globalAlpha=.85;rounded(c,0,0,w,h,24,g);c.globalAlpha=1;
  c.save();c.clip();gloss(c,w,h,.62);
  c.strokeStyle='#ffffffcf';c.lineWidth=4;c.stroke();c.restore();
  c.strokeStyle='white';c.lineWidth=7;c.lineCap='round';c.beginPath();c.arc(w/2,h/2+4,29,-1,Math.PI+1);c.stroke();
  c.beginPath();c.moveTo(w/2,h/2-35);c.lineTo(w/2,h/2+3);c.stroke();
  rounded(c,w-53,0,53,38,7,'#044fc8');
  type(c,'◀',w-25,28,23,'white');
}
function cherry(c,x,y){
  c.lineWidth=2.8;c.strokeStyle='#397662';c.beginPath();c.moveTo(x-9,y+7);c.quadraticCurveTo(x-2,y,x-2,y-14);
  c.lineTo(x+10,y+7);c.stroke();
  c.fillStyle='#398a61';c.beginPath();c.ellipse(x+6,y-14,9,4,.3,0,Math.PI*2);c.fill();
  for(const xx of [x-10,x+10]){disk(c,xx,y+9,9,'#e23937');disk(c,xx-2,y+5,2,'#fff2c9');}
}
function wallpaper(c,w,h){
  c.fillStyle='#fff1ba';c.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=70){
    c.fillStyle='#93c8db';c.fillRect(x+2,0,5,h);c.fillRect(x+63,0,5,h);
    for(let y=0;y<h;y+=60)cherry(c,x+35,y+27);
  }
}
function wrap(c,a,w,h) {
  rounded(c,0,0,w,h,5,'#ffcf01');
  c.save(); c.beginPath();c.ellipse(269,59,72,58,0,0,Math.PI*2);c.clip();
  c.drawImage(a,924,549,513,385,196,1,148,117);c.restore();
  type(c,'BIG APPLE',429,72,35,'#053c97','900');
  type(c,'FRESH  •  LOCAL',429,93,12,'#a62726');
  for(let x of [44,644]) {
    disk(c,x-6,38,16,'#e33129');disk(c,x+6,38,16,'#e33129');
    c.fillStyle='#117a52';c.beginPath();c.ellipse(x+6,17,10,5,-.6,0,2*Math.PI);c.fill();
  }
  c.globalCompositeOperation='destination-out';
  for(const x of [112,594])disk(c,x,107,65,'#000');
  c.globalCompositeOperation='source-atop';gloss(c,w,h,.19);
}
function decal(name) {
  const art=surface(112,112),cut=surface(112,112);
  art.translate(6,6);
  drawDecal(art,name);
  for(let i=0;i<24;i++){
    const angle=i*Math.PI/12;
    cut.drawImage(art.canvas,4*Math.cos(angle),4*Math.sin(angle),112,112);
  }
  cut.globalCompositeOperation='source-in';
  cut.fillStyle='#fffdf6';cut.fillRect(0,0,112,112);
  cut.globalCompositeOperation='source-over';cut.drawImage(art.canvas,0,0,112,112);
  cut.globalCompositeOperation='source-atop';gloss(cut,112,112,.29);
  return cut.canvas;
}
function extra(name,i) {
  if(i>=4)return decal(name);
  const w=i===1?166:100,h=i===1?43:100,c=surface(w,h);
  if(i===0){
    c.beginPath();
    for(let j=0;j<10;j++){
      const angle=-Math.PI/2+j*Math.PI/5,r=j%2?23:49;
      c.lineTo(50+r*Math.cos(angle),53+r*Math.sin(angle));
    }
    c.closePath();c.fillStyle='#ffb325';c.fill();c.strokeStyle='#d47812';c.lineWidth=2;c.stroke();
  }
  if(i===1) {
    rounded(c,0,0,w,h,1,'#fff2ea');
    c.fillStyle='#f14a7b77';
    for(let x=0;x<w;x+=20)c.fillRect(x,0,10,h);
    for(let y=0;y<h;y+=20)c.fillRect(0,y,w,10);
  }
  if(i===2){
    c.fillStyle='#2870df';c.beginPath();c.moveTo(50,92);
    c.bezierCurveTo(31,75,-5,54,5,27);c.bezierCurveTo(11,5,38,5,50,25);
    c.bezierCurveTo(63,5,89,4,95,27);c.bezierCurveTo(106,54,69,75,50,92);c.fill();
  }
  if(i===3){
    for(let k=0;k<7;k++)disk(c,50+Math.cos(k*.8976)*30,50+Math.sin(k*.8976)*30,18,'#fffaf1');
    disk(c,50,50,21,'#f6ad1e');
  }
  c.globalCompositeOperation='source-atop';gloss(c,w,h,.68);
  return c.canvas;
}
export function makeArt(a,b){
  const prints=jobs.map(({w,h},i)=>{
    const c=surface(w,h);c.save();
    if(i===0)apple(c,a,w,h);
    if(i===1)ticket(c,w,h);
    if(i===2)film(c,w,h);
    if(i===3){rounded(c,0,0,w,h,31,'#ffedce');c.clip();c.drawImage(b,802,614,777,253,0,0,w,h);}
    if(i===4)wallpaper(c,w,h);
    if(i===5)wrap(c,a,w,h);
    c.restore();
    return c.canvas;
  });
  const backs=prints.map((print,i)=>{
    const {w,h}=jobs[i], c=surface(w,h);
    c.drawImage(print,0,0,w,h);
    c.globalCompositeOperation='source-atop';
    c.fillStyle=i===2?'#e0eff561':'#fff4e8f7';c.fillRect(0,0,w,h);
    return c.canvas;
  });
  const foil=prints.map((print,i)=>{
    const {w,h}=jobs[i], c=surface(w,h);
    c.drawImage(print,0,0,w,h);c.globalCompositeOperation='source-atop';
    const g=c.createLinearGradient(0,0,w,h*.7);
    for(let k=0;k<=12;k++)g.addColorStop(k/12,'hsla('+(k*66)+',96%,77%,'+(k%2?.28:.04)+')');
    c.fillStyle=g;c.fillRect(0,0,w,h);gloss(c,w,h,.55);
    return c.canvas;
  });
  prints.push(...extras.map(extra));
  return {a,b,prints,backs,foil};
}
