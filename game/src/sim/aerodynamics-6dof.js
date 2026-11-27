// 6-DOF flight dynamics engine: AoA lift/drag polar, corner-speed energy discipline, ground roll & control authority.
import * as THREE from 'three';
import { computeStallBuffet, computeStallEnvelope, evaluateLiftDragPolar } from './stall-ground-effect.js';

const M2FT = 3.28084, MPS2KT = 1.94384, R2D = 180 / Math.PI, G = 9.81;

export class AerodynamicsModel {
  constructor() {
    this.position = new THREE.Vector3(0, 19.6, 0);
    this.velocity = new THREE.Vector3(-55, 0, 0);
    this.quaternion = new THREE.Quaternion();
    this.angularVel = new THREE.Vector3();
    this.throttle = 0.75; this.flapsDeg = 0; this.gearDown = false; this.airbrake = false; this.onGround = false;
    this.airspeedMps = 75; this.airspeedKts = 146; this.altitudeM = 120; this.altitudeFt = 394; this.aglM = 80;
    this.vsiFpm = 0; this.headingDeg = 270; this.pitchDeg = 0; this.rollDeg = 0; this.aoaDeg = 3.2;
    this.gLoad = 1; this.maxGLoad = 1; this.energyRateKts = 0; this.stallWarning = false; this.stalling = false;
    this.turnEfficiency = 'OPTIMAL CORNER'; this.controlAuthority = 1; this.propRpm = 2250;
    this._f = new THREE.Vector3(); this._r = new THREE.Vector3(); this._u = new THREE.Vector3();
    this._av = new THREE.Vector3(); this._fc = new THREE.Vector3(); this._eu = new THREE.Euler(0, 0, 0, 'YXZ');
    this._dq = new THREE.Quaternion(); this._prevKt = 146;
  }

  reset(p) {
    this.position.set(p.x, p.y, p.z);
    this._eu.set(p.pitchRad ?? 0, p.yawRad ?? Math.PI / 2, p.rollRad ?? 0, 'YXZ');
    this.quaternion.setFromEuler(this._eu); this.angularVel.set(0, 0, 0);
    this._f.set(0, 0, -1).applyQuaternion(this.quaternion);
    this.velocity.copy(this._f).multiplyScalar((p.speedKts ?? 145) / MPS2KT);
    if (p.vy !== undefined) this.velocity.y = p.vy;
    this.throttle = p.throttle ?? 0.72; this.flapsDeg = p.flapsDeg ?? 0;
    this.gearDown = Boolean(p.gearDown); this.airbrake = Boolean(p.airbrake); this.onGround = Boolean(p.onGround);
    this.maxGLoad = 1; this._prevKt = p.speedKts ?? 145;
    this._refresh(p.groundY ?? 0, 1 / 60);
  }

