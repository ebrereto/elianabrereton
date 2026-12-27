export class FishingAudio {
  constructor() { this.context = null; this.muted = true; this.sources = new Set(); }
  setVolume(n) {
    this.muted = !n;
    this.level = n / 10;
    if (this.muted) this.suspend();
    if (this.bus) this.bus.gain.value = this.level;
  }
  track(source) {
    this.sources.add(source);
    source.onended = () => this.sources.delete(source);
  }
  async unlock() {
    if (this.muted) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!this.context) {
        this.context = new Audio();
        this.bus = this.context.createGain();
        this.bus.gain.value = this.level;
        this.bus.connect(this.context.destination);
      }
      if (this.context.state === 'suspended') await this.context.resume();
    } catch { /* Sound is optional; browser audio restrictions never block play. */ }
  }
  play(kind) {
    if (this.muted || !this.context || this.context.state !== 'running') return;
    if (kind === 'meow') {
      const start = this.context.currentTime;
      const oscillator = this.context.createOscillator(), gain = this.context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(720, start);
      oscillator.frequency.exponentialRampToValueAtTime(430, start + .16);
      oscillator.frequency.exponentialRampToValueAtTime(610, start + .3);
      gain.gain.setValueAtTime(.001, start);
      gain.gain.linearRampToValueAtTime(.055, start + .025);
      gain.gain.exponentialRampToValueAtTime(.001, start + .34);
      this.track(oscillator); oscillator.connect(gain).connect(this.bus);
      oscillator.start(start); oscillator.stop(start + .35);
      return;
    }
    const notes = {
      cast: [280, 190], splash: [180, 120], bite: [660, 880, 660], hook: [440, 560],
      pet: [659, 880, 1047],
      pull: [360, 480], perfect: [660, 880, 1100], strain: [180, 150],
      land: [392, 523, 659], caught: [523, 659, 784], rare: [523, 659, 784, 1047],
      escaped: [300, 240], coin: [784, 1047, 1319], equip: [392, 587]
    }[kind] || [440];
    notes.forEach((frequency, index) => {
      const oscillator = this.context.createOscillator(), gain = this.context.createGain();
      const start = this.context.currentTime + index * .09;
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start); gain.gain.linearRampToValueAtTime(.045, start + .01); gain.gain.exponentialRampToValueAtTime(.001, start + .18);
      this.track(oscillator); oscillator.connect(gain).connect(this.bus); oscillator.start(start); oscillator.stop(start + .2);
    });
  }
  suspend() {
    for (const source of this.sources) source.stop();
    this.sources.clear();
    this.context?.suspend().catch(() => {});
  }
}
