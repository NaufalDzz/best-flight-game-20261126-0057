// Runway 27 ILS localizer/glideslope math, 4-lamp PAPI state, touchdown grading & crash forensics.

export const RUNWAY_27 = {
  name: 'CALDERA FIELD RWY 27',
  centerX: 0,
  centerZ: 0,
  elevationM: 18.0,
  lengthM: 920,
  widthM: 52,
  thresholdX: 440,
  touchdownX: 310,
  endX: -460,
  headingDeg: 270,
  glideslopeDeg: 3.4,
  papiPos: { x: 325, y: 18.4, z: 36 },
};

export class LandingCrashTelemetry {
  constructor() {
    this.ilsActive = false;
    this.localizerDots = 0;   // -2 (right of centerline) to +2 (left)
    this.glideslopeDots = 0;  // -2 (low) to +2 (high)
    this.papiLamps = ['white', 'white', 'red', 'red'];
    this.papiSummary = 'ON SLOPE';
    this.distanceToThresholdNm = 1.0;

    this.lastTouchdown = null;
    this.crashReport = null;
    this.wasAirborne = true;
  }

  reset() {
    this.lastTouchdown = null;
    this.crashReport = null;
    this.wasAirborne = true;
  }

  isOverRunway(x, z, margin = 0) {
    return (
      x <= RUNWAY_27.thresholdX + 20 + margin &&
      x >= RUNWAY_27.endX - margin &&
      Math.abs(z - RUNWAY_27.centerZ) <= RUNWAY_27.widthM * 0.5 + margin
    );
  }

