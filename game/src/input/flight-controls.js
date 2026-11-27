// Keyboard & mouse flight controls with smooth axis shaping and cockpit switch bindings.
export class FlightInputController {
  constructor(el, cb = {}) {
    this.el = el; this.cb = cb; this.keys = new Set();
    this.pitch = 0; this.roll = 0; this.yaw = 0; this.throttle = 0.72; this.airbrake = false;
    this.mouseActive = false; this.mouseRoll = 0; this.mousePitch = 0;
    window.addEventListener('keydown', (e) => this._kd(e));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    el.addEventListener('pointerdown', (e) => { if (e.button === 0) { this.mouseActive = true; this._m(e); cb.onFirstInteraction?.(); } });
    window.addEventListener('pointermove', (e) => { if (this.mouseActive) this._m(e); });
    window.addEventListener('pointerup', () => { this.mouseActive = false; this.mouseRoll = this.mousePitch = 0; });
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.setThrottle(this.throttle + (e.deltaY < 0 ? 0.05 : -0.05)); }, { passive: false });
  }
  _kd(e) {
    const c = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c)) e.preventDefault();
    if (!e.repeat) {
      if (c === 'KeyG') this.cb.onToggleGear?.();
      else if (c === 'KeyV') this.cb.onCycleFlaps?.();
      else if (c === 'KeyC') this.cb.onCycleCamera?.();
      else if (c === 'Digit1') this.cb.onSetCamera?.('chase');
      else if (c === 'Digit2') this.cb.onSetCamera?.('cockpit');
      else if (c === 'Digit3') this.cb.onSetCamera?.('landing');
      else if (c === 'KeyM') this.cb.onToggleHangar?.();
      else if (c === 'KeyP') this.cb.onTogglePause?.();
      else if (c === 'Space') this.cb.onAction?.();
      else if (c === 'KeyR' && e.shiftKey) this.cb.onRestart?.();
    }
    this.keys.add(c);
  }
  _m(e) {
    const r = this.el.getBoundingClientRect();
    this.mouseRoll = Math.max(-1, Math.min(1, (((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1) * 1.35));
    this.mousePitch = Math.max(-1, Math.min(1, (((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1) * 1.35));
  }
  sample(dt) {
    const k = this.keys;
    let tP = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
    let tR = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const tY = (k.has('KeyQ') ? 1 : 0) - (k.has('KeyE') ? 1 : 0);
    if (this.mouseActive && !tP && !tR) { tP = this.mousePitch; tR = this.mouseRoll; }
    if (k.has('ShiftLeft') || k.has('ShiftRight') || k.has('KeyR')) this.setThrottle(this.throttle + dt * 0.55);
    if (k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyF')) this.setThrottle(this.throttle - dt * 0.55);
    this.airbrake = k.has('KeyB');
    const rt = Math.min(1, dt * 11);
    this.pitch += (tP - this.pitch) * rt; this.roll += (tR - this.roll) * rt; this.yaw += (tY - this.yaw) * rt;
    return { pitch: this.pitch, roll: this.roll, yaw: this.yaw, throttle: this.throttle, airbrake: this.airbrake };
  }
  setThrottle(v) { this.throttle = Math.max(0, Math.min(1.05, v)); }
}
