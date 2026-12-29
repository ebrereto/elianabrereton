import { clamp } from './game.js';

// The photo stays still. The print, the reverse and the moving contact shadow
// share a crease. Reflect just the lifted material about the local crease.
function local(c,j) {
  c.translate(j.x+(j.down?-1:1)*j.w/2,j.y-j.h/2);
  if(j.down)c.transform(0,1,1,0,0,0);
  else c.scale(-1,1);
}
function ink(c,j,texture) {
  c.save();
  if(j.down)c.transform(0,1,1,0,0,0);
  else {c.translate(j.w,0);c.scale(-1,1);}
  c.drawImage(texture,0,0,j.w,j.h);c.restore();
}
function curve(run,time) {
  const j=run.job,L=j.down?j.h:j.w,B=j.down?j.w:j.h;
  const start=(run.cut||0)*L, t=(run.p*L-start)/(L-start);
  const lip=Math.min(28,L*.071)*(1-t)*(1+.055*Math.sin(time*3));
  const tilt=((run.index===0?.54:.34)*Math.exp(-t*8)-run.skew*.83+run.bend*.55)*Math.min(1, L/B*.6)*(1-t);
  const u=run.p*L+lip+Math.abs(tilt)*B*.18;
  return {L,B,start,u,tilt};
}
export function handle(run) {
  const j=run.job,{B,u,tilt}=curve(run,0);
  const v=B*(run.p<.04 ? (run.index===0?.27:.16) : .46);
  const d=u+tilt*(B/2-v);
  return {x:j.x+(j.down?v-j.w/2:j.w/2-d),y:j.y+(j.down?d-j.h/2:v-j.h/2)};
}
export function gluePoint(j,g) {
  const v=(g.side>0?.7:.3);
  return {x:j.x+j.w*(j.down?v-.5:.5-g.at), y:j.y+j.h*(j.down?g.at-.5:v-.5)};
}
export const rubRadius=scale=>Math.max(48,26/scale);
function paper(c,a,r,time) {
  const j=r.job, {L,B,start,u,tilt}=curve(r,time);
  const base=u+tilt*B/2, edge=v=>base-tilt*v;
  const front=a.prints[r.index], back=a.backs[r.index];
  c.save();local(c,j);
  const mask=lifted=>{
    c.beginPath();
    c.moveTo(edge(-5),-5);c.lineTo(edge(B+5),B+5);
    if(lifted && r.torn) {
      for(let v=B+5;v>=-12;v-=5)c.lineTo(start+Math.sin(v*18)*4+Math.cos(v*5.1)*2,v);
    } else {
      const end=lifted?-10:L+10;
      c.lineTo(end,B+5);c.lineTo(end,-5);
    }
    c.closePath();c.clip();
  };
  c.save();
  mask(false);
  if(r.torn && r.p-r.cut<.06){
    c.beginPath();
    for(let v=-8;v<B+10;v+=4)c.lineTo(start+Math.sin(v*18)*4,v);
    c.lineTo(L+10,B+10);c.lineTo(L+10,-10);c.closePath();c.clip();
  }
  c.shadowColor='#52221578';c.shadowOffsetY=3;c.shadowBlur=5;
  ink(c,j,front);c.restore();
  c.save();
  // Cast a broadening shadow by drawing the transformed back. The tangent
  // stays at full scale while the curled free edge foreshortens.
  const depth=clamp((u-start)/L),k=1.82-.52*depth;
  c.translate(base,0);
  const q=k/(1+tilt*tilt);
  c.transform(1-q,-q*tilt,-q*tilt,1-q*tilt*tilt,0,0);
  c.translate(-base,0);
  mask(true);
  c.shadowColor='#37101c77'; c.shadowBlur=8+depth*16;c.shadowOffsetY=5+depth*9;
  ink(c,j,back);c.shadowColor='transparent';
  c.restore();
  // The roll is a narrow lit band crossing the paper. Restrict shading to
  // the original alpha so the apple's oval and wheel holes stay transparent.
  const sc=a.shade || (a.shade=document.createElement('canvas'));
  if(sc.width!==front.width||sc.height!==front.height){sc.width=front.width;sc.height=front.height;}
  const m=sc.getContext('2d');
  m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,sc.width,sc.height);
  m.drawImage(front,0,0);
  m.save();m.scale(2,2);
  if(j.down)m.transform(0,1,1,0,0,0);
  else {m.translate(j.w,0);m.scale(-1,1);}
  m.globalCompositeOperation='source-in';
  const reach=Math.min(28,(u-start)*.6),v=reach/(1+tilt*tilt);
  const g=m.createLinearGradient(base,0,base+v,tilt*v);
  g.addColorStop(0,'#7f522d97');g.addColorStop(.08,'#fffef6');g.addColorStop(.33,'#ffe7aeab');
  g.addColorStop(.68,'#af82595c');g.addColorStop(1,'#63351c00');
  m.fillStyle=g;m.fillRect(-1,-1,L+2,B+2);m.restore();
  c.save();mask(false);ink(c,j,sc);c.restore();
  if(r.stress>.18){
    c.strokeStyle='rgba(255,250,225,'+r.stress+')';c.lineWidth=2;
    for(let n=0;n<9;n++){
      const y=B*(.18+n*.075);
      c.beginPath();c.moveTo(edge(y),y);c.lineTo(edge(y)+r.stress*21,y+Math.sin(n)*4);c.stroke();
    }
  }
  c.restore();
}
function reveal(c,r,time){
  if(!r.p)return;
  const j=r.job;
  c.save();
  if(r.index===0){
    c.translate(390,253);c.rotate(-.28);c.fillStyle='#68631066';
    for(let i=0;i<4;i++){c.translate(13,i%2?-10:10);c.beginPath();c.ellipse(0,0,5,3,0,0,Math.PI*2);c.fill();c.fillRect(-7,-2,2,4);}
  } else if(r.index===1){
    c.translate(j.x,j.y);c.rotate(.09);c.fillStyle='#fff4ca';c.fillRect(-44,-22,88,44);c.fillStyle='#88292c';c.font='bold 25px Arial';c.textAlign='center';c.fillText('$1.49',0,8);
  } else if(r.index===2){
    c.fillStyle='#9bf9fa';c.textAlign='center';c.font='bold 21px monospace';c.fillText('WESTWIND   •   01',396,136);
    for(let i=0;i<29;i++){
      const h=8+Math.abs(Math.sin(i*4+time*2)+Math.sin(i*.33+time))*21;
      c.fillStyle=i<16?'#f8aada':'#8efcef';c.fillRect(254+i*10,190-h/2,6,h);
    }
  } else if(r.index===3) {
    c.fillStyle='#99071966';c.beginPath();c.roundRect(j.x-j.w/2+3,j.y-j.h/2+2,j.w-6,j.h-4,31);c.fill();
  }
  c.restore();
}
function residue(c,r) {
  c.save();
  for(const g of r.glue){
    const {x,y}=gluePoint(r.job,g);
    c.save();c.translate(x,y);c.rotate(g.at*12);
    for(let i=0;i<5;i++){
      c.fillStyle='#fff5d69c';c.strokeStyle='#603b254d';c.lineWidth=1;
      c.beginPath();c.ellipse(i*6-12,Math.sin(i*4)*5,7,4,i,0,Math.PI*2);c.fill();c.stroke();
    }
    c.restore();
  }
  c.restore();
}
function cue(c,r,time,s) {
  const j=r.job,p=handle(r),pulse=Math.sin(time*4)*3;
  c.save();c.translate(p.x,p.y);
  if(j.down)c.rotate(-Math.PI/2);
  c.scale(clamp(1.04/s,.85,1.65),clamp(1.04/s,.85,1.65));
  c.translate(pulse,0);
  c.lineWidth=3;c.strokeStyle='#572338';c.fillStyle='#fffbea';
  c.shadowBlur=4;c.shadowColor='#450d2077';c.shadowOffsetY=3;
  c.beginPath();c.arc(0,0,18,0,Math.PI*2);c.fill();c.stroke();
  c.shadowColor='transparent';c.lineWidth=3.5;c.lineCap='round';c.lineJoin='round';
  c.beginPath();c.moveTo(8,0);c.lineTo(-8,0);c.moveTo(-1,-7);c.lineTo(-8,0);c.lineTo(-1,7);c.stroke();c.restore();
}
export function layout(w,h,index) {
  const s=Math.min(w/[565,570,575,690,530,790][index],h/492);
  return {s,x:w/2-396*s,y:h/2-248*s};
}
export function draw(canvas,a,r,time,w,h,dpr=1,phase='play',reduced=false) {
  const {s,x,y}=layout(w,h,r.index);
  if(!s)return;
  const c=canvas.getContext('2d'),j=r.job;
  if(reduced)time=0;
  c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle=j.hue;c.fillRect(0,0,w,h);
  c.save();c.translate(x,y);c.scale(s,s);
  const photo=r.index<3?a.a:a.b;
  const sx=r.index%3===1?796:3,sy=r.index%3===2?499:3;
  const extX=Math.max(0,x/s)+1,extY=Math.max(0,y/s)+1;
  // Extend only the seamless edges to fill the portrait or wide TV.
  c.drawImage(photo,sx,sy,1,489,-extX,0,extX+1,496);
  c.drawImage(photo,sx+783,sy,1,489,791,0,extX+1,496);
  c.drawImage(photo,sx,sy,785,1,0,-extY,792,extY+1);
  c.drawImage(photo,sx,sy+488,785,1,0,495,792,extY+1);
  c.drawImage(photo,sx,sy,785,489,0,0,792,496);
  reveal(c,r,time);
  residue(c,r);
  if(phase==='clean' && r.cloth){
    c.save();c.beginPath();
    c.arc(r.cloth.x,r.cloth.y,rubRadius(s),0,2*Math.PI);
    c.fillStyle='#ffffff55';c.fill();
    c.lineWidth=4/s;c.strokeStyle='#fff9eb';c.stroke();
    c.lineWidth=2/s;c.strokeStyle='#482036';c.stroke();c.restore();
  }
  if(r.p<1){
    paper(c,a,r,time);
    if(!r.held && phase==='play')cue(c,r,time,s);
  }
  c.restore();
}
