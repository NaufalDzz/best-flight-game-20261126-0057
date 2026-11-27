// Procedural Web Audio soundscape: turboprop harmonic drone, airflow rush, stall horn, gate chime & touchdown chirp.
export class AviationAudioSynth {
  constructor() { this.ctx = null; this.unlocked = false; this.muted = false; this.stallTimer = 0; }
  unlock() {
    if (this.unlocked || this.muted) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      this.ctx = new AC(); const m = this.ctx.createGain(); m.gain.value = 0.22; m.connect(this.ctx.destination);
      this.engineOsc = this.ctx.createOscillator(); this.engineOsc.type = 'sawtooth'; this.engineOsc.frequency.value = 72;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240;
      this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
      this.engineOsc.connect(lp); lp.connect(this.engineGain); this.engineGain.connect(m); this.engineOsc.start();
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 1.5, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = this.ctx.createBufferSource(); n.buffer = buf; n.loop = true;
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520;
      this.windGain = this.ctx.createGain(); this.windGain.gain.value = 0;
      n.connect(bp); bp.connect(this.windGain); this.windGain.connect(m); n.start();
      this.unlocked = true;
    } catch { this.unlocked = false; }
  }
  update(dt, a, active) {
    if (!this.unlocked || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    if (!active) { this.engineGain.gain.setTargetAtTime(0.01, t, 0.1); this.windGain.gain.setTargetAtTime(0, t, 0.1); return; }
    this.engineOsc.frequency.setTargetAtTime(54 + (a.propRpm / 2800) * 86, t, 0.08);
    this.engineGain.gain.setTargetAtTime(0.07 + a.throttle * 0.22, t, 0.1);
    this.windGain.gain.setTargetAtTime(Math.min(0.18, a.airspeedKts * 0.0008), t, 0.1);
    if (a.stallWarning && (this.stallTimer -= dt) <= 0) { this._beep(860, 0.09, 0.14); this.stallTimer = a.stalling ? 0.18 : 0.36; }
  }
  playGateChime() { this._beep(587.3, 0.11, 0.16); setTimeout(() => this._beep(880, 0.16, 0.14), 85); }
  playTouchdown() { this._beep(165, 0.14, 0.18, 'triangle'); }
  playCrash() { this._beep(92, 0.35, 0.25, 'sawtooth'); }
  _beep(f, dur, v, type = 'sine') {
    if (!this.unlocked || !this.ctx || this.ctx.state !== 'running') return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = f; g.gain.value = v; g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.connect(g); g.connect(this.ctx.destination); o.start(); o.stop(this.ctx.currentTime + dur + 0.02);
  }
}
