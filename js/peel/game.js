// Positions use the 792 x 496 product photos as logical units. Stickers are
// independent layers. Speeds are measured in sticker lengths per second.
export const jobs = [
  { name:'green apple', print:'good apple', x:394,y:254,w:295,h:210, rate:.75, speed:1.45, hue:'#ff99b3' },
  { name:'pink glass', print:'$1.99', x:394,y:209,w:314,h:166, rate:.42, speed:.8, hue:'#ffdb4b' },
  { name:'music player', print:'first listen', x:397,y:164,w:382,h:187, rate:.54, speed:1.15, hue:'#d9bef5' },
  { name:'car bumper', print:'snail crossing', x:400,y:207,w:546,h:180, rate:.33, speed:.67, hue:'#c51715' },
  { name:'wallpaper', print:'cherry stripe', x:393,y:219,w:350,h:429, down:true, rate:.31, speed:.63, hue:'#ffb28e' },
  { name:'city bus', print:'big apple', x:394,y:311,w:683,h:120, rate:.26, speed:.58, hue:'#5eb5f4' }
];
export const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
export const key = 'eliana.peel.v1';
// Positions in these lists are saved IDs. Append new designs after existing ones.
export const extras = [
  'gold star','pink tape','blue heart','daisy',
  'cherries','satin bow','sunshine','strawberry',
  'butterfly','toadstool','love letter','ringed planet',
  'rainbow','ginger cat','seashell','little frog'
];
export const papers = [
  'Cream dots','Blue grid','Pink gingham','Midnight dots','Mint daisies',
  'Lavender hearts','Butter checks','Lined notebook','Clouds','Kraft paper'
];
const pageCount = 5;
const num = (n,a,b,def=0) => Number.isFinite(n) ? clamp(n,a,b) : def;
export function read(warn=()=>{}) {
  let data = {}, writable = true;
  try {
    data = JSON.parse(localStorage.getItem(key)) || {};
    if (data.version && data.version !== 1) {
      data = {}; writable = false; warn('newer save found. playing without saving.');
    }
  } catch { writable=false; warn('playing without saving on this device.'); }
  const counts = jobs.map((_,i)=>Math.floor(num(data.counts?.[i],0,99999)));
  const used = counts.map(()=>0);
  const pages = Array.from({length:pageCount},(_,i)=>{
    const page = data.pages?.[i];
    const pieces = [];
    for (const p of Array.isArray(page?.pieces) ? page.pieces.slice(0,60) : []) {
      if (!Number.isInteger(p?.id) || p.id < 0 || p.id >= jobs.length + extras.length) continue;
      if (p.id < jobs.length && used[p.id]++ >= counts[p.id]) continue;
      pieces.push({id:p.id, x:num(p.x,.05,.95,.5), y:num(p.y,.05,.95,.5),
        angle:num(p.angle,-360,360), size:num(p.size,.4,2,1), foil:!!p.foil && !!data.foil?.[p.id] && p.id<jobs.length});
    }
    return {pieces, paper:Math.floor(num(page?.paper,0,papers.length-1,i))};
  });
  return {version:1,writable,counts,foil:counts.map((n,i)=>!!n && !!data.foil?.[i]),
    open:Math.floor(num(data.open,0,jobs.length-1)),pages, page:Math.floor(num(data.page,0,pages.length-1)),
    assist:!!data.assist};
}
export function save(data,warn) {
  if (!data.writable) return;
  try { localStorage.setItem(key,JSON.stringify(data)); }
  catch { data.writable=false; warn('this visit won’t be saved. your previous book is safe.'); }
}
export function award(data,run) {
  if (run.p < 1 || run.glue.length || run.recorded) return;
  run.recorded = true;
  data.open = Math.max(data.open, Math.min(jobs.length - 1, run.index + 1));
  if (!run.torn) {
    data.counts[run.index]++;
    if (run.perfect) data.foil[run.index]=true;
  }
}

// A spring between the moving hand and the adhesive gives a player time to
// back off after a flick. Only travel under tension can damage the paper.
export class Pull {
  constructor(index, assist=false) {
    this.index=index;
    this.job=jobs[index];
    this.assist=assist;
    this.p=0; this.target=0; this.stress=0; this.skew=0;
    this.grips=0; this.held=false; this.torn=false;
    this.glue=[]; this.dirty=false; this.lastGlue=-.15;
    this.recorded=false;
  }
  get perfect() { return !this.torn && !this.dirty && this.grips===1 && this.p>=1; }
  get bend() {
    const p=this.p;
    return [0, -.15*Math.sin(2*Math.PI*p), .055*Math.sin(3*Math.PI*p),
      -.18*Math.exp(-90*(p-.56)**2), .16*Math.sin(3*Math.PI*p),
      .20*(Math.exp(-190*(p-.17)**2)+Math.exp(-190*(p-.84)**2))][this.index];
  }
  get resistance() {
    const p=this.p;
    return 1 + Math.abs(this.bend)*2.7 + (this.index===3 && p>.41 && p<.65 ? .42 : 0);
  }
  get warning() {
    if (this.stress>.24) return 'ease up';
    if (Math.abs(this.skew)>.125) return this.job.down ?
      (this.skew>0 ? 'a bit left' : 'a bit right') : (this.skew>0 ? 'a bit up' : 'a bit down');
    return '';
  }
  grip() {
    if (this.p===1 || this.held) return;
    this.held=true; this.start=this.p; this.target=this.p;
    this.grips++; this.stress=0;
  }
  move(distance,cross) {
    if (!this.held) return;
    this.target=clamp(this.start+distance,this.p,1.05);
    this.skew=clamp(cross-this.bend,-.5,.5);
  }
  release() {
    if (!this.held) return;
    if (this.p-this.start<.002) this.grips--;
    this.held=false; this.stress=0; this.target=this.p; this.skew=0;
  }
  step(dt) {
    if (!this.held || this.p>=1) return;
    const safe=this.job.speed / this.resistance;
    const tension=Math.max(0,this.target-this.p);
    const velocity=Math.min(tension*11, this.assist ? safe*.86 : safe*1.8);
    const delta=Math.min(1-this.p,velocity*dt);
    if (!this.assist && this.index && !this.torn && velocity>safe*1.03) {
      this.stress=clamp(this.stress+dt*(velocity/safe-1)*4.9);
      if (this.stress>=1) {
        this.torn=true; this.cut=this.p; this.release();
        return 'rip';
      }
    } else this.stress=clamp(this.stress-dt*3);
    if (this.index && !this.assist && Math.abs(this.skew)>.163 && delta>.0001 && this.p-this.lastGlue>.095 && this.p>.04 && this.p<.96) {
      this.glue.push({at:this.p,side:this.skew>0?-1:1});
      this.lastGlue=this.p; this.dirty=true;
    }
    this.p+=delta;
    if (this.p>=.992) {
      this.p=1; this.release();
      return 'pop';
    }
  }
}
