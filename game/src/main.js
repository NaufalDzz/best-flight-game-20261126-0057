// SOLSTICE WING v2 main orchestrator: wires 6-DOF sim, weather, 4-zone systems, 3D world, aircraft, cockpit, HUD & shot staging.
import * as THREE from 'three';
import { FixedStepLoop } from './sim/fixed-step-loop.js';
import { AerodynamicsModel } from './sim/aerodynamics-6dof.js';
import { WeatherWindShear } from './sim/weather-wind-shear.js';
import { FuelDamageSystems } from './sim/fuel-egt-damage.js';
import { LandingCrashPhysics, RUNWAY_27 } from './sim/landing-crash-physics.js';
import { IlsPapiGuidance } from './missions/ils-papi-guidance.js';
import { SortieMissionManager } from './missions/wildfire-drop-logic.js';
import { TerrainWorldBuilder, getTerrainHeight } from './world/canyon-alpine-terrain.js';
import { AircraftAirframeModel } from './aircraft/airframe-model.js';
import { FlightCameraRig } from './camera/flight-camera-rig.js';
import { AvionicsHudRenderer } from './hud/avionics-hud.js';
import { FlightInputController } from './input/flight-controls.js';
import { AviationAudioSynth } from './audio/prop-avionics-synth.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot'), autoStart = params.get('autostart') === '1';
const sceneCanvas = document.getElementById('scene-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: sceneCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 10, 0.2, 10500);
const world = new TerrainWorldBuilder(scene), aircraft = new AircraftAirframeModel(scene);
const aero = new AerodynamicsModel(), weather = new WeatherWindShear(), systems = new FuelDamageSystems();
const landingPhys = new LandingCrashPhysics(), ils = new IlsPapiGuidance(), missionMgr = new SortieMissionManager();
const camRig = new FlightCameraRig(camera), audio = new AviationAudioSynth();
let gameMode = 'hangar', simTime = 0;

const hud = new AvionicsHudRenderer({
  onCycleCamera: () => { if (gameMode === 'flying') hud.setCameraMode(camRig.cycleMode()); },
  onOpenHangar: () => enterHangar(),
  onLaunchSortie: () => launchSortie(),
  onRetrySortie: () => launchSortie(),
  onNextSortie: () => { missionMgr.selectMission(missionMgr.selectedMissionIndex + 1); launchSortie(); },
});

const input = new FlightInputController(sceneCanvas, {
  onFirstInteraction: () => audio.unlock(),
  onToggleGear: () => { if (gameMode === 'flying') { aero.gearDown = !aero.gearDown; missionMgr.pushRadio('SYS', aero.gearDown ? 'Gear extended — 3 green.' : 'Gear retracted.'); } },
  onCycleFlaps: () => { if (gameMode === 'flying') { const s = [0, 10, 25]; aero.flapsDeg = s[(s.indexOf(aero.flapsDeg) + 1) % 3]; missionMgr.pushRadio('SYS', `Flaps ${aero.flapsDeg}°.`); } },
  onCycleCamera: () => { if (gameMode === 'flying') hud.setCameraMode(camRig.cycleMode()); },
  onSetCamera: (m) => { if (gameMode === 'flying') { camRig.setMode(m); hud.setCameraMode(m); } },
  onToggleHangar: () => (gameMode === 'hangar' ? launchSortie() : enterHangar()),
  onTogglePause: () => loop.setPaused(!loop.paused),
  onAction: () => { if (gameMode === 'flying' && missionMgr.triggerWildfireDrop(aero, aircraft.fx)) audio.playGateChime(); },
  onRestart: () => launchSortie(),
});

function resizeAll() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); hud.resize(w, h);
}
window.addEventListener('resize', resizeAll); resizeAll();

function enterHangar() {
  gameMode = 'hangar'; world.setSkyTheme('golden'); world.setMissionWaypoints(missionMgr.activeMission);
  aero.reset({ x: -26, y: RUNWAY_27.elevationM + 1.85, z: -60, yawRad: 0.62, pitchRad: 0.03, rollRad: 0, speedKts: 0, throttle: 0.18, flapsDeg: 10, gearDown: true, onGround: true, groundY: RUNWAY_27.elevationM });
  camRig.setMode('hangar'); hud.setCameraMode('hangar'); hud.showHangar(missionMgr);
}

function launchSortie() {
  audio.unlock(); gameMode = 'flying';
  missionMgr.startSortie(aero, systems, landingPhys, weather); input.setThrottle(aero.throttle);
  world.setSkyTheme(missionMgr.activeMission.skyTheme); world.setMissionWaypoints(missionMgr.activeMission);
  camRig.setMode('chase'); hud.setCameraMode('chase'); hud.showFlightHud();
}

