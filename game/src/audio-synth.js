// Procedural Web Audio soundscape: turboprop harmonic drone, airflow rush, stall horn, gate chime & touchdown chirp.

export class AviationAudioSynth {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.windGain = null;
    this.stallTimer = 0;
  }

  unlock() {
    if (this.unlocked || this.muted) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      const master = this.ctx.createGain();
      master.gain.value = 0.22;
      master.connect(this.ctx.destination);

      // Engine harmonic drone
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 72;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 240;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;

      this.engineOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(master);
      this.engineOsc.start();

      // Airflow noise loop
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 1.5, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const band = this.ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 520;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0;
      noise.connect(band);
      band.connect(this.windGain);
      this.windGain.connect(master);
      noise.start();

      this.unlocked = true;
    } catch {
      this.unlocked = false;
    }
  }

  update(dt, aero, active) {
    if (!this.unlocked || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0.01, t, 0.1);
      this.windGain.gain.setTargetAtTime(0.0, t, 0.1);
      return;
    }

    const freq = 54 + (aero.propRpm / 2800) * 86;
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.08);
    this.engineGain.gain.setTargetAtTime(0.08 + aero.throttle * 0.22, t, 0.1);
    this.windGain.gain.setTargetAtTime(Math.min(0.18, aero.airspeedKts * 0.0008), t, 0.1);

    if (aero.stallWarning) {
      this.stallTimer -= dt;
      if (this.stallTimer <= 0) {
        this._beep(860, 0.09, 0.14);
        this.stallTimer = aero.stalling ? 0.18 : 0.36;
      }
    }
  }

  playGateChime() {
    this._beep(587.3, 0.11, 0.16);
    setTimeout(() => this._beep(880, 0.16, 0.14), 85);
  }

  playTouchdown() {
    this._beep(165, 0.14, 0.18, 'triangle');
  }

  playCrash() {
    this._beep(92, 0.35, 0.25, 'sawtooth');
  }

  _beep(freq, dur, vol, type = 'sine') {
    if (!this.unlocked || !this.ctx || this.ctx.state !== 'running') return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + dur + 0.02);
  }
}
