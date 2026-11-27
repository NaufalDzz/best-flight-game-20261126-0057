// Active sortie progression, wildfire water-retardant drops, corner-speed scoring & ATC radio feed.
import { LOADOUT_PRESETS, MISSIONS } from './sortie-definitions.js';

export class SortieMissionManager {
  constructor() {
    this.selectedMissionIndex = 0; this.selectedLoadoutIndex = 1;
    this.activeMission = MISSIONS[0]; this.activeLoadout = LOADOUT_PRESETS[1];
    this.currentWaypointIdx = 0; this.completedCount = 0; this.elapsedSec = 0; this.score = 0;
    this.allWaypointsCleared = false; this.radioLog = []; this.dropsCompleted = 0; this.retardantTanks = 3;
  }
  selectMission(i) { this.selectedMissionIndex = ((i % MISSIONS.length) + MISSIONS.length) % MISSIONS.length; this.activeMission = MISSIONS[this.selectedMissionIndex]; }
  selectLoadout(i) { this.selectedLoadoutIndex = ((i % LOADOUT_PRESETS.length) + LOADOUT_PRESETS.length) % LOADOUT_PRESETS.length; this.activeLoadout = LOADOUT_PRESETS[this.selectedLoadoutIndex]; }
  startSortie(aero, sys, lp, wth) {
    this.activeMission = MISSIONS[this.selectedMissionIndex]; this.activeLoadout = LOADOUT_PRESETS[this.selectedLoadoutIndex];
    this.currentWaypointIdx = this.completedCount = this.elapsedSec = this.score = this.dropsCompleted = 0;
    this.allWaypointsCleared = false; this.retardantTanks = 3; this.radioLog = [];
    const ld = { ...this.activeLoadout }; if (this.activeMission.fuelOverridePct !== undefined) ld.fuelPct = this.activeMission.fuelOverridePct;
    sys.configureLoadout(ld, Boolean(this.activeMission.flameout)); wth.configure(this.activeMission);
    aero.reset(this.activeMission.startPose); lp.reset();
    this.pushRadio('TOWER', this.activeMission.openingRadio, this.activeMission.flameout ? 'warn' : 'normal');
  }
  pushRadio(sender, text, tone = 'normal') { this.radioLog.unshift({ sender, text, tone }); if (this.radioLog.length > 3) this.radioLog.pop(); }
  getActiveWaypoint() {
    return this.currentWaypointIdx < this.activeMission.waypoints.length
      ? this.activeMission.waypoints[this.currentWaypointIdx]
      : { id: 99, x: 360, y: 26, z: 0, radius: 45, label: 'RETURN & LAND · CALDERA RWY 27', kind: 'runway' };
  }
  getProgressPct() { const n = this.activeMission.waypoints.length; return n ? Math.min(100, Math.round((this.completedCount / n) * 100)) : 100; }
  triggerWildfireDrop(aero, fx) {
    if (this.activeMission.goalType !== 'wildfire') return false;
    const wp = this.getActiveWaypoint(); if (!wp || wp.kind !== 'wildfire') return false;
    fx?.emitRetardantDrop(aero.position, aero.velocity, 36);
    if (Math.hypot(aero.position.x - wp.x, aero.position.z - wp.z) <= wp.radius * 2.4 && aero.altitudeFt <= 720 && aero.airspeedKts <= 150) {
      this.dropsCompleted += 1; this.retardantTanks = Math.max(0, this.retardantTanks - 1);
      this._adv(500, `Direct retardant hit on ${wp.label.split('·')[0].trim()} (+500 PTS)!`); return true;
    }
    this.pushRadio('FIRE OPS', 'Hold under 650 FT & 138 KT over fireline before drop.', 'warn'); return false;
  }
  step(dt, aero) {
    this.elapsedSec += dt; const wp = this.getActiveWaypoint();
    if (!wp || wp.kind === 'runway' || wp.kind === 'wildfire') return null;
    if (Math.hypot(aero.position.x - wp.x, aero.position.y - wp.y, aero.position.z - wp.z) <= wp.radius + 9) {
      const cb = aero.turnEfficiency === 'OPTIMAL CORNER' ? 120 : 0, pts = 350 + cb, tag = wp.label.split('·')[0].trim();
      return this._adv(pts, cb ? `Clean line ${tag} (+${pts} PTS · Corner bonus!)` : `Passed ${tag} (+${pts} PTS)`);
    }
    return null;
  }
  _adv(pts, msg) {
    this.score += pts; this.completedCount += 1; this.currentWaypointIdx += 1; this.pushRadio('TOWER', msg, 'good');
    if (this.currentWaypointIdx >= this.activeMission.waypoints.length) { this.allWaypointsCleared = true; this.pushRadio('APP', 'Objectives cleared — turn final Caldera RWY 27 (Gear G, Flaps V).', 'good'); }
    return { type: 'waypoint', pts };
  }
}