  updateIls(aero) {
    const dxToTd = aero.position.x - RUNWAY_27.touchdownX;
    const dz = aero.position.z - RUNWAY_27.centerZ;
    const distM = Math.hypot(Math.max(0, dxToTd), dz);
    this.distanceToThresholdNm = Math.hypot(aero.position.x - RUNWAY_27.thresholdX, dz) / 1852;

    const headingErr = Math.abs((((aero.headingDeg - RUNWAY_27.headingDeg) + 540) % 360) - 180);
    this.ilsActive = dxToTd > -450 && dxToTd < 4200 && Math.abs(dz) < 950 && headingErr < 65;

    // Localizer needle: negative means aircraft is south (+z) -> steer right (north)
    const maxLat = Math.max(26, Math.abs(dxToTd) * 0.12);
    this.localizerDots = Math.max(-2, Math.min(2, dz / maxLat * 2));

    // Glideslope angle relative to touchdown point
    const altAboveRwy = Math.max(0, aero.position.y - RUNWAY_27.elevationM);
    const horizDist = Math.max(35, dxToTd);
    const slopeAngleDeg = Math.atan2(altAboveRwy, horizDist) * (180 / Math.PI);
    const slopeDiff = slopeAngleDeg - RUNWAY_27.glideslopeDeg;
    this.glideslopeDots = Math.max(-2, Math.min(2, slopeDiff / 1.1));

    // Authentic 4-lamp PAPI indication (left-to-right viewed on approach)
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

  evaluateGroundContact(aero, systems, groundY, missionDone) {
    const wheelOffset = aero.gearDown ? 1.85 : 1.05;
    const clearance = aero.position.y - (groundY + wheelOffset);

    if (clearance > 0.15) {
      if (clearance > 3.0) this.wasAirborne = true;
      aero.onGround = false;
      return null;
    }

    // Contact occurred
    const onRwy = this.isOverRunway(aero.position.x, aero.position.z, 2);
    const sinkFpm = Math.round(aero.vsiFpm);
    const absRoll = Math.abs(aero.rollDeg);
    const absPitch = aero.pitchDeg;
    const centerlineErrM = Math.abs(aero.position.z - RUNWAY_27.centerZ);

    // Water impact
    if (groundY <= 0.25 && aero.position.y <= 1.8) {
      return this._recordCrash(
        'WATER_IMPACT',
        'DITCHED IN CALDERA STRAIT',
        `Aircraft impacted open water at ${Math.round(aero.airspeedKts)} KT (${sinkFpm} FPM).`,
        aero,
        systems,
        centerlineErrM,
      );
    }

    // Off-runway high-speed terrain impact
    if (!onRwy && (aero.airspeedKts > 55 || Math.abs(sinkFpm) > 420 || absRoll > 18)) {
      const causeCode = aero.stalling ? 'STALL_TERRAIN' : 'TERRAIN_CFIT';
      const title = aero.stalling ? 'STALL WING-DROP IMPACT' : 'OFF-RUNWAY TERRAIN IMPACT';
      const detail = aero.stalling
        ? `Stalled at ${Math.round(aero.airspeedKts)} KT (${aero.aoaDeg.toFixed(1)}° AoA) and struck terrain at ${sinkFpm} FPM.`
        : `Contacted rough terrain off Runway 27 at ${Math.round(aero.airspeedKts)} KT and ${sinkFpm} FPM sink rate.`;
      return this._recordCrash(causeCode, title, detail, aero, systems, centerlineErrM);
    }

    // Runway contact checks (when transitioning from airborne to touchdown)
    if (this.wasAirborne && onRwy) {
      this.wasAirborne = false;

      if (!aero.gearDown) {
        systems.applyDamage(58, 'gear', 'Belly landing — landing gear retracted');
        return this._recordCrash(
          'GEAR_UP_BELLY',
          'GEAR-UP BELLY IMPACT ON RWY 27',
          `Touched down on Runway 27 at ${Math.round(aero.airspeedKts)} KT with landing gear retracted (press G before final).`,
          aero,
          systems,
          centerlineErrM,
        );
      }

      if (Math.abs(sinkFpm) > 780 || absRoll > 22 || absPitch < -11) {
        systems.applyDamage(70, 'gear', `Excessive sink rate (${sinkFpm} FPM) collapsed main gear`);
        return this._recordCrash(
          'HARD_IMPACT',
          'MAIN GEAR COLLAPSE — EXCESS SINK RATE',
          `Hit Runway 27 at ${sinkFpm} FPM (${absRoll.toFixed(1)}° bank). Flare gently to hold under −350 FPM.`,
          aero,
          systems,
          centerlineErrM,
        );
      }

      // Valid landing touchdown! Grade quality
      let rating = 'BUTTER LANDING';
      let grade = 'S';
      let bonusPts = 650;
      if (Math.abs(sinkFpm) > 420 || centerlineErrM > 14) {
        rating = 'FIRM TOUCHDOWN';
        grade = 'B';
        bonusPts = 220;
        systems.applyDamage(12, 'gear', 'Firm touchdown shock load');
      } else if (Math.abs(sinkFpm) > 240 || centerlineErrM > 6.5) {
        rating = 'SOLID LANDING';
        grade = 'A';
        bonusPts = 420;
      }

      this.lastTouchdown = {
        rating,
        grade,
        bonusPts,
        sinkRateFpm: sinkFpm,
        centerlineErrM: Number(centerlineErrM.toFixed(1)),
        airspeedKts: Math.round(aero.airspeedKts),
        flapsDeg: aero.flapsDeg,
        gearDown: aero.gearDown,
        rollDeg: Number(aero.rollDeg.toFixed(1)),
        missionDone,
      };
    }

    // Keep wheels planted smoothly on the runway surface with wheel braking
    aero.position.y = groundY + wheelOffset;
    if (aero.velocity.y < 0) aero.velocity.y = 0;
    aero.onGround = true;

    // Rollout deceleration when throttle is cut or airbrake held
    if (aero.throttle < 0.25 || aero.airbrake) {
      const brakeDrag = aero.airbrake ? 0.955 : 0.984;
      aero.velocity.x *= brakeDrag;
      aero.velocity.z *= brakeDrag;
    }

    // If rolled out cleanly after completing sortie objectives, trigger debrief
    if (this.lastTouchdown && onRwy && aero.airspeedKts < 28 && missionDone) {
      return { kind: 'landed', touchdown: this.lastTouchdown };
    }

    return null;
  }

  _recordCrash(causeCode, title, detail, aero, systems, centerlineErrM) {
    this.crashReport = {
      causeCode,
      title,
      detail,
      sinkRateFpm: Math.round(aero.vsiFpm),
      airspeedKts: Math.round(aero.airspeedKts),
      aoaDeg: Number(aero.aoaDeg.toFixed(1)),
      rollDeg: Number(aero.rollDeg.toFixed(1)),
      gearDown: aero.gearDown,
      fuelPct: Math.round(systems.fuelPct),
      airframePct: Math.round(systems.airframePct),
      centerlineErrM: Number(centerlineErrM.toFixed(1)),
    };
    return { kind: 'crashed', crash: this.crashReport };
  }
}
