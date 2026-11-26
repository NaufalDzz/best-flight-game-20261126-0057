// 4 distinct flight sorties + fuel/weight loadout presets that turn every flight into decisions.

import * as THREE from 'three';

export const LOADOUT_PRESETS = [
  {
    id: 'sprint',
    name: 'SPRINT LIGHT',
    fuelPct: 56,
    badge: '+14% AGILITY',
    desc: 'Light tanks for razor-sharp canyon turns. Tight fuel reserve forces disciplined throttle.',
    enduranceLabel: '4.1 MIN',
    climbLabel: '1,840 FPM',
    stallLabel: '54 KT',
  },
  {
    id: 'standard',
    name: 'STANDARD SORTIE',
    fuelPct: 78,
    badge: 'BALANCED',
    desc: 'All-round bush & canyon load with comfortable Bingo reserve for a Runway 27 divert.',
    enduranceLabel: '6.0 MIN',
    climbLabel: '1,580 FPM',
    stallLabel: '58 KT',
  },
  {
    id: 'droptank',
    name: 'LONG-RANGE DROP TANK',
    fuelPct: 100,
    badge: 'MAX ENDURANCE',
    desc: 'Full auxiliary tanks for Alpine relief & high-altitude recon. Heavier turn inertia.',
    enduranceLabel: '8.2 MIN',
    climbLabel: '1,360 FPM',
    stallLabel: '62 KT',
  },
];

