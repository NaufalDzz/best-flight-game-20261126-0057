// 6-DOF aerodynamics with AoA lift/drag polar, stall buffet, corner-speed energy discipline & ground roll.

import * as THREE from 'three';

const METERS_TO_FEET = 3.28084;
const MPS_TO_KNOTS = 1.94384;
const RAD_TO_DEG = 180 / Math.PI;
const GRAVITY = 9.81;

export class AerodynamicsModel {
  constructor() {
    this.position = new THREE.Vector3(0, 19.6, 0);
    this.velocity = new THREE.Vector3(-55, 0, 0);
    this.quaternion = new THREE.Quaternion();
    this.angularVel = new THREE.Vector3();

    // Aircraft configuration
    this.throttle = 0.75;
    this.flapsDeg = 0; // 0, 10, 25
    this.gearDown = false;
    this.airbrake = false;
    this.onGround = false;

    // Aerodynamic telemetry exposed to HUD, audio, and systems
    this.airspeedMps = 75;
    this.airspeedKts = 146;
    this.altitudeM = 120;
    this.altitudeFt = 394;
    this.aglM = 80;
    this.vsiFpm = 0;
    this.headingDeg = 270;
    this.pitchDeg = 0;
    this.rollDeg = 0;
    this.aoaDeg = 3.2;
    this.gLoad = 1.0;
    this.maxGLoad = 1.0;
    this.energyRateKts = 0;
    this.stallWarning = false;
    this.stalling = false;
    this.turnEfficiency = 'OPTIMAL CORNER';
    this.controlAuthority = 1.0;
    this.propRpm = 2250;

    // Scratch vectors to avoid per-frame allocations
    this._fwd = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();
    this._airVel = new THREE.Vector3();
    this._force = new THREE.Vector3();
    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._dq = new THREE.Quaternion();
    this._axis = new THREE.Vector3();
    this._prevSpeedKts = 146;
  }

  reset(pose) {
    this.position.set(pose.x, pose.y, pose.z);
    const yawRad = pose.yawRad ?? Math.PI / 2;
    const pitchRad = pose.pitchRad ?? 0;
    const rollRad = pose.rollRad ?? 0;
    this._euler.set(pitchRad, yawRad, rollRad, 'YXZ');
    this.quaternion.setFromEuler(this._euler);
    this.angularVel.set(0, 0, 0);

    const speedMps = (pose.speedKts ?? 145) / MPS_TO_KNOTS;
    this._fwd.set(0, 0, -1).applyQuaternion(this.quaternion);
    this.velocity.copy(this._fwd).multiplyScalar(speedMps);
    if (pose.vy !== undefined) this.velocity.y = pose.vy;

    this.throttle = pose.throttle ?? 0.72;
    this.flapsDeg = pose.flapsDeg ?? 0;
    this.gearDown = Boolean(pose.gearDown);
    this.airbrake = Boolean(pose.airbrake);
    this.onGround = Boolean(pose.onGround);
    this.maxGLoad = 1.0;
    this._prevSpeedKts = pose.speedKts ?? 145;
    this._refreshDerived(pose.groundY ?? 0, 1 / 60);
  }

