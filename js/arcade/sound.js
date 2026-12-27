// One volume control for both the cabinet and the running game. Never modify
// the fishing save from the menu, including when the game belongs to a newer version.
const KEY = 'westwind.eb01.volume';
export function readVolume() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY));
    if (Number.isInteger(value) && value >= 0 && value <= 10) return value;
    if (JSON.parse(localStorage.getItem('eliana.fishing.v1'))?.muted === false) return 5;
  } catch { /* private windows can block storage */ }
  return 0;
}

export class ConsoleSound {
  level = readVolume();
  previous = this.level || 5;
  sources = new Set();
  set(n) {
    this.level = Math.max(0, Math.min(10, n));
    if (this.level) this.previous = this.level;
    else this.stop();
    try { localStorage.setItem(KEY, String(this.level)); } catch {}
  }
  stop() {
    for (const source of this.sources) source.stop();
    this.sources.clear();
  }
  play(effect) {
    if (!this.level || document.hidden || !window.AudioContext) return;
    try {
      const ctx = this.ctx ||= new AudioContext();
      if (ctx.state === 'suspended') {
        if (!navigator.userActivation?.isActive) return;
        ctx.resume().catch(() => {});
      }
      const start = ctx.currentTime;
      const connect = (source, output, at, duration, level, attack) => {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(level * this.level / 10, at + attack);
        gain.gain.exponentialRampToValueAtTime(.00001, at + duration);
        output.connect(gain).connect(ctx.destination);
        this.sources.add(source);
        source.onended = () => this.sources.delete(source);
        source.start(at);
        source.stop(at + duration);
      };
      // A spring click, a ceramic ping or a single resonant chime with airy overtones.
      const boot = effect === 'boot';
      const hz = { boot:523, click:165, open:590, home:380, level:330+this.level*32 }[effect] || 440;
      const at = boot ? start + .74 : start;
      const duration = boot ? 1.75 : effect === 'click' ? .08 : .28;
      for (const ratio of boot ? [1, 2.01, 3.005, 5.02] : [1, 2.06]) {
        const tone = ctx.createOscillator();
        tone.frequency.setValueAtTime(hz * ratio, at);
        tone.frequency.exponentialRampToValueAtTime(hz * ratio * (boot ? .995 : .8), at + duration);
        connect(tone, tone, at, duration, .068 / ratio, boot ? .055 : .005);
      }
      if (boot || effect === 'click') {
        const noise = ctx.createBufferSource();
        const len = boot ? 1.85 : .035;
        noise.buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
        const data = noise.buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = boot ? 850 : 1900;
        noise.connect(filter);
        connect(noise, filter, at, len, boot ? .042 : .12, boot ? .68 : .002);
      }
    } catch { /* sound is optional */ }
  }
}
