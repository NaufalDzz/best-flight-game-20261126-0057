// Fuel endurance, EGT thermal curve, 4-zone airframe damage (engine/wing/gear/avionics), and divert planning.
export class FuelDamageSystems {
  constructor() {
    this.baseEmptyMassKg = 1180; this.maxFuelKg = 340; this.fuelKg = 250; this.fuelPct = 73.5; this.bingoPct = 25; this.enduranceMin = 5.4;
    this.egtC = 680; this.overheatWarn = false; this.engineFlameout = false; this.airframePct = 100;
    this.zones = { engine: 100, wings: 100, gear: 100, avionics: 100 };
    this.divertDistNm = 1.2; this.divertFuelReqPct = 8; this.divertStatus = 'DIVERT OK'; this.damageEvents = [];
  }
  configureLoadout(ld, flameout = false) {
    this.fuelPct = ld.fuelPct ?? 80; this.fuelKg = (this.fuelPct / 100) * this.maxFuelKg;
    this.egtC = flameout ? 340 : 640; this.overheatWarn = false; this.engineFlameout = Boolean(flameout);
    this.airframePct = flameout ? 76 : 100; this.zones = { engine: flameout ? 0 : 100, wings: 100, gear: 100, avionics: 100 };
    this.damageEvents = flameout ? ['Turboprop flameout — glide divert RWY 27'] : [];
  }
  hasFuel() { return this.fuelKg > 0.2; }
  getTotalMassKg() { return this.baseEmptyMassKg + this.fuelKg; }
  getEngineFactor() { return this.engineFlameout ? 0 : Math.max(0.35, (this.zones.engine / 100) * (this.egtC > 910 ? 0.84 : 1)); }
  getControlFactor() { return Math.max(0.55, 0.55 + 0.45 * (this.zones.wings / 100)); }
  getRollBias() { return this.zones.wings >= 78 ? 0 : (78 - this.zones.wings) * 0.0028; }
  applyDamage(amt, zone, reason) {
    if (this.zones[zone] !== undefined) this.zones[zone] = Math.max(0, this.zones[zone] - Math.max(0, amt));
    this.airframePct = Math.round((this.zones.engine + this.zones.wings + this.zones.gear + this.zones.avionics) / 4);
    if (reason) { this.damageEvents.push(reason); if (this.damageEvents.length > 6) this.damageEvents.shift(); }
  }
  step(dt, a, rwyPos) {
    const thr = this.engineFlameout ? 0 : a.throttle, wep = thr > 0.95 ? 1 + (thr - 0.95) * 14 : 1;
    const burn = this.hasFuel() && !this.engineFlameout ? (0.14 + Math.pow(thr, 1.85) * 1.05 * wep) : 0;
    this.fuelKg = Math.max(0, this.fuelKg - burn * dt); this.fuelPct = (this.fuelKg / this.maxFuelKg) * 100;
    this.enduranceMin = burn > 0.01 ? (this.fuelKg / burn) / 60 : 0;
    const tEgt = this.engineFlameout ? 280 : 410 + thr * 490 + (thr > 0.96 ? 120 : 0) - Math.min(95, a.airspeedKts * 0.48);
    this.egtC += (tEgt - this.egtC) * Math.min(1, dt * 0.9); this.overheatWarn = this.egtC >= 865;
    if (this.egtC > 915) { this.zones.engine = Math.max(25, this.zones.engine - dt * 2.4); this.airframePct = Math.round((this.zones.engine + this.zones.wings + this.zones.gear + this.zones.avionics) / 4); }
    if (a.gLoad > 5.4) { this.zones.wings = Math.max(20, this.zones.wings - (a.gLoad - 5.4) * dt * 4.2); this.airframePct = Math.round((this.zones.engine + this.zones.wings + this.zones.gear + this.zones.avionics) / 4); }
    this.divertDistNm = Math.hypot(a.position.x - rwyPos.x, a.position.z - rwyPos.z) / 1852;
    this.divertFuelReqPct = Math.max(3, Math.round(3.5 + this.divertDistNm * 4.8));
    this.divertStatus = this.engineFlameout ? 'DEADSTICK DIVERT' : this.fuelPct <= 5 ? 'FUEL CRITICAL' : this.fuelPct <= this.divertFuelReqPct + 6 ? 'DIVERT NOW' : this.fuelPct <= this.bingoPct ? 'BINGO FUEL' : (this.airframePct < 75 || this.overheatWarn) ? 'CAUTION SYS' : 'DIVERT OK';
  }
}
