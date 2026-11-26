// Fixed-timestep simulation runner decoupled from display refresh rate.

export class FixedStepLoop {
  constructor(stepFn, renderFn, fixedDt = 1 / 60) {
    this.stepFn = stepFn;
    this.renderFn = renderFn;
    this.fixedDt = fixedDt;
    this.maxAccum = fixedDt * 5;
    this.accumulator = 0;
    this.lastTimeMs = 0;
    this.running = false;
    this.paused = false;
    this.rafId = 0;
    this.tickCount = 0;
    this._onFrame = this._onFrame.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTimeMs = performance.now();
    this.rafId = requestAnimationFrame(this._onFrame);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  setPaused(flag) {
    this.paused = Boolean(flag);
  }

  stepFrames(count = 1) {
    const n = Math.max(1, Math.floor(count));
    for (let i = 0; i < n; i++) {
      this.stepFn(this.fixedDt);
      this.tickCount += 1;
    }
    this.renderFn(0);
  }

  _onFrame(nowMs) {
    if (!this.running) return;
    const rawDt = Math.min(0.1, Math.max(0, (nowMs - this.lastTimeMs) / 1000));
    this.lastTimeMs = nowMs;

    if (!this.paused) {
      this.accumulator = Math.min(this.maxAccum, this.accumulator + rawDt);
      while (this.accumulator >= this.fixedDt) {
        this.stepFn(this.fixedDt);
        this.accumulator -= this.fixedDt;
        this.tickCount += 1;
      }
    }

    this.renderFn(this.accumulator / this.fixedDt);
    this.rafId = requestAnimationFrame(this._onFrame);
  }
}
