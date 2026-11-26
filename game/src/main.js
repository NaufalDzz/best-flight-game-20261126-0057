// SOLSTICE WING main orchestrator: wires physics, systems, terrain, aircraft, HUD, audio & deterministic shot staging.

import * as THREE from 'three';
import { FixedStepLoop } from './fixed-step-loop.js';
import { FlightInputController } from './input-controls.js';
import { AerodynamicsModel } from './aerodynamics-stall.js';
import { FuelDamageSystems } from './fuel-damage-systems.js';
import { LandingCrashTelemetry, RUNWAY_27 } from './landing-crash-telemetry.js';
import { MissionsSortiesManager } from './missions-sorties.js';
import { TerrainWorldBuilder, getTerrainHeight } from './terrain-world.js';
import { AircraftBuilder } from './aircraft-builder.js';
import { FlightCameraRig } from './camera-rig.js';
import { CockpitHudRenderer } from './cockpit-hud.js';
import { AviationAudioSynth } from './audio-synth.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const autoStart = params.get('autostart') === '1';

const sceneCanvas = document.getElementById('scene-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: sceneCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 16 / 10, 0.25, 9500);

const world = new TerrainWorldBuilder(scene);
const aircraft = new AircraftBuilder(scene);
const aero = new AerodynamicsModel();
const systems = new FuelDamageSystems();
const telemetry = new LandingCrashTelemetry();
const missionMgr = new MissionsSortiesManager();
const camRig = new FlightCameraRig(camera);
const audio = new AviationAudioSynth();

let gameMode = 'hangar'; // 'hangar' | 'flying' | 'debrief'
let simTime = 0;

const hud = new CockpitHudRenderer({
  onSetCamera: (mode) => {
    camRig.setMode(mode);
    hud.setCameraButtonState(mode);
  },
  onOpenHangar: () => enterHangar(),
  onLaunchSortie: () => launchSortie(),
  onRetrySortie: () => launchSortie(),
  onNextSortie: () => {
    missionMgr.selectMission(missionMgr.selectedMissionIndex + 1);
    launchSortie();
  },
});

const input = new FlightInputController(sceneCanvas, {
  onFirstInteraction: () => audio.unlock(),
  onToggleGear: () => {
    if (gameMode !== 'flying') return;
    aero.gearDown = !aero.gearDown;
    missionMgr.pushRadio('SYS', aero.gearDown ? 'Landing gear extended — 3 green.' : 'Landing gear retracted.', 'normal');
  },
  onCycleFlaps: () => {
    if (gameMode !== 'flying') return;
    const steps = [0, 10, 25];
    aero.flapsDeg = steps[(steps.indexOf(aero.flapsDeg) + 1) % steps.length];
    missionMgr.pushRadio('SYS', `Flaps set to ${aero.flapsDeg}°.`, 'normal');
  },
  onCycleCamera: () => {
    if (gameMode !== 'flying') return;
    const m = camRig.cycleMode();
    hud.setCameraButtonState(m);
  },
  onSetCamera: (m) => {
    if (gameMode !== 'flying') return;
    camRig.setMode(m);
    hud.setCameraButtonState(m);
  },
  onToggleHangar: () => {
    if (gameMode === 'hangar') launchSortie();
    else enterHangar();
  },
  onTogglePause: () => loop.setPaused(!loop.paused),
  onAction: () => {
    if (gameMode === 'flying' && missionMgr.triggerAction(aero)) {
      audio.playGateChime();
    }
  },
  onRestart: () => launchSortie(),
});

function resizeAll() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  hud.resize(w, h);
}
window.addEventListener('resize', resizeAll);
resizeAll();

function enterHangar() {
  gameMode = 'hangar';
  world.setSkyTheme('golden');
  world.setMissionWaypoints(missionMgr.activeMission);
  // Park SW-9 Shearwater cleanly on Caldera Airfield apron tarmac
  aero.reset({
    x: -45,
    y: RUNWAY_27.elevationM + 1.85,
    z: -62,
    yawRad: -0.55,
    pitchRad: 0.03,
    rollRad: 0,
    speedKts: 0,
    throttle: 0.14,
    flapsDeg: 10,
    gearDown: true,
    onGround: true,
    groundY: RUNWAY_27.elevationM,
  });
  camRig.setMode('hangar');
  hud.showHangar(missionMgr);
}

function launchSortie() {
  audio.unlock();
  gameMode = 'flying';
  missionMgr.startSortie(aero, systems, telemetry);
  input.setThrottle(aero.throttle);
  world.setSkyTheme(missionMgr.activeMission.skyTheme);
  world.setMissionWaypoints(missionMgr.activeMission);
  camRig.setMode('chase');
  hud.setCameraButtonState('chase');
  hud.showFlightHud();
}

const runwayRefPos = new THREE.Vector3(RUNWAY_27.thresholdX, RUNWAY_27.elevationM, RUNWAY_27.centerZ);