export const MISSIONS = [
  {
    id: 'canyon-run',
    code: 'SORTIE 01',
    name: 'CANYON RING RUN',
    difficulty: 'INTERMEDIATE',
    goalType: 'rings',
    summary: 'Thread 8 luminous target rings down Redrock Gorge and under the Strait Bridge, then land on Runway 27.',
    windLabel: '240° 06 KT',
    windVec: new THREE.Vector3(-2.4, 0, 1.4),
    skyTheme: 'golden',
    startPose: { x: -340, y: 122, z: -220, yawRad: 1.05, pitchRad: -0.02, rollRad: 0.0, speedKts: 158, throttle: 0.76, flapsDeg: 0, gearDown: false },
    waypoints: [
      { id: 1, x: -640, y: 112, z: -380, radius: 28, label: 'GATE 1 · GORGE ENTRY' },
      { id: 2, x: -960, y: 102, z: -560, radius: 27, label: 'GATE 2 · BASALT BEND' },
      { id: 3, x: -1240, y: 92, z: -720, radius: 26, label: 'GATE 3 · BRIDGE APPROACH' },
      { id: 4, x: -1460, y: 56, z: -830, radius: 28, label: 'GATE 4 · THREAD SUSPENSION BRIDGE' },
      { id: 5, x: -1780, y: 96, z: -700, radius: 27, label: 'GATE 5 · CALDERA RISE' },
      { id: 6, x: -1540, y: 126, z: -360, radius: 28, label: 'GATE 6 · NORTH RIDGE' },
      { id: 7, x: -920, y: 116, z: -120, radius: 29, label: 'GATE 7 · HARBOR TURN' },
      { id: 8, x: 960, y: 95, z: 0, radius: 34, label: 'GATE 8 · FINAL APPROACH RWY 27' },
    ],
    openingRadio: 'CALDERA TWR: Cleared Canyon Ring Run. Hold 150-170 KT corner speed for Bridge Gate 4.',
  },
  {
    id: 'stormbreak-ils',
    code: 'SORTIE 02',
    name: 'STORMBREAK ILS APPROACH',
    difficulty: 'CHALLENGING',
    goalType: 'landing',
    summary: 'Crosswind 12 KT right on Bingo fuel (24%). Capture Runway 27 PAPI glideslope, drop flaps & gear, and flare cleanly.',
    windLabel: '355° 12 KT',
    windVec: new THREE.Vector3(-0.6, 0, 6.2),
    skyTheme: 'dusk-squall',
    fuelOverridePct: 24,
    startPose: { x: 1460, y: 112, z: -35, yawRad: Math.PI / 2, pitchRad: -0.05, rollRad: 0.04, speedKts: 94, throttle: 0.44, flapsDeg: 20, gearDown: true },
    waypoints: [
      { id: 1, x: 940, y: 74, z: 0, radius: 34, label: 'OUTER MARKER · 2.1° GLIDE' },
      { id: 2, x: 560, y: 39, z: 0, radius: 30, label: 'THRESHOLD RWY 27 · FLARE' },
    ],
    openingRadio: 'CALDERA APP: Wind 355 at 12 KT crosswind. Check gear down, flaps 20°, track 2-white 2-red PAPI.',
  },
  {
    id: 'alpine-relief',
    code: 'SORTIE 03',
    name: 'ALPINE RELIEF AIRDROP',
    difficulty: 'TACTICAL',
    goalType: 'airdrop',
    summary: 'Drop 3 medical supply crates onto orange smoke flares below 650 FT & 135 KT, then return to Caldera Field.',
    windLabel: '190° 09 KT',
    windVec: new THREE.Vector3(0.9, 0, -4.5),
    skyTheme: 'golden',
    startPose: { x: -240, y: 145, z: -480, yawRad: 0.35, pitchRad: 0, rollRad: 0, speedKts: 132, throttle: 0.68, flapsDeg: 0, gearDown: false },
    waypoints: [
      { id: 1, x: -580, y: 120, z: -1240, radius: 55, label: 'DROP ZONE ALPHA · RIDGE CAMP', kind: 'drop' },
      { id: 2, x: 420, y: 108, z: -1380, radius: 55, label: 'DROP ZONE BRAVO · FJORD DOCK', kind: 'drop' },
      { id: 3, x: 820, y: 84, z: -490, radius: 55, label: 'DROP ZONE CHARLIE · LIGHTHOUSE', kind: 'drop' },
    ],
    openingRadio: 'RELIEF OPS: Slow below 135 KT & 650 FT over orange smoke, press SPACE to release crates.',
  },
  {
    id: 'radar-intercept',
    code: 'SORTIE 04',
    name: 'COASTAL RECON INTERCEPT',
    difficulty: 'EXPERT',
    goalType: 'recon',
    summary: 'Climb to intercept 4 rogue high-altitude weather beacons while managing engine EGT & fuel before returning home.',
    windLabel: '285° 10 KT',
    windVec: new THREE.Vector3(-4.8, 0, -1.4),
    skyTheme: 'golden',
    startPose: { x: 220, y: 165, z: 260, yawRad: 2.1, pitchRad: 0.08, rollRad: 0, speedKts: 164, throttle: 0.88, flapsDeg: 0, gearDown: false },
    waypoints: [
      { id: 1, x: -480, y: 245, z: 620, radius: 36, label: 'BEACON 01 · SOUTH STRAIT', kind: 'ring' },
      { id: 2, x: -1360, y: 295, z: 180, radius: 36, label: 'BEACON 02 · WEST CALDERA', kind: 'ring' },
      { id: 3, x: -1480, y: 260, z: -860, radius: 36, label: 'BEACON 03 · BRIDGE OVERWATCH', kind: 'ring' },
      { id: 4, x: 820, y: 155, z: -480, radius: 38, label: 'BEACON 04 · LIGHTHOUSE RELAY', kind: 'ring' },
    ],
    openingRadio: 'RECON CONTROL: Climb cleanly — watch EGT below 880°C on WEP and save 18% fuel for RWY 27.',
  },
];

export class MissionsSortiesManager {
  constructor() {
    this.selectedMissionIndex = 0;
    this.selectedLoadoutIndex = 1;
    this.activeMission = MISSIONS[0];
    this.activeLoadout = LOADOUT_PRESETS[1];
    this.currentWaypointIdx = 0;
    this.completedCount = 0;
    this.elapsedSec = 0;
    this.score = 0;
    this.allWaypointsCleared = false;
    this.radioLog = [];
    this.cratesDropped = 0;
  }

  selectMission(idx) {
    this.selectedMissionIndex = ((idx % MISSIONS.length) + MISSIONS.length) % MISSIONS.length;
    this.activeMission = MISSIONS[this.selectedMissionIndex];
  }