const runwayRefPos = new THREE.Vector3(RUNWAY_27.thresholdX, RUNWAY_27.elevationM, RUNWAY_27.centerZ);

function stepSimulation(dt) {
  simTime += dt; const sampled = input.sample(dt);
  if (gameMode === 'flying') {
    aero.step(dt, sampled, { time: simTime, weather, windVec: missionMgr.activeMission.windVec, getGroundHeight: getTerrainHeight }, systems);
    systems.step(dt, aero, runwayRefPos); ils.update(aero); landingPhys.recordApproachSample(aero);
    if (missionMgr.step(dt, aero)) audio.playGateChime();
    const gY = getTerrainHeight(aero.position.x, aero.position.z);
    const contact = landingPhys.evaluateGroundContact(aero, systems, gY, missionMgr.allWaypointsCleared);
    if (aero.onGround && aero.airspeedKts > 22) aircraft.fx.emitSmoke(aero.position, 2, 0xf2f6fa);
    if (contact) {
      if (contact.kind === 'crashed') { audio.playCrash(); aircraft.fx.emitSmoke(aero.position, 14, 0xff7038); } else audio.playTouchdown();
      gameMode = 'debrief'; hud.showDebrief(contact, aero, systems, missionMgr);
    }
  }
  world.update(dt, simTime, missionMgr.currentWaypointIdx, ils.papiLamps, camRig.mode === 'cockpit');
  aircraft.update(dt, aero, sampled, systems, ils, camRig.mode === 'cockpit');
  camRig.update(dt, aero, simTime, false); audio.update(dt, aero, gameMode === 'flying');
}

function renderScene() { renderer.render(scene, camera); hud.renderFrame(aero, systems, ils, missionMgr, camera, gameMode); }