function stepSimulation(dt) {
  simTime += dt;
  const sampled = input.sample(dt);

  if (gameMode === 'flying') {
    const env = {
      time: simTime,
      windVec: missionMgr.activeMission.windVec,
      getGroundHeight: getTerrainHeight,
    };

    aero.step(dt, sampled, env, systems);
    systems.step(dt, aero, runwayRefPos);
    telemetry.updateIls(aero);

    const wpEvent = missionMgr.step(dt, aero, systems);
    if (wpEvent) audio.playGateChime();

    const groundY = getTerrainHeight(aero.position.x, aero.position.z);
    const contact = telemetry.evaluateGroundContact(aero, systems, groundY, missionMgr.allWaypointsCleared);
    if (aero.onGround && aero.airspeedKts > 22) {
      aircraft.emitSmoke(aero.position, 2, 0xe8eff5);
    }

    if (contact) {
      if (contact.kind === 'crashed') {
        audio.playCrash();
        aircraft.emitSmoke(aero.position, 14, 0xff7038);
      } else {
        audio.playTouchdown();
      }
      gameMode = 'debrief';
      hud.showDebrief(contact, aero, systems, missionMgr);
    }
  }

  world.update(dt, simTime, missionMgr.currentWaypointIdx, telemetry.papiLamps);
  aircraft.update(dt, aero, sampled, systems, telemetry, camRig.mode === 'cockpit');
  camRig.update(dt, aero, simTime, false);
  audio.update(dt, aero, gameMode === 'flying');
}

function renderScene() {
  renderer.render(scene, camera);
  hud.renderFrame(aero, systems, telemetry, missionMgr, camera, gameMode);
}

