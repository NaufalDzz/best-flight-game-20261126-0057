// Smooth pilot-first camera rig: heroic 3/4 canyon chase, lit 3D cockpit, wildfire drop action, rollout flare & hangar orbit.

import * as THREE from 'three';

export class FlightCameraRig {
  constructor(camera) {
    this.camera = camera;
    this.mode = 'chase';
    this.smoothPos = new THREE.Vector3();
    this.smoothLook = new THREE.Vector3();
    this.initialized = false;
    this.hangarAngle = 1.62;
    this._fwd = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();
    this._desiredPos = new THREE.Vector3();
    this._desiredLook = new THREE.Vector3();
  }

  setMode(mode) { this.mode = mode; this.initialized = false; }

  cycleMode() {
    const order = ['chase', 'cockpit', 'landing'];
    this.setMode(order[(order.indexOf(this.mode) + 1) % order.length]);
    return this.mode;
  }

  update(dt, aero, time, snap = false) {
    this._fwd.set(0, 0, -1).applyQuaternion(aero.quaternion).normalize();
    this._right.set(1, 0, 0).applyQuaternion(aero.quaternion).normalize();
    this._up.set(0, 1, 0).applyQuaternion(aero.quaternion).normalize();

    if (this.mode === 'cockpit') {
      this._desiredPos.copy(aero.position).addScaledVector(this._up, 1.03).addScaledVector(this._fwd, 0.24);
      this._desiredLook.copy(this._desiredPos).addScaledVector(this._fwd, 120).addScaledVector(this._up, -21.5);
      this.camera.position.copy(this._desiredPos); this.camera.up.copy(this._up); this.camera.lookAt(this._desiredLook);
      this.camera.fov = 66; this.camera.updateProjectionMatrix();
      return;
    }

    if (this.mode === 'hangar') {
      if (!snap) this.hangarAngle += dt * 0.12;
      this._desiredPos.set(aero.position.x + Math.cos(this.hangarAngle) * 13.8, aero.position.y + 2.6, aero.position.z + Math.sin(this.hangarAngle) * 13.8);
      this._desiredLook.set(aero.position.x, aero.position.y - 2.1, aero.position.z);
      this.camera.position.copy(this._desiredPos); this.camera.up.set(0, 1, 0); this.camera.lookAt(this._desiredLook);
      this.camera.fov = 48; this.camera.updateProjectionMatrix();
      return;
    }

    if (this.mode === 'landing') {
      this._desiredPos.copy(aero.position).addScaledVector(this._fwd, -16.2).addScaledVector(this._right, -13.8).add(new THREE.Vector3(0, 3.2, 0));
      this._desiredLook.copy(aero.position).addScaledVector(this._fwd, 1.5).addScaledVector(this._right, 10.6).add(new THREE.Vector3(0, 0.7, 0));
    } else if (this.mode === 'wildfire') {
      this._desiredPos.copy(aero.position).addScaledVector(this._fwd, -15.5).addScaledVector(this._right, 26.5).add(new THREE.Vector3(0, 4.0, 0));
      this._desiredLook.copy(aero.position).addScaledVector(this._fwd, -1.0).addScaledVector(this._right, -4.5).add(new THREE.Vector3(0, -6.5, 0));
    } else {
      const bankShift = Math.max(-3.6, Math.min(3.6, -aero.rollDeg * 0.08));
      this._desiredPos.copy(aero.position).addScaledVector(this._fwd, -14.4).add(new THREE.Vector3(0, 3.2, 0)).addScaledVector(this._right, bankShift + 4.4);
      this._desiredLook.copy(aero.position).addScaledVector(this._fwd, 46).addScaledVector(this._right, 4.2).add(new THREE.Vector3(0, 1.4, 0));
    }

    if (aero.stallWarning && !snap) {
      const mag = aero.stalling ? 0.24 : 0.09;
      this._desiredPos.x += Math.sin(time * 38) * mag;
      this._desiredPos.y += Math.cos(time * 43) * mag;
    }

    if (!this.initialized || snap) {
      this.smoothPos.copy(this._desiredPos); this.smoothLook.copy(this._desiredLook); this.initialized = true;
    } else {
      this.smoothPos.lerp(this._desiredPos, Math.min(1, dt * 11.5));
      this.smoothLook.lerp(this._desiredLook, Math.min(1, dt * 14.0));
    }

    this.camera.position.copy(this.smoothPos); this.camera.up.set(0, 1, 0); this.camera.lookAt(this.smoothLook);
    const targetFov = 58 + Math.max(0, Math.min(11, (aero.airspeedKts - 115) * 0.08));
    this.camera.fov += (targetFov - this.camera.fov) * (snap ? 1 : Math.min(1, dt * 6));
    this.camera.updateProjectionMatrix();
  }
}
