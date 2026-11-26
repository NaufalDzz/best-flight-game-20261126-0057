// Keyboard + mouse flight controls with smooth axis shaping and discrete cockpit toggles.

export class FlightInputController {
  constructor(targetElement, callbacks = {}) {
    this.el = targetElement;
    this.callbacks = callbacks;
    this.keys = new Set();

    // Continuous axes in [-1, 1]
    this.pitch = 0;
    this.roll = 0;
    this.yaw = 0;
    this.throttle = 0.72;
    this.airbrake = false;

    // Optional drag-yoke mouse steering
    this.mouseActive = false;
    this.mouseRoll = 0;
    this.mousePitch = 0;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onWheel = this._onWheel.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.el.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this.el.addEventListener('wheel', this._onWheel, { passive: false });
  }

  _onKeyDown(ev) {
    const code = ev.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      ev.preventDefault();
    }
    if (!ev.repeat) {
      if (code === 'KeyG' && this.callbacks.onToggleGear) this.callbacks.onToggleGear();
      if (code === 'KeyV' && this.callbacks.onCycleFlaps) this.callbacks.onCycleFlaps();
      if (code === 'KeyC' && this.callbacks.onCycleCamera) this.callbacks.onCycleCamera();
      if (code === 'Digit1' && this.callbacks.onSetCamera) this.callbacks.onSetCamera('chase');
      if (code === 'Digit2' && this.callbacks.onSetCamera) this.callbacks.onSetCamera('cockpit');
      if (code === 'Digit3' && this.callbacks.onSetCamera) this.callbacks.onSetCamera('landing');
      if (code === 'KeyM' && this.callbacks.onToggleHangar) this.callbacks.onToggleHangar();
      if (code === 'KeyP' && this.callbacks.onTogglePause) this.callbacks.onTogglePause();
      if (code === 'Space' && this.callbacks.onAction) this.callbacks.onAction();
      if (code === 'KeyR' && ev.shiftKey && this.callbacks.onRestart) this.callbacks.onRestart();
    }
    this.keys.add(code);
  }

  _onKeyUp(ev) {
    this.keys.delete(ev.code);
  }

  _onPointerDown(ev) {
    if (ev.button !== 0) return;
    this.mouseActive = true;
    this._updateMouseAxes(ev);
    if (this.callbacks.onFirstInteraction) this.callbacks.onFirstInteraction();
  }

  _onPointerMove(ev) {
    if (!this.mouseActive) return;
    this._updateMouseAxes(ev);
  }

  _onPointerUp() {
    this.mouseActive = false;
    this.mouseRoll = 0;
    this.mousePitch = 0;
  }

  _onWheel(ev) {
    ev.preventDefault();
    const delta = ev.deltaY < 0 ? 0.05 : -0.05;
    this.throttle = Math.max(0, Math.min(1.05, this.throttle + delta));
  }

  _updateMouseAxes(ev) {
    const rect = this.el.getBoundingClientRect();
    const nx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    this.mouseRoll = Math.max(-1, Math.min(1, nx * 1.35));
    this.mousePitch = Math.max(-1, Math.min(1, ny * 1.35));
  }

  sample(dt) {
    let targetPitch = 0;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) targetPitch += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) targetPitch -= 1;

    let targetRoll = 0;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) targetRoll += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) targetRoll -= 1;

    let targetYaw = 0;
    if (this.keys.has('KeyQ')) targetYaw += 1;
    if (this.keys.has('KeyE')) targetYaw -= 1;

    if (this.mouseActive && targetPitch === 0 && targetRoll === 0) {
      targetPitch = this.mousePitch;
      targetRoll = this.mouseRoll;
    }

    if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyR')) {
      this.throttle = Math.min(1.05, this.throttle + dt * 0.55);
    }
    if (this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyF')) {
      this.throttle = Math.max(0, this.throttle - dt * 0.55);
    }

    this.airbrake = this.keys.has('KeyB');

    const rate = Math.min(1, dt * 11);
    this.pitch += (targetPitch - this.pitch) * rate;
    this.roll += (targetRoll - this.roll) * rate;
    this.yaw += (targetYaw - this.yaw) * rate;

    return {
      pitch: this.pitch,
      roll: this.roll,
      yaw: this.yaw,
      throttle: this.throttle,
      airbrake: this.airbrake,
    };
  }

  setThrottle(val) {
    this.throttle = Math.max(0, Math.min(1.05, val));
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.el.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.el.removeEventListener('wheel', this._onWheel);
  }
}