  step(dt, input, env, systems) {
    this.throttle = systems.hasFuel() ? input.throttle : 0;
    this.airbrake = input.airbrake;

    // Aircraft basis vectors in world space
    this._fwd.set(0, 0, -1).applyQuaternion(this.quaternion).normalize();
    this._right.set(1, 0, 0).applyQuaternion(this.quaternion).normalize();
    this._up.set(0, 1, 0).applyQuaternion(this.quaternion).normalize();

    // Relative airflow including crosswind & ridge gust
    const wind = env.windVec;
    this._airVel.copy(this.velocity).sub(wind);
    const speed = Math.max(0.1, this._airVel.length());
    const fwdSpeed = Math.max(0.1, this._airVel.dot(this._fwd));
    const upAirSpeed = this._airVel.dot(this._up);
    const sideAirSpeed = this._airVel.dot(this._right);

    // Angle of attack in degrees
    const aoaRad = Math.atan2(-upAirSpeed, Math.max(4, fwdSpeed));
    this.aoaDeg = Math.max(-25, Math.min(35, aoaRad * RAD_TO_DEG));

    // Stall envelope lowers with flaps deployed
    const stallAoa = this.flapsDeg >= 20 ? 18.0 : this.flapsDeg >= 10 ? 16.5 : 15.0;
    const minFlightKts = this.flapsDeg >= 20 ? 48 : this.flapsDeg >= 10 ? 54 : 62;
    const iasKts = speed * MPS_TO_KNOTS;

    this.stalling = !this.onGround && (this.aoaDeg > stallAoa || iasKts < minFlightKts);
    this.stallWarning = !this.onGround && (this.aoaDeg > stallAoa - 2.6 || iasKts < minFlightKts + 8);

    // Control effectiveness scales smoothly across airspeed (always responsive, softer near stall)
    const qNorm = Math.min(1.45, Math.max(0.28, (iasKts - 22) / 95));
    this.controlAuthority = qNorm * (this.stalling ? 0.55 : 1.0) * systems.getControlFactor();

    // Loadout mass factor (heavier fuel load slightly slows pitch/roll & climb)
    const massKg = systems.getTotalMassKg();
    const massRatio = massKg / 1450;

    // Angular rate targets
    const pitchCmd = input.pitch * 1.48 * this.controlAuthority / massRatio;
    const rollCmd = -input.roll * 2.35 * this.controlAuthority / massRatio + systems.getRollBias();
    const yawCmd = input.yaw * 0.92 * this.controlAuthority - sideAirSpeed * 0.008;

    // Coordinated turn assist + aerodynamic damping
    const bankAutoYaw = Math.sin(this.rollDeg / RAD_TO_DEG) * 0.24 * Math.min(1, iasKts / 90);
    const stallDropPitch = this.stalling ? -0.45 : 0;
    const stallWingDrop = this.stalling ? Math.sin(env.time * 9.5) * 0.55 : 0;

    const angDamp = Math.min(1, dt * 6.5);
    this.angularVel.x += (pitchCmd + stallDropPitch - this.angularVel.x) * angDamp;
    this.angularVel.z += (rollCmd + stallWingDrop - this.angularVel.z) * angDamp;
    this.angularVel.y += (yawCmd + bankAutoYaw - this.angularVel.y) * angDamp;

    if (this.onGround) {
      // On runway: steer with rudder/ailerons, pitch nose gently for rotation
      this.angularVel.z *= 0.6;
      const groundSteer = (input.yaw - input.roll * 0.45) * Math.min(1, iasKts / 35) * 0.85;
      this.angularVel.y += (groundSteer - this.angularVel.y) * Math.min(1, dt * 8);
      if (iasKts < 48 && this.angularVel.x > 0) this.angularVel.x *= 0.25;
    }

    // Apply local body rotations to quaternion
    this._applyLocalRotation(this._right, this.angularVel.x * dt);
    this._applyLocalRotation(this._up, this.angularVel.y * dt);
    this._applyLocalRotation(this._fwd, this.angularVel.z * dt);
    this.quaternion.normalize();

    // Recompute basis after rotation
    this._fwd.set(0, 0, -1).applyQuaternion(this.quaternion).normalize();
    this._right.set(1, 0, 0).applyQuaternion(this.quaternion).normalize();
    this._up.set(0, 1, 0).applyQuaternion(this.quaternion).normalize();

    // Dynamic pressure with mild altitude density drop
    const rho = Math.max(0.55, 1.225 * Math.exp(-Math.max(0, this.position.y) / 8500));
    const q = 0.5 * rho * speed * speed;
    const wingArea = 16.4;

    // Lift coefficient (linear + flap camber + post-stall drop + ground effect)
    const flapCl = this.flapsDeg >= 20 ? 0.42 : this.flapsDeg >= 10 ? 0.22 : 0;
    let cl = 0.26 + 0.088 * this.aoaDeg + flapCl;
    if (this.aoaDeg > stallAoa) {
      const over = this.aoaDeg - stallAoa;
      cl = Math.max(0.28, (0.26 + 0.088 * stallAoa + flapCl) - over * 0.09);
    }
    const groundY = env.getGroundHeight(this.position.x, this.position.z);
    const agl = Math.max(0, this.position.y - groundY);
    const groundEffect = agl < 14 ? 1 + 0.22 * (1 - agl / 14) : 1.0;

    const liftMag = q * wingArea * cl * groundEffect;

    // Drag polar: parasitic + flaps + gear + airbrake + induced drag (penalizes excessive G-pull!)
    const cd0 = 0.025 + (this.flapsDeg * 0.0024) + (this.gearDown ? 0.024 : 0) + (this.airbrake ? 0.072 : 0);
    const cdInduced = (cl * cl) / (Math.PI * 7.4 * 0.82);
    const dragMag = q * wingArea * (cd0 + cdInduced);

    // Thrust (turborated prop-fan, degrades slightly with altitude and engine damage)
    const maxThrustN = 10400 * systems.getEngineFactor() * (0.72 + 0.28 * (rho / 1.225));
    const thrustMag = this.throttle * maxThrustN;

    // Sum world forces
    this._force.set(0, -massKg * GRAVITY, 0);
    this._force.addScaledVector(this._fwd, thrustMag);
    this._force.addScaledVector(this._up, liftMag);
    if (speed > 0.5) {
      this._force.addScaledVector(this._airVel, -dragMag / speed);
    }
    // Lateral weathervane keel restoring force
    this._force.addScaledVector(this._right, -sideAirSpeed * rho * wingArea * 0.28 * Math.max(12, speed) * 0.05);

    // Integrate velocity & position
    this.velocity.addScaledVector(this._force, dt / massKg);

    // Soft aerodynamic alignment so aircraft tracks cleanly without mushy drift
    if (!this.onGround && !this.stalling && iasKts > 60) {
      const align = Math.min(1, dt * 1.45);
      const speedNow = this.velocity.length();
      const targetVx = this._fwd.x * speedNow;
      const targetVz = this._fwd.z * speedNow;
      this.velocity.x += (targetVx - this.velocity.x) * align * 0.55;
      this.velocity.z += (targetVz - this.velocity.z) * align * 0.55;
    }

    // Clamp max dive speed to realistic Vne (~245 KT)
    const maxMps = 126;
    if (this.velocity.lengthSq() > maxMps * maxMps) {
      this.velocity.setLength(maxMps);
    }

    this.position.addScaledVector(this.velocity, dt);

    // Compute G-load from lift vs weight
    const rawG = liftMag / (massKg * GRAVITY);
    this.gLoad += (Math.max(-2.0, Math.min(7.5, rawG)) - this.gLoad) * Math.min(1, dt * 9);
    if (this.gLoad > this.maxGLoad) this.maxGLoad = this.gLoad;

    // Propeller RPM response
    const targetRpm = 900 + this.throttle * 1950 + Math.min(250, iasKts * 1.1);
    this.propRpm += (targetRpm - this.propRpm) * Math.min(1, dt * 5);

    this._refreshDerived(groundY, dt);
  }