  selectLoadout(idx) {
    this.selectedLoadoutIndex = ((idx % LOADOUT_PRESETS.length) + LOADOUT_PRESETS.length) % LOADOUT_PRESETS.length;
    this.activeLoadout = LOADOUT_PRESETS[this.selectedLoadoutIndex];
  }

  startSortie(aero, systems, telemetry) {
    this.activeMission = MISSIONS[this.selectedMissionIndex];
    this.activeLoadout = LOADOUT_PRESETS[this.selectedLoadoutIndex];
    this.currentWaypointIdx = 0;
    this.completedCount = 0;
    this.elapsedSec = 0;
    this.score = 0;
    this.allWaypointsCleared = false;
    this.cratesDropped = 0;
    this.radioLog = [];

    const loadout = { ...this.activeLoadout };
    if (this.activeMission.fuelOverridePct !== undefined) {
      loadout.fuelPct = this.activeMission.fuelOverridePct;
    }
    systems.configureLoadout(loadout);
    aero.reset(this.activeMission.startPose);
    telemetry.reset();

    this.pushRadio('TOWER', this.activeMission.openingRadio, 'normal');
  }

  pushRadio(sender, text, tone = 'normal') {
    this.radioLog.unshift({ sender, text, tone });
    if (this.radioLog.length > 3) this.radioLog.pop();
  }

  getActiveWaypoint() {
    if (this.currentWaypointIdx < this.activeMission.waypoints.length) {
      return this.activeMission.waypoints[this.currentWaypointIdx];
    }
    return {
      id: 99,
      x: 360,
      y: 26,
      z: 0,
      radius: 45,
      label: 'RETURN & LAND · CALDERA RWY 27',
      kind: 'runway',
    };
  }

  getProgressPct() {
    const total = this.activeMission.waypoints.length;
    if (total === 0) return 100;
    return Math.min(100, Math.round((this.completedCount / total) * 100));
  }

  triggerAction(aero) {
    if (this.activeMission.goalType !== 'airdrop') return false;
    const wp = this.getActiveWaypoint();
    if (!wp || wp.kind !== 'drop') return false;
    const horiz = Math.hypot(aero.position.x - wp.x, aero.position.z - wp.z);
    if (horiz <= wp.radius * 2.2 && aero.altitudeFt <= 720 && aero.airspeedKts <= 148) {
      this.cratesDropped += 1;
      this._advanceWaypoint(aero, 450, `Crate #${this.cratesDropped} on target! Smoke confirmed.`);
      return true;
    }
    this.pushRadio('RELIEF', 'Hold under 650 FT & 140 KT over orange smoke before drop.', 'warn');
    return false;
  }

  step(dt, aero, systems) {
    this.elapsedSec += dt;
    const wp = this.getActiveWaypoint();
    if (!wp || wp.kind === 'runway') return null;

    if (wp.kind !== 'drop') {
      const dist = Math.hypot(aero.position.x - wp.x, aero.position.y - wp.y, aero.position.z - wp.z);
      if (dist <= wp.radius + 9) {
        const cornerBonus = aero.turnEfficiency === 'OPTIMAL CORNER' ? 120 : 0;
        const pts = 350 + cornerBonus;
        return this._advanceWaypoint(
          aero,
          pts,
          cornerBonus > 0
            ? `Clean line through ${wp.label.split('·')[0].trim()} (+${pts} PTS · Corner bonus!)`
            : `Passed ${wp.label.split('·')[0].trim()} (+${pts} PTS)`,
        );
      }
    }
    return null;
  }

  _advanceWaypoint(aero, pts, message) {
    this.score += pts;
    this.completedCount += 1;
    this.currentWaypointIdx += 1;
    this.pushRadio('TOWER', message, 'good');

    if (this.currentWaypointIdx >= this.activeMission.waypoints.length) {
      this.allWaypointsCleared = true;
      this.pushRadio('APP', 'All objectives complete — turn final for Caldera Runway 27 (Gear G, Flaps V).', 'good');
    }
    return { type: 'waypoint', pts };
  }
}
