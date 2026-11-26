// Smooth pilot-first camera rig: lag-free chase, 3D cockpit interior, flare landing cam, and hangar orbit.

import * as THREE from 'three';

export class FlightCameraRig {
  constructor(camera) {
    this.camera = camera;
    this.mode = 'chase'; // 'chase' | 'cockpit' | 'landing' | 'hangar'
    this.smoothPos = new THREE.Vector3();
    this.smoothLook = new THREE.Vector3();
    this.initialized = false;
    this.hangarAngle = 0.62;

    this._fwd = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();
    this._desiredPos = new THREE.Vector3();
    this._desiredLook = new THREE.Vector3();
  }

  setMode(mode) {
    this.mode = mode;
    this.initialized = false;
  }

  cycleMode() {
    const order = ['chase', 'cockpit', 'landing'];
    const idx = order.indexOf(this.mode);
    this.setMode(order[(idx + 1) % order.length]);
    return this.mode;
  }

  update(dt, aero, time, snap = false) {
    this._fwd.set(0, 0, -1).applyQuaternion(aero.quaternion).normalize();
    this._right.set(1, 0, 0).applyQuaternion(aero.quaternion).normalize();
    this._up.set(0, 1, 0).applyQuaternion(aero.quaternion).normalize();

    if (this.mode === 'cockpit') {
      // Exact pilot eye point inside the 3D cockpit: Runway 27 + PAPI in upper windshield, ALL 4 lit gauges + annunciators below!
      this._desiredPos
        .copy(aero.position)
        .addScaledVector(this._up, 1.04)
        .addScaledVector(this._fwd, 0.22);
      this._desiredLook
        .copy(this._desiredPos)
        .addScaledVector(this._fwd, 120)
        .addScaledVector(this._up, -20.5);

      this.camera.position.copy(this._desiredPos);
      this.camera.up.copy(this._up);
      this.camera.lookAt(this._desiredLook);
      this.camera.fov = 66;
      this.camera.updateProjectionMatrix();
      return;
    }

    if (this.mode === 'hangar') {
      if (!snap) this.hangarAngle += dt * 0.14;
      const dist = 14.8;
      this._desiredPos.set(
        aero.position.x + Math.cos(this.hangarAngle) * dist,
        aero.position.y + 3.2,
        aero.position.z + Math.sin(this.hangarAngle) * dist,
      );
      // Frame the gleaming SW-9 Shearwater squarely in the open upper 42% above the bottom-docked briefing panel
      this._desiredLook.set(aero.position.x, aero.position.y - 2.9, aero.position.z);
      this.camera.position.copy(this._desiredPos);
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(this._desiredLook);
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
      return;
    }

    if (this.mode === 'landing') {
      // Quartering runway rollout camera framing the full aircraft + tire smoke + runway markings squarely in the LEFT half!
      this._desiredPos
        .copy(aero.position)
        .addScaledVector(this._fwd, -17.5)
        .addScaledVector(this._right, -8.5)
        .add(new THREE.Vector3(0, 4.2, 0));
      this._desiredLook
        .copy(aero.position)
        .addScaledVector(this._fwd, 4.5)
        .addScaledVector(this._right, 6.2)
        .add(new THREE.Vector3(0, 0.4, 0));
    } else {
      // Dynamic horizon-stabilized chase camera with subtle 3/4 sculptural angle showing swept wings & canyon ahead
      this._desiredPos
        .copy(aero.position)
        .addScaledVector(this._fwd, -15.6)
        .add(new THREE.Vector3(0, 4.1, 0))
        .addScaledVector(this._right, -aero.rollDeg * 0.08 + 1.8);
      this._desiredLook
        .copy(aero.position)
        .addScaledVector(this._fwd, 40)
        .add(new THREE.Vector3(0, 1.0, 0));
    }

    // Mild aerodynamic stall buffet shake
    if (aero.stallWarning && !snap) {
      const mag = aero.stalling ? 0.24 : 0.09;
      this._desiredPos.x += Math.sin(time * 38) * mag;
      this._desiredPos.y += Math.cos(time * 43) * mag;
    }

    if (!this.initialized || snap) {
      this.smoothPos.copy(this._desiredPos);
      this.smoothLook.copy(this._desiredLook);
      this.initialized = true;
    } else {
      const posRate = Math.min(1, dt * 11.5);
      const lookRate = Math.min(1, dt * 14.0);
      this.smoothPos.lerp(this._desiredPos, posRate);
      this.smoothLook.lerp(this._desiredLook, lookRate);
    }

    this.camera.position.copy(this.smoothPos);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(this.smoothLook);

    const targetFov = 58 + Math.max(0, Math.min(12, (aero.airspeedKts - 110) * 0.09));
    this.camera.fov += (targetFov - this.camera.fov) * (snap ? 1 : Math.min(1, dt * 6));
    this.camera.updateProjectionMatrix();
  }
}
