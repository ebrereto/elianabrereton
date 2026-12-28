// Play small, irregular adhesive snaps in proportion to distance travelled.
// A filtered friction layer follows the hand, including changes in pressure.
export class Foley {
  constructor(){ this.sources=new Set(); this.pops=0; }
  setVolume(n) {
    this.volume=n/10;
    if (this.bus) this.bus.gain.setTargetAtTime(this.volume*.6,this.ctx.currentTime,.012);
    if (!n) this.stop();
  }
  unlock(){
    if (!this.volume || document.hidden) return;
    try {
      if (!this.ctx) {
        const AC=window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const c=this.ctx=new AC();
        this.bus=c.createGain(); this.bus.gain.value=this.volume*.6; this.bus.connect(c.destination);
        this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
        const a=this.noise.getChannelData(0);
        for(let i=0;i<a.length;i++) a[i]=Math.random()*2-1;
      }
      if(this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
    } catch { this.volume=0; }
  }
  source(s){ this.sources.add(s); s.onended=()=>this.sources.delete(s); return s; }
  grain(hz,length,gain,wait=0,tone=false) {
    if(!this.ctx || !this.volume || document.hidden) return;
    const c=this.ctx, t=c.currentTime+wait;
    const g=c.createGain(), s=this.source(tone?c.createOscillator():c.createBufferSource());
    const band=c.createBiquadFilter();
    if(tone){
      s.frequency.setValueAtTime(hz,t);
      s.frequency.exponentialRampToValueAtTime(hz*(tone==='ring'?.995:.35),t+length);
      s.connect(g);
    } else {
      s.buffer=this.noise; band.type='bandpass';
      band.frequency.setValueAtTime(hz,t);band.frequency.exponentialRampToValueAtTime(hz*.56,t+length);
      band.Q.value=.95; s.connect(band).connect(g);
    }
    g.connect(this.bus);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+.002);
    g.gain.exponentialRampToValueAtTime(.0001,t+length);
    if(tone) s.start(t); else s.start(t,Math.random()*.5);
    s.stop(t+length+.002);
  }
  event(kind,i=0){
    this.unlock();
    if (!this.ctx || !this.volume) return;
    if (kind==='grab') {this.grain(3200,.065,.27);this.grain(1030,.032,.12,.045,true);}
    if (kind==='rip'||kind==='turn') {
      for(let k=0;k<17;k++)this.grain((kind==='rip'?1700:490)+Math.random()*950,.08,.22,k*.009);
    }
    if (kind==='rub') this.grain(1000,.085,.2);
    if (kind==='press') {this.grain(440,.084,.22,0,true);this.grain(920,.06,.23);}
    if (kind==='pop') {
      this.grain(890,.092,.25,0,true); this.grain(1700,.1,.3,.006);
      this.grain(400,.07,.14,.065,true);
      if(i===1 || i===5) {
        const hz=i===1?1680:880;
        this.grain(hz,.45,.095,.12,'ring');this.grain(hz*2.34,.28,.045,.12,'ring');
      }
      if(i===2 || i===4) this.grain(i===2?3800:460,.38,.22,.064);
    }
  }
  travel(run,delta,dt){
    if(!this.ctx || !this.volume || !delta) return;
    const hz=[2400,1600,4750,1190,630,980][run.index];
    const speed=Math.min(1,delta/(dt*run.job.rate));
    this.pops+=delta*[95,160,192,218,265,330][run.index];
    while(this.pops>0) {
      this.grain(hz*(.78+Math.random()*.45),.03+Math.random()*.06,.07+speed*.10);
      if(Math.random()<.45) this.grain(670+Math.random()*1400,.01+Math.random()*.019,.018+Math.random()*.04,Math.random()*.009,true);
      this.pops-=.56+Math.random()*.95;
    }
    if(run.stress>.23 && Math.random()<dt*26) this.grain(4900,.048,.31,0,true);
  }
  stop() {
    for(const s of this.sources) try {s.stop();} catch {}
    this.sources.clear();
  }
}
