// Fuel endurance, engine EGT thermal curve, structural G-load/impact damage, and divert planning.

const METERS_PER_NM = 1852;

export class FuelDamageSystems {
  constructor() {
    this.baseEmptyMassKg = 1180;
    this.maxFuelKg = 340;
    this.fuelKg = 250;
    this.fuelPct = 73.5;
    this.bingoPct = 25;
    this.enduranceMin = 5.4;

    this.egtC = 680;
    this.overheatWarn = false;
    this.airframePct = 100;
    this.enginePct = 100;
    this.gearIntegrityPct = 100;

    this.divertDistNm = 1.2;
    this.divertFuelReqPct = 8;
    this.divertStatus = 'DIVERT OK';
    this.damageEvents = [];
  }

  configureLoadout(loadout) {
    this.fuelPct = loadout.fuelPct ?? 80;
    this.fuelKg = (this.fuelPct / 100) * this.maxFuelKg;
    this.egtC = 640;
    this.overheatWarn = false;
    this.airframePct = 100;
    this.enginePct = 100;
    this.gearIntegrityPct = 100;
    this.damageEvents = [];
  }

  hasFuel() {
    return this.fuelKg > 0.2;
  }

  getTotalMassKg() {
    return this.baseEmptyMassKg + this.fuelKg;
  }

  getEngineFactor() {
    const heatPenalty = this.egtC > 910 ? 0.84 : 1.0;
    return Math.max(0.35, (this.enginePct / 100) * heatPenalty);
  }

  getControlFactor() {
    return Math.max(0.55, 0.55 + 0.45 * (this.airframePct / 100));
  }

  getRollBias() {
    if (this.airframePct >= 75) return 0;
    return (75 - this.airframePct) * 0.0028;
  }

  applyDamage(amount, system, reason) {
    const dmg = Math.max(0, amount);
    if (system === 'engine') {
      this.enginePct = Math.max(20, this.enginePct - dmg);
    } else if (system === 'gear') {
      this.gearIntegrityPct = Math.max(0, this.gearIntegrityPct - dmg);
    }
    this.airframePct = Math.max(0, this.airframePct - dmg * 0.85);
    if (reason) {
      this.damageEvents.push(reason);
      if (this.damageEvents.length > 6) this.damageEvents.shift();
    }
  }

  step(dt, aero, runwayPos) {
    // Non-linear fuel burn: cruise is efficient; WEP (>95% throttle) burns 2.4x faster
    const thr = aero.throttle;
    const wepBoost = thr > 0.95 ? 1 + (thr - 0.95) * 14 : 1.0;
    const burnKgPerSec = this.hasFuel() ? (0.14 + Math.pow(thr, 1.85) * 1.05 * wepBoost) : 0;
    this.fuelKg = Math.max(0, this.fuelKg - burnKgPerSec * dt);
    this.fuelPct = (this.fuelKg / this.maxFuelKg) * 100;
    this.enduranceMin = burnKgPerSec > 0.01 ? (this.fuelKg / burnKgPerSec) / 60 : 0;

    // Engine Exhaust Gas Temperature (EGT): cools at higher airspeed, spikes at WEP
    const cooling = Math.min(95, aero.airspeedKts * 0.48);
    const targetEgt = 410 + thr * 490 + (thr > 0.96 ? 120 : 0) - cooling;
    this.egtC += (targetEgt - this.egtC) * Math.min(1, dt * 0.9);
    this.overheatWarn = this.egtC >= 870;

    if (this.egtC > 915) {
      this.enginePct = Math.max(30, this.enginePct - dt * 2.2);
      this.airframePct = Math.max(20, this.airframePct - dt * 0.6);
    }

    // High-G airframe fatigue (> 5.4G stresses wings)
    if (aero.gLoad > 5.4) {
      const overG = aero.gLoad - 5.4;
      this.airframePct = Math.max(15, this.airframePct - overG * dt * 3.8);
    }

    // Divert computation back to Caldera Field Runway 27
    const dx = aero.position.x - runwayPos.x;
    const dz = aero.position.z - runwayPos.z;
    const distM = Math.hypot(dx, dz);
    this.divertDistNm = distM / METERS_PER_NM;
    this.divertFuelReqPct = Math.max(3, Math.round(3.5 + this.divertDistNm * 4.8));

    if (this.fuelPct <= 5) {
      this.divertStatus = 'FUEL CRITICAL';
    } else if (this.fuelPct <= this.divertFuelReqPct + 6) {
      this.divertStatus = 'DIVERT NOW';
    } else if (this.fuelPct <= this.bingoPct) {
      this.divertStatus = 'BINGO FUEL';
    } else if (this.airframePct < 70 || this.overheatWarn) {
      this.divertStatus = 'CAUTION SYS';
    } else {
      this.divertStatus = 'DIVERT OK';
    }
  }
}
