// 5 distinct Caldera Straits flight sorties & 3 fuel/weight loadouts driving real pre-flight & in-air decisions.
import * as THREE from 'three';

export const LOADOUT_PRESETS = [
  { id: 'sprint', name: 'SPRINT LIGHT', fuelPct: 56, badge: '+14% AGILITY', desc: 'Light tanks for razor canyon turns; tight fuel reserve forces throttle discipline.', enduranceLabel: '4.1 MIN', climbLabel: '1,840 FPM', stallLabel: '54 KT' },
  { id: 'standard', name: 'STANDARD BUSH', fuelPct: 78, badge: 'BALANCED', desc: 'All-round canyon & wildfire tankage with comfortable RWY 27 divert margin.', enduranceLabel: '6.0 MIN', climbLabel: '1,580 FPM', stallLabel: '58 KT' },
  { id: 'droptank', name: 'HEAVY DROP TANK', fuelPct: 100, badge: 'MAX ENDURANCE', desc: 'Full auxiliary wing tanks for wildfire water-drops & alpine recon.', enduranceLabel: '8.2 MIN', climbLabel: '1,360 FPM', stallLabel: '62 KT' },
];

export const MISSIONS = [
  {
    id: 'canyon-run', code: 'SORTIE 01', name: 'CANYON RING RUN', difficulty: 'INTERMEDIATE', goalType: 'rings',
    summary: 'Thread 8 target rings down Redrock Gorge and under Strait Bridge, then land RWY 27.',
    windLabel: '240° 06 KT', windVec: new THREE.Vector3(-2.4, 0, 1.4), skyTheme: 'golden',
    startPose: { x: -340, y: 122, z: -220, yawRad: 1.05, pitchRad: -0.02, rollRad: 0, speedKts: 158, throttle: 0.76, flapsDeg: 0, gearDown: false },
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
    id: 'stormbreak-ils', code: 'SORTIE 02', name: 'STORMBREAK ILS', difficulty: 'CHALLENGING', goalType: 'landing',
    summary: 'Crosswind 12 KT on Bingo fuel (24%). Capture RWY 27 3.4° PAPI glideslope and flare.',
    windLabel: '355° 12 KT', windVec: new THREE.Vector3(-0.6, 0, 6.2), skyTheme: 'dusk-squall', fuelOverridePct: 24,
    startPose: { x: 1460, y: 112, z: -35, yawRad: Math.PI / 2, pitchRad: -0.05, rollRad: 0.04, speedKts: 94, throttle: 0.44, flapsDeg: 20, gearDown: true },
    waypoints: [
      { id: 1, x: 940, y: 74, z: 0, radius: 34, label: 'OUTER MARKER · 3.4° GLIDE' },
      { id: 2, x: 560, y: 39, z: 0, radius: 30, label: 'THRESHOLD RWY 27 · FLARE' },
    ],
    openingRadio: 'CALDERA APP: Wind 355 at 12 KT crosswind. Check gear 3-green, flaps 20°, track PAPI.',
  },
  {
    id: 'alpine-wildfire', code: 'SORTIE 03', name: 'ALPINE WILDFIRE DROP', difficulty: 'TACTICAL', goalType: 'wildfire',
    summary: 'Drop water-retardant across 3 blazing alpine ridge firelines below 650 FT & 138 KT.',
    windLabel: '190° 09 KT', windVec: new THREE.Vector3(0.9, 0, -4.5), skyTheme: 'golden',
    startPose: { x: -240, y: 155, z: -480, yawRad: 0.35, pitchRad: 0, rollRad: 0, speedKts: 130, throttle: 0.72, flapsDeg: 10, gearDown: false },
    waypoints: [
      { id: 1, x: -560, y: 142, z: -1220, radius: 62, label: 'FIRELINE ALPHA · TIMBER RIDGE', kind: 'wildfire' },
      { id: 2, x: 260, y: 124, z: -1360, radius: 62, label: 'FIRELINE BRAVO · FJORD PASS', kind: 'wildfire' },
      { id: 3, x: 820, y: 92, z: -490, radius: 62, label: 'FIRELINE CHARLIE · BEACON BLUFF', kind: 'wildfire' },
    ],
    openingRadio: 'FIRE OPS: Descend under 650 FT & 138 KT over blazing smoke ridges — press SPACE to drop retardant.',
  },
  {
    id: 'radar-intercept', code: 'SORTIE 04', name: 'COASTAL RECON CLIMB', difficulty: 'EXPERT', goalType: 'recon',
    summary: 'Intercept 4 high-altitude storm beacons while managing EGT thermal limits & fuel.',
    windLabel: '285° 10 KT', windVec: new THREE.Vector3(-4.8, 0, -1.4), skyTheme: 'golden',
    startPose: { x: 220, y: 165, z: 260, yawRad: 2.1, pitchRad: 0.08, rollRad: 0, speedKts: 164, throttle: 0.88, flapsDeg: 0, gearDown: false },
    waypoints: [
      { id: 1, x: -480, y: 245, z: 620, radius: 36, label: 'BEACON 01 · SOUTH STRAIT', kind: 'ring' },
      { id: 2, x: -1360, y: 295, z: 180, radius: 36, label: 'BEACON 02 · WEST CALDERA', kind: 'ring' },
      { id: 3, x: -1480, y: 260, z: -860, radius: 36, label: 'BEACON 03 · BRIDGE OVERWATCH', kind: 'ring' },
      { id: 4, x: 820, y: 155, z: -480, radius: 38, label: 'BEACON 04 · LIGHTHOUSE RELAY', kind: 'ring' },
    ],
    openingRadio: 'RECON CTRL: Watch EGT below 865°C in climb — keep 18% fuel reserve for Caldera RWY 27.',
  },
  {
    id: 'deadstick-divert', code: 'SORTIE 05', name: 'DEADSTICK GLIDE DIVERT', difficulty: 'EMERGENCY', goalType: 'glide',
    summary: 'Turboprop flameout at 1,400 FT! Hold 88 KT best-glide and land deadstick on RWY 27.',
    windLabel: '270° 08 KT', windVec: new THREE.Vector3(-4.1, 0, 0.4), skyTheme: 'dusk-squall', flameout: true,
    startPose: { x: 1850, y: 235, z: 45, yawRad: Math.PI / 2, pitchRad: -0.04, rollRad: 0, speedKts: 92, throttle: 0, flapsDeg: 0, gearDown: false },
    waypoints: [{ id: 1, x: 960, y: 108, z: 0, radius: 42, label: 'KEY POINT · 88 KT BEST GLIDE', kind: 'ring' }],
    openingRadio: 'MAYDAY ACK: Engine flameout confirmed. Pitch for 88 KT best-glide, delay gear until threshold!',
  },
];
