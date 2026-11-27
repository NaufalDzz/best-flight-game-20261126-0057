// Dynamic atmospheric wind field: steady crosswind, canyon gusts, stormbreak wind shear & wildfire thermals.

import * as THREE from 'three';

export class WeatherWindShear {
  constructor() {
    this.baseWind = new THREE.Vector3(-2.4, 0, 1.4);
    this.gustIntensity = 0.25;
    this.thermalActive = false;
    this._sampleOut = new THREE.Vector3();
    this.lastShearKts = 0;
  }

  configure(mission) {
    this.baseWind.copy(mission.windVec);
    this.gustIntensity = mission.skyTheme === 'dusk-squall' ? 1.15 : mission.goalType === 'wildfire' ? 0.85 : 0.35;
    this.thermalActive = mission.goalType === 'wildfire';
  }

  sampleWind(pos, time) {
    const gustX = Math.sin(time * 0.85 + pos.x * 0.004) * 1.4 * this.gustIntensity;
    const gustZ = Math.cos(time * 1.12 + pos.z * 0.004) * 1.6 * this.gustIntensity;
    let updraft = Math.sin(time * 0.7 + pos.x * 0.003 - pos.z * 0.003) * 0.45 * this.gustIntensity;
    if (this.thermalActive && pos.y < 210) {
      updraft += (0.85 + 0.55 * Math.sin(time * 2.1 + pos.x * 0.01));
    }
    this._sampleOut.set(this.baseWind.x + gustX, updraft, this.baseWind.z + gustZ);
    this.lastShearKts = Math.hypot(gustX, gustZ, updraft) * 1.94384;
    return this._sampleOut;
  }
}