function applyStagedShot(name) {
  const stage = (mIdx, lIdx, camM, hudM, t) => {
    missionMgr.selectMission(mIdx); missionMgr.selectLoadout(lIdx); launchSortie();
    camRig.setMode(camM); hud.setCameraMode(hudM); return t;
  };
  if (name === 'chase_canyon') {
    stage(0, 1, 'chase', 'chase', 1.4);
    Object.assign(missionMgr, { currentWaypointIdx: 2, completedCount: 2, score: 1850, elapsedSec: 68, radioLog: [
      { sender: 'TOWER', text: 'Gate 2 cleared (+470 PTS · Corner bonus!)', tone: 'good' },
      { sender: 'TOWER', text: 'Hold 160 KT into Gate 3 — Bridge Arch ahead.', tone: 'normal' },
    ] });
    Object.assign(systems, { fuelPct: 68, fuelKg: 231, egtC: 718, airframePct: 100 });
    aero.reset({ x: -975, y: 118, z: -535, yawRad: 1.07, pitchRad: -0.02, rollRad: -0.34, speedKts: 164, throttle: 0.78, flapsDeg: 0, gearDown: false, groundY: getTerrainHeight(-975, -535) });
    Object.assign(aero, { vsiFpm: -190, gLoad: 2.3, aoaDeg: 5.6, energyRateKts: 4, turnEfficiency: 'OPTIMAL CORNER' });
    world.update(0.016, 1.4, 2, ils.papiLamps, false);
    aircraft.update(0.016, aero, { pitch: 0.14, roll: 0.34, yaw: 0, throttle: 0.78, airbrake: false }, systems, ils, false);
    camRig.update(0.016, aero, 1.4, true); systems.step(0.016, aero, runwayRefPos); ils.update(aero); renderScene(); return true;
  }
  if (name === 'cockpit_ils') {
    stage(1, 1, 'cockpit', 'cockpit', 2.4);
    Object.assign(missionMgr, { currentWaypointIdx: 1, completedCount: 1, score: 940, elapsedSec: 94, radioLog: [
      { sender: 'APP', text: 'ILS RWY 27 locked — wind 355° at 12 KT.', tone: 'normal' },
      { sender: 'SYS', text: 'BINGO 24% · 3 green · PAPI on slope.', tone: 'warn' },
    ] });
    Object.assign(systems, { fuelPct: 24, fuelKg: 81.6, egtC: 635, airframePct: 94 });
    aero.reset({ x: 725, y: 40.5, z: -2, yawRad: Math.PI / 2, pitchRad: -0.044, rollRad: 0.02, speedKts: 88, throttle: 0.44, flapsDeg: 20, gearDown: true, vy: -2.15, groundY: getTerrainHeight(725, -2) });
    Object.assign(aero, { vsiFpm: -420, aoaDeg: 7.2, gLoad: 1.04 });
    ils.update(aero); systems.step(0.016, aero, runwayRefPos);
    world.update(0.016, 2.4, 1, ils.papiLamps, true);
    aircraft.update(0.016, aero, { pitch: 0.12, roll: -0.06, yaw: 0.08, throttle: 0.44, airbrake: false }, systems, ils, true);
    camRig.update(0.016, aero, 2.4, true); renderScene(); return true;
  }
  if (name === 'wildfire_drop') {
    stage(2, 2, 'wildfire', 'chase', 1.8);
    Object.assign(missionMgr, { currentWaypointIdx: 0, completedCount: 1, dropsCompleted: 1, retardantTanks: 2, score: 1450, elapsedSec: 82, radioLog: [
      { sender: 'FIRE OPS', text: 'Retardant away on Fireline Alpha! (+500 PTS)', tone: 'good' },
      { sender: 'SYS', text: 'EGT 858°C climb · Divert RWY 27 req 14%.', tone: 'warn' },
    ] });
    Object.assign(systems, { fuelPct: 41, fuelKg: 139.4, egtC: 858, airframePct: 97, zones: { engine: 92, wings: 96, gear: 100, avionics: 100 } });
    // Positioned just past Fireline Alpha so the parabolic Phos-Chek curtain rains directly onto the glowing ember-beds!
    const fy = getTerrainHeight(-560, -1220);
    aero.reset({ x: -578, y: fy + 48, z: -1236, yawRad: 0.88, pitchRad: -0.02, rollRad: -0.18, speedKts: 124, throttle: 0.89, flapsDeg: 10, gearDown: false, groundY: fy });
    Object.assign(aero, { vsiFpm: -150, gLoad: 1.8, aoaDeg: 6.2, turnEfficiency: 'DROP ENVELOPE' });
    aircraft.fx.emitRetardantDrop(aero.position, aero.velocity, 46);
    world.update(0.016, 1.8, 0, ils.papiLamps, false);
    aircraft.update(0.016, aero, { pitch: 0.1, roll: -0.22, yaw: 0, throttle: 0.89, airbrake: false }, systems, ils, false);
    camRig.update(0.016, aero, 1.8, true); systems.step(0.016, aero, runwayRefPos); ils.update(aero); renderScene(); return true;
  }
  if (name === 'landing_debrief') {
    stage(0, 1, 'landing', 'landing', 3.0);
    const wLen = missionMgr.activeMission.waypoints.length;
    Object.assign(missionMgr, { currentWaypointIdx: wLen, completedCount: wLen, allWaypointsCleared: true, score: 3420, elapsedSec: 148, radioLog: [{ sender: 'TOWER', text: 'Touchdown RWY 27 — −135 FPM butter flare!', tone: 'good' }] });
    Object.assign(systems, { fuelPct: 34, fuelKg: 115.6, egtC: 540, airframePct: 98 });
    aero.reset({ x: 112, y: RUNWAY_27.elevationM + 1.85, z: 1.0, yawRad: Math.PI / 2, pitchRad: 0.045, rollRad: 0, speedKts: 26, throttle: 0.05, flapsDeg: 25, gearDown: true, airbrake: true, onGround: true, groundY: RUNWAY_27.elevationM });
    aero.maxGLoad = 3.4;
    aircraft.fx.emitSmoke(new THREE.Vector3(112, RUNWAY_27.elevationM + 1.1, 1.0), 16, 0xf6f9fc);
    world.update(0.016, 3.0, wLen, ils.papiLamps, false);
    aircraft.update(0.016, aero, { pitch: 0, roll: 0, yaw: 0, throttle: 0.05, airbrake: true }, systems, ils, false);
    camRig.update(0.016, aero, 3.0, true); gameMode = 'debrief';
    hud.showDebrief({ kind: 'landed', touchdown: { rating: 'BUTTER LANDING', grade: 'S', bonusPts: 650, sinkRateFpm: -135, centerlineErrM: 1.2, airspeedKts: 76, flapsDeg: 25, gearDown: true, rollDeg: 0.6, missionDone: true } }, aero, systems, missionMgr);
    renderScene(); return true;
  }
  return false;
}

const loop = new FixedStepLoop(stepSimulation, renderScene, 1 / 60);
window.__solstice = {
  aero, systems, ils, landingPhys, missionMgr, camRig, launchSortie, enterHangar, stepFrames: (n) => loop.stepFrames(n),
  getState: () => ({ mode: gameMode, cam: camRig.mode, ias: Math.round(aero.airspeedKts), alt: Math.round(aero.altitudeFt), hdg: Math.round(aero.headingDeg), fuel: Math.round(systems.fuelPct), airframe: Math.round(systems.airframePct), gearDown: aero.gearDown, flapsDeg: aero.flapsDeg, ilsActive: ils.ilsActive, papi: ils.papiSummary }),
};
if (shotName && applyStagedShot(shotName)) { /* staged */ } else if (autoStart) { launchSortie(); loop.start(); } else { enterHangar(); loop.start(); }
