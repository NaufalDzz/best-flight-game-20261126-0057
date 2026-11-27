// Runway 27 ILS localizer & 3.4-degree glideslope guidance plus live 4-lamp PAPI calculation.

import { RUNWAY_27 } from '../sim/landing-crash-physics.js';

export class IlsPapiGuidance {
  constructor() {
    this.ilsActive = false;
    this.localizerDots = 0;
    this.glideslopeDots = 0;
    this.papiLamps = ['white', 'white', 'red', 'red'];
    this.papiSummary = 'ON SLOPE';
    this.distanceToThresholdNm = 1.0;
  }

  update(aero) {
    const dxToTd = aero.position.x - RUNWAY_27.touchdownX;
    const dz = aero.position.z - RUNWAY_27.centerZ;
    this.distanceToThresholdNm = Math.hypot(aero.position.x - RUNWAY_27.thresholdX, dz) / 1852;

    const headingErr = Math.abs((((aero.headingDeg - RUNWAY_27.headingDeg) + 540) % 360) - 180);
    this.ilsActive = dxToTd > -450 && dxToTd < 4200 && Math.abs(dz) < 950 && headingErr < 65;

    const maxLat = Math.max(26, Math.abs(dxToTd) * 0.12);
    this.localizerDots = Math.max(-2, Math.min(2, (dz / maxLat) * 2));

    const altAboveRwy = Math.max(0, aero.position.y - RUNWAY_27.elevationM);
    const horizDist = Math.max(35, dxToTd);
    const slopeAngleDeg = Math.atan2(altAboveRwy, horizDist) * (180 / Math.PI);
    this.glideslopeDots = Math.max(-2, Math.min(2, (slopeAngleDeg - RUNWAY_27.glideslopeDeg) / 1.1));

    if (slopeAngleDeg > 4.2) {
      this.papiLamps = ['white', 'white', 'white', 'white'];
      this.papiSummary = 'TOO HIGH';
    } else if (slopeAngleDeg > 3.65) {
      this.papiLamps = ['white', 'white', 'white', 'red'];
      this.papiSummary = 'SLIGHT HIGH';
    } else if (slopeAngleDeg >= 2.95) {
      this.papiLamps = ['white', 'white', 'red', 'red'];
      this.papiSummary = 'ON SLOPE';
    } else if (slopeAngleDeg >= 2.35) {
      this.papiLamps = ['white', 'red', 'red', 'red'];
      this.papiSummary = 'SLIGHT LOW';
    } else {
      this.papiLamps = ['red', 'red', 'red', 'red'];
      this.papiSummary = 'TOO LOW';
    }
  }
}
