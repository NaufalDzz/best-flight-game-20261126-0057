// Runway 27 touchdown grading, ground-roll braking, approach glidepath trace, and crash forensics.
export const RUNWAY_27 = { name: 'CALDERA FIELD RWY 27', centerX: 0, centerZ: 0, elevationM: 18, lengthM: 920, widthM: 52, thresholdX: 440, touchdownX: 310, endX: -460, headingDeg: 270, glideslopeDeg: 3.4, papiPos: { x: 325, y: 18.4, z: 36 } };

export class LandingCrashPhysics {
  constructor() { this.lastTouchdown = null; this.crashReport = null; this.wasAirborne = true; this.glideHistory = []; }
  reset() { this.lastTouchdown = null; this.crashReport = null; this.wasAirborne = true; this.glideHistory = []; }
  isOverRunway(x, z, m = 0) { return x <= RUNWAY_27.thresholdX + 20 + m && x >= RUNWAY_27.endX - m && Math.abs(z - RUNWAY_27.centerZ) <= RUNWAY_27.widthM * 0.5 + m; }
  recordApproachSample(a) {
    if (a.position.x > RUNWAY_27.endX && a.position.x < 1500 && Math.abs(a.position.z) < 240) {
      this.glideHistory.push({ x: a.position.x, agl: Math.max(0, a.position.y - RUNWAY_27.elevationM) });
      if (this.glideHistory.length > 90) this.glideHistory.shift();
    }
  }
  evaluateGroundContact(a, sys, gY, done) {
    const wOff = a.gearDown ? 1.85 : 1.05, clr = a.position.y - (gY + wOff);
    if (clr > 0.15) { if (clr > 3) this.wasAirborne = true; a.onGround = false; return null; }
    const onR = this.isOverRunway(a.position.x, a.position.z, 2), sk = Math.round(a.vsiFpm), aR = Math.abs(a.rollDeg), cE = Math.abs(a.position.z - RUNWAY_27.centerZ);
    if (gY <= 0.25 && a.position.y <= 1.8) return this._crash('WATER_IMPACT', 'DITCHED IN CALDERA STRAIT', `Impacted water at ${Math.round(a.airspeedKts)} KT (${sk} FPM).`, a, sys, cE);
    if (!onR && (a.airspeedKts > 55 || Math.abs(sk) > 420 || aR > 18)) {
      return this._crash(a.stalling ? 'STALL_TERRAIN' : 'TERRAIN_CFIT', a.stalling ? 'STALL WING-DROP IMPACT' : 'OFF-RUNWAY TERRAIN IMPACT', `Struck terrain at ${Math.round(a.airspeedKts)} KT (${sk} FPM).`, a, sys, cE);
    }
    if (this.wasAirborne && onR) {
      this.wasAirborne = false;
      if (!a.gearDown) { sys.applyDamage(60, 'gear', 'Belly landing'); return this._crash('GEAR_UP_BELLY', 'GEAR-UP BELLY IMPACT ON RWY 27', `Touched down at ${Math.round(a.airspeedKts)} KT with gear retracted.`, a, sys, cE); }
      if (Math.abs(sk) > 780 || aR > 22 || a.pitchDeg < -11) { sys.applyDamage(72, 'gear', `Hard sink ${sk} FPM`); return this._crash('HARD_IMPACT', 'MAIN GEAR COLLAPSE — EXCESS SINK', `Hit RWY 27 at ${sk} FPM (${aR.toFixed(1)}° bank).`, a, sys, cE); }
      let rating = 'BUTTER LANDING', grade = 'S', bonusPts = 650;
      if (Math.abs(sk) > 420 || cE > 14) { rating = 'FIRM TOUCHDOWN'; grade = 'B'; bonusPts = 220; sys.applyDamage(12, 'gear', 'Firm touchdown'); }
      else if (Math.abs(sk) > 240 || cE > 6.5) { rating = 'SOLID LANDING'; grade = 'A'; bonusPts = 420; }
      this.lastTouchdown = { rating, grade, bonusPts, sinkRateFpm: sk, centerlineErrM: Number(cE.toFixed(1)), airspeedKts: Math.round(a.airspeedKts), flapsDeg: a.flapsDeg, gearDown: a.gearDown, rollDeg: Number(a.rollDeg.toFixed(1)), missionDone: done };
    }
    a.position.y = gY + wOff; if (a.velocity.y < 0) a.velocity.y = 0; a.onGround = true;
    if (a.throttle < 0.25 || a.airbrake) { const d = a.airbrake ? 0.955 : 0.984; a.velocity.x *= d; a.velocity.z *= d; }
    if (this.lastTouchdown && onR && a.airspeedKts < 28 && done) return { kind: 'landed', touchdown: this.lastTouchdown };
    return null;
  }
  _crash(code, title, detail, a, sys, cE) {
    this.crashReport = { causeCode: code, title, detail, sinkRateFpm: Math.round(a.vsiFpm), airspeedKts: Math.round(a.airspeedKts), aoaDeg: Number(a.aoaDeg.toFixed(1)), rollDeg: Number(a.rollDeg.toFixed(1)), gearDown: a.gearDown, fuelPct: Math.round(sys.fuelPct), airframePct: Math.round(sys.airframePct), centerlineErrM: Number(cE.toFixed(1)) };
    return { kind: 'crashed', crash: this.crashReport };
  }
}