  _applyLocalRotation(axis, angle) {
    if (Math.abs(angle) < 1e-6) return;
    this._dq.setFromAxisAngle(axis, angle);
    this.quaternion.premultiply(this._dq);
  }

  _refreshDerived(groundY, dt) {
    this._fwd.set(0, 0, -1).applyQuaternion(this.quaternion).normalize();
    this._euler.setFromQuaternion(this.quaternion, 'YXZ');

    this.airspeedMps = this.velocity.length();
    this.airspeedKts = this.airspeedMps * MPS_TO_KNOTS;
    this.altitudeM = Math.max(0, this.position.y);
    this.altitudeFt = this.altitudeM * METERS_TO_FEET;
    this.aglM = Math.max(0, this.position.y - groundY);
    this.vsiFpm = this.velocity.y * METERS_TO_FEET * 60;
    this.headingDeg = ((Math.atan2(this._fwd.x, -this._fwd.z) * RAD_TO_DEG) + 360) % 360;
    this.pitchDeg = this._euler.x * RAD_TO_DEG;
    this.rollDeg = -this._euler.z * RAD_TO_DEG;

    const rawRate = (this.airspeedKts - this._prevSpeedKts) / Math.max(1e-3, dt);
    this.energyRateKts += (Math.max(-25, Math.min(25, rawRate)) - this.energyRateKts) * 0.14;
    this._prevSpeedKts = this.airspeedKts;

    if (this.onGround) {
      this.turnEfficiency = this.airspeedKts < 8 ? 'TAXI / HOLD' : 'GROUND ROLL';
    } else if (this.stalling) {
      this.turnEfficiency = 'STALL BUFFET';
    } else if (this.stallWarning) {
      this.turnEfficiency = 'LOW ENERGY';
    } else if (this.gLoad > 4.2 && this.energyRateKts < -4) {
      this.turnEfficiency = 'HIGH BLEED';
    } else if (this.airspeedKts >= 132 && this.airspeedKts <= 182 && Math.abs(this.aoaDeg) <= 10.5) {
      this.turnEfficiency = 'OPTIMAL CORNER';
    } else if (this.airspeedKts > 195) {
      this.turnEfficiency = 'HIGH SPEED';
    } else {
      this.turnEfficiency = 'STABLE CRUISE';
    }
  }
}