  step(dt, inp, env, sys) {
    this.throttle = sys.hasFuel() && !sys.engineFlameout ? inp.throttle : 0;
    this.airbrake = inp.airbrake;
    this._f.set(0, 0, -1).applyQuaternion(this.quaternion).normalize();
    this._r.set(1, 0, 0).applyQuaternion(this.quaternion).normalize();
    this._u.set(0, 1, 0).applyQuaternion(this.quaternion).normalize();

    const wind = env.weather ? env.weather.sampleWind(this.position, env.time) : env.windVec;
    this._av.copy(this.velocity).sub(wind);
    const spd = Math.max(0.1, this._av.length()), fwdS = Math.max(0.1, this._av.dot(this._f));
    const upS = this._av.dot(this._u), sideS = this._av.dot(this._r);
    this.aoaDeg = Math.max(-25, Math.min(35, Math.atan2(-upS, Math.max(4, fwdS)) * R2D));

    const { stallAoa, minFlightKts } = computeStallEnvelope(this.flapsDeg);
    const ias = spd * MPS2KT;
    this.stalling = !this.onGround && (this.aoaDeg > stallAoa || ias < minFlightKts);
    this.stallWarning = !this.onGround && (this.aoaDeg > stallAoa - 2.6 || ias < minFlightKts + 8);
    this.controlAuthority = Math.min(1.45, Math.max(0.28, (ias - 22) / 95)) * (this.stalling ? 0.55 : 1) * sys.getControlFactor();

    const mass = sys.getTotalMassKg(), mR = mass / 1450;
    const pC = (inp.pitch * 1.48 * this.controlAuthority) / mR;
    const rC = (-inp.roll * 2.35 * this.controlAuthority) / mR + sys.getRollBias();
    const yC = inp.yaw * 0.92 * this.controlAuthority - sideS * 0.008;
    const bankY = Math.sin(this.rollDeg / R2D) * 0.24 * Math.min(1, ias / 90);
    const buf = computeStallBuffet(this.stalling, env.time, this.throttle, ias);
    const dmp = Math.min(1, dt * 6.5);
    this.angularVel.x += (pC + buf.pitchDrop - this.angularVel.x) * dmp;
    this.angularVel.z += (rC + buf.wingDrop - this.angularVel.z) * dmp;
    this.angularVel.y += (yC + bankY + buf.pFactorYaw - this.angularVel.y) * dmp;

    if (this.onGround) {
      this.angularVel.z *= 0.6;
      this.angularVel.y += ((inp.yaw - inp.roll * 0.45) * Math.min(1, ias / 35) * 0.85 - this.angularVel.y) * Math.min(1, dt * 8);
      if (ias < 48 && this.angularVel.x > 0) this.angularVel.x *= 0.25;
    }

    this._rot(this._r, this.angularVel.x * dt); this._rot(this._u, this.angularVel.y * dt); this._rot(this._f, this.angularVel.z * dt);
    this.quaternion.normalize();
    this._f.set(0, 0, -1).applyQuaternion(this.quaternion).normalize();
    this._r.set(1, 0, 0).applyQuaternion(this.quaternion).normalize();
    this._u.set(0, 1, 0).applyQuaternion(this.quaternion).normalize();

    const rho = Math.max(0.55, 1.225 * Math.exp(-Math.max(0, this.position.y) / 8500)), q = 0.5 * rho * spd * spd;
    const gY = env.getGroundHeight(this.position.x, this.position.z);
    const pol = evaluateLiftDragPolar(this.aoaDeg, this.flapsDeg, this.gearDown, this.airbrake, Math.max(0, this.position.y - gY));
    const lift = q * 16.4 * pol.cl * pol.groundEffect, drag = q * 16.4 * pol.cd;
    const thrust = this.throttle * 10400 * sys.getEngineFactor() * (0.72 + 0.28 * (rho / 1.225));

    this._fc.set(0, -mass * G, 0).addScaledVector(this._f, thrust).addScaledVector(this._u, lift);
    if (spd > 0.5) this._fc.addScaledVector(this._av, -drag / spd);
    this._fc.addScaledVector(this._r, -sideS * rho * 16.4 * 0.28 * Math.max(12, spd) * 0.05);
    this.velocity.addScaledVector(this._fc, dt / mass);

    if (!this.onGround && !this.stalling && ias > 60) {
      const a = Math.min(1, dt * 1.45) * 0.55, sN = this.velocity.length();
      this.velocity.x += (this._f.x * sN - this.velocity.x) * a;
      this.velocity.z += (this._f.z * sN - this.velocity.z) * a;
    }
    if (this.velocity.lengthSq() > 15876) this.velocity.setLength(126);
    this.position.addScaledVector(this.velocity, dt);

    this.gLoad += (Math.max(-2, Math.min(7.5, lift / (mass * G))) - this.gLoad) * Math.min(1, dt * 9);
    if (this.gLoad > this.maxGLoad) this.maxGLoad = this.gLoad;
    const tRpm = sys.engineFlameout ? Math.min(620, ias * 4) : 900 + this.throttle * 1950 + Math.min(250, ias * 1.1);
    this.propRpm += (tRpm - this.propRpm) * Math.min(1, dt * 5);
    this._refresh(gY, dt);
  }

  _rot(ax, ang) { if (Math.abs(ang) >= 1e-6) { this._dq.setFromAxisAngle(ax, ang); this.quaternion.premultiply(this._dq); } }

  _refresh(gY, dt) {
    this._f.set(0, 0, -1).applyQuaternion(this.quaternion).normalize();
    this._eu.setFromQuaternion(this.quaternion, 'YXZ');
    this.airspeedMps = this.velocity.length(); this.airspeedKts = this.airspeedMps * MPS2KT;
    this.altitudeM = Math.max(0, this.position.y); this.altitudeFt = this.altitudeM * M2FT;
    this.aglM = Math.max(0, this.position.y - gY); this.vsiFpm = this.velocity.y * M2FT * 60;
    this.headingDeg = ((Math.atan2(this._f.x, -this._f.z) * R2D) + 360) % 360;
    this.pitchDeg = this._eu.x * R2D; this.rollDeg = -this._eu.z * R2D;
    this.energyRateKts += (Math.max(-25, Math.min(25, (this.airspeedKts - this._prevKt) / Math.max(1e-3, dt))) - this.energyRateKts) * 0.14;
    this._prevKt = this.airspeedKts;
    this.turnEfficiency = this.onGround ? (this.airspeedKts < 8 ? 'TAXI / HOLD' : 'GROUND ROLL')
      : this.stalling ? 'STALL BUFFET' : this.stallWarning ? 'LOW ENERGY'
      : (this.gLoad > 4.2 && this.energyRateKts < -4) ? 'HIGH BLEED'
      : (this.airspeedKts >= 132 && this.airspeedKts <= 182 && Math.abs(this.aoaDeg) <= 10.5) ? 'OPTIMAL CORNER'
      : this.airspeedKts > 195 ? 'HIGH SPEED' : 'STABLE CRUISE';
  }
}
