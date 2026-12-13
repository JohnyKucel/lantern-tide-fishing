// Synthesized sound for Lantern Tide: no audio files, just oscillators and
// filtered noise shaped into splashes, plips, reel clicks and catch chimes.

export class LagoonSound {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.ambienceStarted = false;
  }

  // Browsers only allow audio after a gesture; the first click or key calls this.
  wake() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.context.destination);
    this.startAmbience();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  startAmbience() {
    if (this.ambienceStarted || !this.context) return;
    this.ambienceStarted = true;
    const ctx = this.context;
    // Slow water lap: looped noise through a wandering low-pass filter.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    const wander = ctx.createOscillator();
    wander.frequency.value = 0.09;
    const wanderGain = ctx.createGain();
    wanderGain.gain.value = 170;
    wander.connect(wanderGain);
    wanderGain.connect(filter.frequency);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
    wander.start();
  }

  tone({ from, to, seconds, type = 'sine', volume = 0.2, delay = 0 }) {
    if (!this.context) return;
    const ctx = this.context;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  noiseBurst({ seconds, volume = 0.25, lowpass = 1400, delay = 0 }) {
    if (!this.context) return;
    const ctx = this.context;
    const start = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(start);
  }

  castWhoosh() { this.noiseBurst({ seconds: 0.32, volume: 0.1, lowpass: 900 }); }
  splash(big = false) {
    this.noiseBurst({ seconds: big ? 0.55 : 0.34, volume: big ? 0.34 : 0.2, lowpass: 1700 });
    this.tone({ from: 520, to: 190, seconds: 0.22, volume: 0.06 });
  }
  nibblePlip() { this.tone({ from: 880, to: 430, seconds: 0.13, volume: 0.13 }); }
  biteAlert() {
    this.tone({ from: 1180, to: 1180, seconds: 0.1, type: 'triangle', volume: 0.22 });
    this.tone({ from: 1560, to: 1560, seconds: 0.16, type: 'triangle', volume: 0.22, delay: 0.1 });
  }
  hookSet() { this.tone({ from: 300, to: 760, seconds: 0.14, type: 'triangle', volume: 0.2 }); }
  reelClick() { this.noiseBurst({ seconds: 0.035, volume: 0.07, lowpass: 3200 }); }
  lineSnap() {
    this.tone({ from: 1500, to: 220, seconds: 0.28, type: 'sawtooth', volume: 0.12 });
    this.noiseBurst({ seconds: 0.16, volume: 0.14, lowpass: 2600 });
  }
  coinChime() {
    [880, 1174, 1568].forEach((note, index) => {
      this.tone({ from: note, to: note, seconds: 0.34, type: 'triangle', volume: 0.16, delay: index * 0.09 });
    });
  }
  shopBell() {
    this.tone({ from: 1318, to: 1318, seconds: 0.3, type: 'triangle', volume: 0.15 });
    this.tone({ from: 1760, to: 1760, seconds: 0.4, type: 'triangle', volume: 0.12, delay: 0.08 });
  }
  dayEndChime() {
    [523, 659, 784, 1046].forEach((note, index) => {
      this.tone({ from: note, to: note, seconds: 0.6, type: 'triangle', volume: 0.15, delay: index * 0.16 });
    });
  }
}
