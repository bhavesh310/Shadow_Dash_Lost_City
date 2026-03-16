// Shadow Dash: Lost City - Audio Manager
// Web Audio API synthesized sound effects and ambient music

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.muted = false;
    this.bgOscillators = [];
    this.masterGain = null;
  }

  init() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.25;
      this.masterGain.connect(this.ctx.destination);
      this.initialized = true;
    } catch (e) {
      console.warn('Web Audio API not available');
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  _tone(freq, dur, type = 'sine', vol = 0.15, delay = 0) {
    if (!this.initialized || this.muted) return;
    try {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    } catch (e) { /* ignore */ }
  }

  _noise(dur, vol = 0.08) {
    if (!this.initialized || this.muted) return;
    try {
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const gain = this.ctx.createGain();
      src.connect(gain);
      gain.connect(this.masterGain);
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
      src.start();
    } catch (e) { /* ignore */ }
  }

  playJump() {
    this._tone(440, 0.12, 'sine', 0.12);
    this._tone(660, 0.1, 'sine', 0.08, 0.04);
  }

  playSlide() {
    this._noise(0.15, 0.06);
    this._tone(180, 0.12, 'sawtooth', 0.04);
  }

  playCollect() {
    this._tone(880, 0.08, 'sine', 0.1);
    this._tone(1320, 0.06, 'sine', 0.08, 0.04);
  }

  playHit() {
    this._noise(0.25, 0.15);
    this._tone(120, 0.3, 'sawtooth', 0.1);
  }

  playPowerUp() {
    this._tone(440, 0.08, 'sine', 0.08);
    this._tone(660, 0.08, 'sine', 0.08, 0.06);
    this._tone(880, 0.12, 'sine', 0.1, 0.12);
  }

  playGameOver() {
    this._tone(350, 0.3, 'sawtooth', 0.1);
    this._tone(260, 0.3, 'sawtooth', 0.08, 0.2);
    this._tone(180, 0.5, 'sawtooth', 0.06, 0.4);
  }

  playUpgrade() {
    this._tone(500, 0.1, 'sine', 0.1);
    this._tone(700, 0.1, 'sine', 0.1, 0.08);
    this._tone(900, 0.15, 'sine', 0.12, 0.16);
    this._tone(1200, 0.2, 'sine', 0.1, 0.24);
  }

  startBGMusic() {
    if (!this.initialized || this.muted || this.bgOscillators.length > 0) return;
    try {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      const gain2 = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.value = 55;
      gain1.gain.value = 0.03;

      osc2.type = 'triangle';
      osc2.frequency.value = 82.5;
      gain2.gain.value = 0.015;

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.08;
      lfoGain.gain.value = 1.5;
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      osc1.connect(gain1);
      osc2.connect(gain2);
      gain1.connect(this.masterGain);
      gain2.connect(this.masterGain);

      osc1.start();
      osc2.start();
      lfo.start();

      this.bgOscillators = [osc1, osc2, lfo];
    } catch (e) { /* ignore */ }
  }

  stopBGMusic() {
    for (const osc of this.bgOscillators) {
      try { osc.stop(); } catch (e) { /* ignore */ }
    }
    this.bgOscillators = [];
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : 0.25;
    }
    if (this.muted) this.stopBGMusic();
    return this.muted;
  }
}