// Deterministic scene staging for real in-engine screenshots (?shot=...)
function applyStagedShot(name) {
  if (name === 'chase_canyon') {
    missionMgr.selectMission(0);
    missionMgr.selectLoadout(1);
    launchSortie();
    // Stage SW-9 banking cleanly into Gate 3 -> Bridge Gate 4 down Redrock Canyon!
    missionMgr.currentWaypointIdx = 2;
    missionMgr.completedCount = 2;
    missionMgr.score = 1850;
    missionMgr.elapsedSec = 68;
    missionMgr.radioLog = [
      { sender: 'TOWER', text: 'Clean line through Gate 2 (+470 PTS · Corner bonus!)', tone: 'good' },
      { sender: 'TOWER', text: 'Hold 160 KT into Gate 3 — Bridge Arch Gate 4 dead ahead.', tone: 'normal' },
    ];
    systems.fuelPct = 68;
    systems.fuelKg = 231;
    systems.egtC = 718;
    systems.airframePct = 100;
    aero.reset({
      x: -1025,
      y: 105,
      z: -602,
      yawRad: 1.07,
      pitchRad: -0.018,
      rollRad: -0.22,
      speedKts: 164,
      throttle: 0.78,
      flapsDeg: 0,
      gearDown: false,
      groundY: getTerrainHeight(-1025, -602),
    });
    aero.vsiFpm = -240;
    aero.gLoad = 2.1;
    aero.aoaDeg = 5.8;
    aero.energyRateKts = 4;
    aero.turnEfficiency = 'OPTIMAL CORNER';
    input.setThrottle(0.78);
    camRig.setMode('chase');
    hud.setCameraButtonState('chase');
    world.update(0.016, 1.2, missionMgr.currentWaypointIdx, telemetry.papiLamps);
    aircraft.update(0.016, aero, { pitch: 0.15, roll: 0.25, yaw: 0, throttle: 0.78, airbrake: false }, systems, telemetry, false);
    camRig.update(0.016, aero, 1.2, true);
    systems.step(0.016, aero, runwayRefPos);
    telemetry.updateIls(aero);
    renderScene();
    return true;
  }

  if (name === 'cockpit_ils') {
    missionMgr.selectMission(1);
    missionMgr.selectLoadout(1);
    launchSortie();
    missionMgr.currentWaypointIdx = 1;
    missionMgr.completedCount = 1;
    missionMgr.score = 940;
    missionMgr.elapsedSec = 94;
    missionMgr.radioLog = [
      { sender: 'APP', text: 'ILS RWY 27 locked — wind 355° at 12 KT crosswind.', tone: 'normal' },
      { sender: 'SYS', text: 'BINGO FUEL 24% · Gear down 3 green · Flaps 20°.', tone: 'warn' },
    ];
    systems.fuelPct = 24;
    systems.fuelKg = 81.6;
    systems.egtC = 635;
    systems.airframePct = 94;
    aero.reset({
      x: 785,
      y: 45.2,
      z: 0,
      yawRad: Math.PI / 2,
      pitchRad: -0.042,
      rollRad: 0.02,
      speedKts: 88,
      throttle: 0.44,
      flapsDeg: 20,
      gearDown: true,
      vy: -2.15,
      groundY: getTerrainHeight(785, 0),
    });
    aero.vsiFpm = -420;
    aero.aoaDeg = 7.4;
    aero.gLoad = 1.05;
    aero.turnEfficiency = 'STABLE CRUISE';
    input.setThrottle(0.44);
    telemetry.updateIls(aero);
    systems.step(0.016, aero, runwayRefPos);
    camRig.setMode('cockpit');
    hud.setCameraButtonState('cockpit');
    world.update(0.016, 2.4, missionMgr.currentWaypointIdx, telemetry.papiLamps);
    aircraft.update(0.016, aero, { pitch: 0.12, roll: -0.08, yaw: 0.1, throttle: 0.44, airbrake: false }, systems, telemetry, true);
    camRig.update(0.016, aero, 2.4, true);
    renderScene();
    return true;
  }

  if (name === 'hangar_briefing') {
    missionMgr.selectMission(0);
    missionMgr.selectLoadout(1);
    enterHangar();
    // Sunlit apron angle looking out past the aircraft toward Mount Solstice, sky & crimson hangar
    aero.reset({
      x: -25,
      y: RUNWAY_27.elevationM + 1.85,
      z: -54,
      yawRad: 2.35,
      pitchRad: 0.03,
      rollRad: 0,
      speedKts: 0,
      throttle: 0.14,
      flapsDeg: 10,
      gearDown: true,
      onGround: true,
      groundY: RUNWAY_27.elevationM,
    });
    camRig.hangarAngle = -0.82;
    world.update(0.016, 0.5, 0, telemetry.papiLamps);
    aircraft.update(0.016, aero, { pitch: 0, roll: 0, yaw: 0, throttle: 0.14, airbrake: false }, systems, telemetry, false);
    camRig.update(0.016, aero, 0.5, true);
    renderScene();
    return true;
  }

  if (name === 'landing_debrief') {
    missionMgr.selectMission(0);
    missionMgr.selectLoadout(1);
    launchSortie();
    missionMgr.currentWaypointIdx = missionMgr.activeMission.waypoints.length;
    missionMgr.completedCount = missionMgr.activeMission.waypoints.length;
    missionMgr.allWaypointsCleared = true;
    missionMgr.score = 3420;
    missionMgr.elapsedSec = 148;
    missionMgr.radioLog = [
      { sender: 'TOWER', text: 'Touchdown confirmed RWY 27 — −135 FPM butter flare!', tone: 'good' },
    ];
    systems.fuelPct = 34;
    systems.fuelKg = 115.6;
    systems.egtC = 540;
    systems.airframePct = 98;
    aero.reset({
      x: 115,
      y: RUNWAY_27.elevationM + 1.85,
      z: 1.2,
      yawRad: Math.PI / 2,
      pitchRad: 0.04,
      rollRad: 0,
      speedKts: 26,
      throttle: 0.05,
      flapsDeg: 25,
      gearDown: true,
      airbrake: true,
      onGround: true,
      groundY: RUNWAY_27.elevationM,
    });
    aero.maxGLoad = 3.4;
    camRig.setMode('landing');
    hud.setCameraButtonState('landing');
    aircraft.emitSmoke(new THREE.Vector3(140, RUNWAY_27.elevationM + 1.4, 1.2), 10, 0xf2f6fa);
    world.update(0.016, 3.0, missionMgr.currentWaypointIdx, telemetry.papiLamps);
    aircraft.update(0.016, aero, { pitch: 0, roll: 0, yaw: 0, throttle: 0.05, airbrake: true }, systems, telemetry, false);
    camRig.update(0.016, aero, 3.0, true);
    gameMode = 'debrief';
    hud.showDebrief({
      kind: 'landed',
      touchdown: {
        rating: 'BUTTER LANDING',
        grade: 'S',
        bonusPts: 650,
        sinkRateFpm: -135,
        centerlineErrM: 1.2,
        airspeedKts: 76,
        flapsDeg: 25,
        gearDown: true,
        rollDeg: 0.6,
        missionDone: true,
      },
    }, aero, systems, missionMgr);
    renderScene();
    return true;
  }

  return false;
}

const loop = new FixedStepLoop(stepSimulation, renderScene, 1 / 60);

// Expose deterministic QA & testing interface
window.__solstice = {
  aero,
  systems,
  telemetry,
  missionMgr,
  camRig,
  launchSortie,
  enterHangar,
  stepFrames: (n) => loop.stepFrames(n),
  getState: () => ({
    mode: gameMode,
    cam: camRig.mode,
    ias: Math.round(aero.airspeedKts),
    alt: Math.round(aero.altitudeFt),
    hdg: Math.round(aero.headingDeg),
    fuel: Math.round(systems.fuelPct),
    airframe: Math.round(systems.airframePct),
    gearDown: aero.gearDown,
    flapsDeg: aero.flapsDeg,
    ilsActive: telemetry.ilsActive,
    papi: telemetry.papiSummary,
  }),
};

if (shotName && applyStagedShot(shotName)) {
  // Staged deterministic render complete; no uncontrolled drift while screenshot is captured
} else if (autoStart) {
  launchSortie();
  loop.start();
} else {
  enterHangar();
  loop.start();
}
