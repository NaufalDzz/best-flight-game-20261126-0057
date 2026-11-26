// Flight Glass HUD (pitch ladder, velocity vector, tapes, target chevron, ILS), Nav Radar, Hangar & Debrief UI.

import * as THREE from 'three';
import { RUNWAY_27 } from './landing-crash-telemetry.js';
import { LOADOUT_PRESETS, MISSIONS } from './missions-sorties.js';

function cardinalFromDeg(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(((deg % 360) / 45)) % 8];
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export class CockpitHudRenderer {
  constructor(callbacks) {
    this.callbacks = callbacks;

    this.hudCanvas = document.getElementById('hud-canvas');
    this.hudCtx = this.hudCanvas.getContext('2d');
    this.radarCanvas = document.getElementById('radar-canvas');
    this.radarCtx = this.radarCanvas.getContext('2d');

    this.el = {
      hudTop: document.getElementById('hud-top'),
      hudBottom: document.getElementById('hud-bottom'),
      alertBanner: document.getElementById('alert-banner'),
      missionBadge: document.getElementById('mission-badge'),
      missionTitle: document.getElementById('mission-title'),
      missionTimer: document.getElementById('mission-timer'),
      hdgVal: document.getElementById('hud-hdg-val'),
      hdgCard: document.getElementById('hud-hdg-card'),
      missionGoal: document.getElementById('mission-goal'),
      progressFill: document.getElementById('mission-progress-fill'),
      scoreReadout: document.getElementById('score-readout'),
      radioFeed: document.getElementById('radio-feed'),
      radarWind: document.getElementById('radar-wind'),
      radarDivert: document.getElementById('radar-divert'),
      disciplineBadge: document.getElementById('discipline-badge'),
      ias: document.getElementById('hud-ias'),
      alt: document.getElementById('hud-alt'),
      vsi: document.getElementById('hud-vsi'),
      aoa: document.getElementById('hud-aoa'),
      gload: document.getElementById('hud-gload'),
      energy: document.getElementById('hud-energy'),
      thr: document.getElementById('hud-thr'),
      chipFlaps: document.getElementById('chip-flaps'),
      chipGear: document.getElementById('chip-gear'),
      chipBrake: document.getElementById('chip-brake'),
      chipIls: document.getElementById('chip-ils'),
      divertStatus: document.getElementById('divert-status'),
      barFuel: document.getElementById('bar-fuel'),
      valFuel: document.getElementById('val-fuel'),
      barEgt: document.getElementById('bar-egt'),
      valEgt: document.getElementById('val-egt'),
      barFrame: document.getElementById('bar-frame'),
      valFrame: document.getElementById('val-frame'),
      papi: document.getElementById('hud-papi'),
      divertFuel: document.getElementById('hud-divert-fuel'),
      hangarOverlay: document.getElementById('hangar-overlay'),
      missionCards: document.getElementById('mission-cards'),
      loadoutCards: document.getElementById('loadout-cards'),
      loadoutSummary: document.getElementById('loadout-summary'),
      hangarWind: document.getElementById('hangar-wind'),
      debriefOverlay: document.getElementById('debrief-overlay'),
      debriefEyebrow: document.getElementById('debrief-eyebrow'),
      debriefTitle: document.getElementById('debrief-title'),
      debriefSub: document.getElementById('debrief-subtitle'),
      debriefGrade: document.getElementById('debrief-grade'),
      debriefMetrics: document.getElementById('debrief-metrics'),
      debriefBreakdown: document.getElementById('debrief-breakdown'),
    };

    this._proj = new THREE.Vector3();
    this._bindButtons();
  }

  _bindButtons() {
    document.querySelectorAll('.cam-btn[data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => this.callbacks.onSetCamera(btn.dataset.cam));
    });
    document.getElementById('btn-hangar').addEventListener('click', () => this.callbacks.onOpenHangar());
    document.getElementById('btn-launch-sortie').addEventListener('click', () => this.callbacks.onLaunchSortie());
    document.getElementById('btn-retry-sortie').addEventListener('click', () => this.callbacks.onRetrySortie());
    document.getElementById('btn-next-sortie').addEventListener('click', () => this.callbacks.onNextSortie());
    document.getElementById('btn-open-hangar').addEventListener('click', () => this.callbacks.onOpenHangar());
  }

  resize(width, height) {
    this.hudCanvas.width = width;
    this.hudCanvas.height = height;
  }

  setCameraButtonState(camMode) {
    document.body.classList.toggle('cockpit-mode', camMode === 'cockpit');
    document.querySelectorAll('.cam-btn[data-cam]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cam === camMode);
    });
  }

  showHangar(missionMgr) {
    this.el.hangarOverlay.classList.remove('hidden');
    this.el.debriefOverlay.classList.add('hidden');
    this.el.hudTop.classList.add('hidden');
    this.el.hudBottom.classList.add('hidden');
    this.el.alertBanner.classList.add('hidden');
    this.renderHangarLists(missionMgr);
  }

  renderHangarLists(missionMgr) {
    this.el.hangarWind.textContent = missionMgr.activeMission.windLabel;

    this.el.missionCards.innerHTML = MISSIONS.map((m, idx) => `
      <div class="mission-card ${idx === missionMgr.selectedMissionIndex ? 'selected' : ''}" data-midx="${idx}">
        <div class="mc-top">
          <span class="badge-amber">${m.code}</span>
          <span class="pod-sub">${m.difficulty}</span>
        </div>
        <div class="mc-title">${m.name}</div>
        <div class="mc-desc">${m.summary}</div>
        <div class="mc-meta">
          <span>WIND ${m.windLabel}</span>
          <span>${m.waypoints.length} WP + LAND</span>
        </div>
      </div>
    `).join('');

    this.el.missionCards.querySelectorAll('.mission-card').forEach((card) => {
      card.addEventListener('click', () => {
        missionMgr.selectMission(Number(card.dataset.midx));
        this.renderHangarLists(missionMgr);
      });
    });

    this.el.loadoutCards.innerHTML = LOADOUT_PRESETS.map((l, idx) => `
      <div class="loadout-card ${idx === missionMgr.selectedLoadoutIndex ? 'selected' : ''}" data-lidx="${idx}">
        <div class="lc-top">
          <span>${l.name}</span>
          <span class="badge-green">${l.badge}</span>
        </div>
        <div class="lc-sub">${l.desc}</div>
      </div>
    `).join('');

    this.el.loadoutCards.querySelectorAll('.loadout-card').forEach((card) => {
      card.addEventListener('click', () => {
        missionMgr.selectLoadout(Number(card.dataset.lidx));
        this.renderHangarLists(missionMgr);
      });
    });

    const l = missionMgr.activeLoadout;
    this.el.loadoutSummary.innerHTML = `
      <div>FUEL LOAD: <strong>${l.fuelPct}%</strong></div>
      <div>ENDURANCE: <strong>${l.enduranceLabel}</strong></div>
      <div>MAX CLIMB: <strong>${l.climbLabel}</strong></div>
      <div>CLEAN STALL: <strong>${l.stallLabel}</strong></div>
    `;
  }

  showFlightHud() {
    this.el.hangarOverlay.classList.add('hidden');
    this.el.debriefOverlay.classList.add('hidden');
    this.el.hudTop.classList.remove('hidden');
    this.el.hudBottom.classList.remove('hidden');
  }

  showDebrief(outcome, aero, systems, missionMgr) {
    this.el.hangarOverlay.classList.add('hidden');
    this.el.debriefOverlay.classList.remove('hidden');
    this.el.hudTop.classList.remove('hidden');
    this.el.hudBottom.classList.add('hidden');
    this.el.alertBanner.classList.add('hidden');

    const card = this.el.debriefOverlay.querySelector('.debrief-card');
    if (outcome.kind === 'crashed') {
      const c = outcome.crash;
      card.classList.add('crash');
      this.el.debriefEyebrow.textContent = `CRASH FORENSICS · ${c.causeCode}`;
      this.el.debriefTitle.textContent = c.title;
      this.el.debriefSub.textContent = c.detail;
      this.el.debriefGrade.className = 'grade-seal grade-f';
      this.el.debriefGrade.textContent = 'X';

      this.el.debriefMetrics.innerHTML = `
        <div class="dm-box"><span>IMPACT SINK</span><strong>${c.sinkRateFpm} FPM</strong></div>
        <div class="dm-box"><span>AIRSPEED</span><strong>${c.airspeedKts} KT</strong></div>
        <div class="dm-box"><span>ANGLE OF ATTACK</span><strong>${c.aoaDeg}°</strong></div>
        <div class="dm-box"><span>LANDING GEAR</span><strong>${c.gearDown ? 'LOCKED' : 'RETRACTED'}</strong></div>
      `;
      this.el.debriefBreakdown.innerHTML = `
        <div class="db-row bad"><span>Primary Failure Cause</span><strong>${c.causeCode}</strong></div>
        <div class="db-row"><span>Bank Angle at Impact</span><strong>${c.rollDeg}°</strong></div>
        <div class="db-row"><span>Fuel Remaining</span><strong>${c.fuelPct}%</strong></div>
        <div class="db-row"><span>Pilot Correction Tip</span><strong>${c.gearDown ? 'Hold 80-95 KT & flare under −300 FPM' : 'Lower gear (G) and flaps (V) on final'}</strong></div>
      `;
    } else {
      const td = outcome.touchdown;
      card.classList.remove('crash');
      this.el.debriefEyebrow.textContent = `${missionMgr.activeMission.code} · ${missionMgr.activeMission.name} · RWY 27`;
      this.el.debriefTitle.textContent = `SORTIE COMPLETE — ${td.rating}`;
      this.el.debriefSub.textContent = `Touched down cleanly on Caldera Runway 27 at ${td.sinkRateFpm} FPM (${td.centerlineErrM}m off centerline) with flaps ${td.flapsDeg}° and gear locked.`;
      this.el.debriefGrade.className = `grade-seal ${td.grade === 'S' ? 'grade-s' : 'grade-a'}`;
      this.el.debriefGrade.textContent = td.grade;

      const totalScore = missionMgr.score + td.bonusPts + Math.round(systems.fuelPct * 8);
      this.el.debriefMetrics.innerHTML = `
        <div class="dm-box"><span>TOUCHDOWN SINK</span><strong>${td.sinkRateFpm} FPM</strong></div>
        <div class="dm-box"><span>CENTERLINE ERR</span><strong>${td.centerlineErrM} M</strong></div>
        <div class="dm-box"><span>FUEL REMAINING</span><strong>${Math.round(systems.fuelPct)}%</strong></div>
        <div class="dm-box"><span>TOTAL SCORE</span><strong>${totalScore.toLocaleString()}</strong></div>
      `;
      this.el.debriefBreakdown.innerHTML = `
        <div class="db-row"><span>Sortie Objectives Cleared</span><strong>${missionMgr.completedCount} / ${missionMgr.activeMission.waypoints.length} COMPLETE</strong></div>
        <div class="db-row"><span>Landing Grade Bonus (${td.rating})</span><strong>+${td.bonusPts} PTS</strong></div>
        <div class="db-row"><span>Airframe Integrity · Peak G-Load</span><strong>${Math.round(systems.airframePct)}% · +${aero.maxGLoad.toFixed(1)}G</strong></div>
        <div class="db-row"><span>Touchdown Speed · Configuration</span><strong>${td.airspeedKts} KT · FLAPS ${td.flapsDeg}° · GEAR DOWN</strong></div>
      `;
    }
  }

  renderFrame(aero, systems, telemetry, missionMgr, camera, mode) {
    // 1. Update DOM telemetry pods
    const m = missionMgr.activeMission;
    const wp = missionMgr.getActiveWaypoint();
    const hdg = Math.round(aero.headingDeg) % 360;

    this.el.missionBadge.textContent = m.code;
    this.el.missionTitle.textContent = m.name;
    this.el.missionTimer.textContent = fmtTime(missionMgr.elapsedSec);
    this.el.hdgVal.textContent = `${String(hdg).padStart(3, '0')}°`;
    this.el.hdgCard.textContent = cardinalFromDeg(hdg);
    this.el.missionGoal.textContent = wp ? wp.label : 'LAND CALDERA RWY 27';
    this.el.progressFill.style.width = `${missionMgr.getProgressPct()}%`;
    this.el.scoreReadout.textContent = `${missionMgr.score.toLocaleString()} PTS`;

    this.el.radarWind.textContent = `WIND ${m.windLabel}`;
    this.el.radarDivert.textContent = `RWY27 ${systems.divertDistNm.toFixed(1)} NM`;

    this.el.ias.innerHTML = `${Math.round(aero.airspeedKts)}<small>KT</small>`;
    this.el.alt.innerHTML = `${Math.round(aero.altitudeFt)}<small>FT</small>`;
    const vsi = Math.round(aero.vsiFpm / 10) * 10;
    this.el.vsi.innerHTML = `${vsi >= 0 ? '+' : ''}${vsi}<small>FPM</small>`;

    this.el.aoa.textContent = `${aero.aoaDeg.toFixed(1)}°`;
    this.el.gload.textContent = `${aero.gLoad >= 0 ? '+' : ''}${aero.gLoad.toFixed(1)}G`;
    const er = Math.round(aero.energyRateKts);
    this.el.energy.textContent = `${er >= 0 ? '+' : ''}${er} KT/S`;
    this.el.thr.textContent = `${Math.round(aero.throttle * 100)}%`;

    this.el.disciplineBadge.textContent = aero.turnEfficiency;
    this.el.disciplineBadge.className = aero.stalling
      ? 'badge-red'
      : aero.stallWarning || aero.turnEfficiency === 'HIGH BLEED'
        ? 'badge-amber'
        : 'badge-green';

    this.el.chipFlaps.textContent = `FLAPS ${aero.flapsDeg}°`;
    this.el.chipFlaps.className = `chip ${aero.flapsDeg > 0 ? 'active' : ''}`;
    this.el.chipGear.textContent = aero.gearDown ? 'GEAR DOWN' : 'GEAR UP';
    this.el.chipGear.className = `chip ${aero.gearDown ? 'active' : ''}`;
    this.el.chipBrake.textContent = aero.airbrake ? 'AIRBRAKE ON' : 'BRAKE OFF';
    this.el.chipBrake.className = `chip ${aero.airbrake ? 'warn' : ''}`;
    this.el.chipIls.classList.toggle('hidden', !telemetry.ilsActive);
    this.el.chipIls.className = `chip ${telemetry.ilsActive ? 'active' : 'hidden'}`;

    // Fuel / EGT / Airframe bars
    const fuelPct = Math.max(0, Math.min(100, systems.fuelPct));
    this.el.barFuel.style.width = `${fuelPct}%`;
    this.el.barFuel.className = `bar-fill ${fuelPct <= systems.bingoPct ? 'fill-red' : 'fill-amber'}`;
    this.el.valFuel.textContent = `${Math.round(fuelPct)}% · ${systems.enduranceMin.toFixed(1)}m`;

    const egtNorm = Math.max(0, Math.min(100, ((systems.egtC - 350) / 620) * 100));
    this.el.barEgt.style.width = `${egtNorm}%`;
    this.el.barEgt.className = `bar-fill ${systems.overheatWarn ? 'fill-red' : 'fill-cyan'}`;
    this.el.valEgt.textContent = `${Math.round(systems.egtC)}°C`;

    this.el.barFrame.style.width = `${systems.airframePct}%`;
    this.el.barFrame.className = `bar-fill ${systems.airframePct < 70 ? 'fill-red' : 'fill-green'}`;
    this.el.valFrame.textContent = `${Math.round(systems.airframePct)}%`;

    this.el.divertStatus.textContent = systems.divertStatus;
    this.el.divertStatus.className = systems.divertStatus === 'DIVERT OK'
      ? 'badge-cyan'
      : systems.divertStatus === 'BINGO FUEL' || systems.divertStatus === 'CAUTION SYS'
        ? 'badge-amber'
        : 'badge-red';

    this.el.papi.textContent = telemetry.ilsActive ? `PAPI: ${telemetry.papiSummary}` : 'PAPI: STBY';
    this.el.divertFuel.textContent = `REQ RWY27: ${systems.divertFuelReqPct}%`;

    // Radio callout lines
    this.el.radioFeed.innerHTML = missionMgr.radioLog.map((item) => `
      <div class="radio-line ${item.tone}"><b>${item.sender}:</b> ${item.text}</div>
    `).join('');

    // Alert banner priority
    if (mode === 'flying') {
      if (aero.stalling) {
        this._setBanner('STALL WARNING — LOWER NOSE & ADD THROTTLE', '');
      } else if (systems.overheatWarn) {
        this._setBanner('ENGINE EGT OVERHEAT — REDUCE THROTTLE BELOW 90%', '');
      } else if (systems.fuelPct <= systems.bingoPct && telemetry.ilsActive) {
        this._setBanner(`BINGO FUEL ${Math.round(systems.fuelPct)}% · RWY 27 ILS LOCKED · PAPI ${telemetry.papiSummary}`, 'caution');
      } else if (systems.fuelPct <= systems.bingoPct) {
        this._setBanner(`BINGO FUEL ${Math.round(systems.fuelPct)}% — DIVERT TO CALDERA RWY 27 (${systems.divertDistNm.toFixed(1)} NM)`, 'caution');
      } else {
        this.el.alertBanner.classList.add('hidden');
      }
    }

    // 2. Render tactical radar minimap
    this._drawRadar(aero, missionMgr);

    // 3. Render center translucent glass HUD canvas
    this._drawGlassHud(aero, telemetry, missionMgr, camera, mode);
  }

  _setBanner(text, cls) {
    this.el.alertBanner.textContent = text;
    this.el.alertBanner.className = `alert-banner ${cls}`;
  }

  _drawRadar(aero, missionMgr) {
    const ctx = this.radarCtx;
    const w = this.radarCanvas.width;
    const h = this.radarCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = 0.036; // world meters -> radar px

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#071420';
    ctx.fillRect(0, 0, w, h);

    // Range rings
    ctx.strokeStyle = 'rgba(84, 184, 240, 0.22)';
    ctx.lineWidth = 1;
    for (const r of [26, 52, 76]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    const toRadar = (wx, wz) => {
      const dx = (wx - aero.position.x) * scale;
      const dz = (wz - aero.position.z) * scale;
      // Rotate so player's heading is always UP on radar!
      const rad = (aero.headingDeg * Math.PI) / 180;
      const rx = dx * Math.cos(rad) + dz * Math.sin(rad);
      const ry = -dx * Math.sin(rad) + dz * Math.cos(rad);
      return [cx + rx, cy + ry];
    };

    // Runway 27 strip on radar
    const [r1x, r1y] = toRadar(RUNWAY_27.thresholdX, 0);
    const [r2x, r2y] = toRadar(RUNWAY_27.endX, 0);
    ctx.strokeStyle = '#4ef2b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(r1x, r1y);
    ctx.lineTo(r2x, r2y);
    ctx.stroke();

    // Divert dashed vector to RWY 27
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(78, 242, 184, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(r1x, r1y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Mission waypoints
    const wps = missionMgr.activeMission.waypoints;
    for (let i = missionMgr.currentWaypointIdx; i < wps.length; i++) {
      const wp = wps[i];
      const [px, py] = toRadar(wp.x, wp.z);
      const isNext = i === missionMgr.currentWaypointIdx;
      ctx.fillStyle = isNext ? '#ffb838' : '#58b8eb';
      ctx.beginPath();
      ctx.arc(px, py, isNext ? 4.5 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player aircraft triangle at center
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx - 5, cy + 5);
    ctx.lineTo(cx + 5, cy + 5);
    ctx.closePath();
    ctx.fill();
  }

  _drawGlassHud(aero, telemetry, missionMgr, camera, mode) {
    const ctx = this.hudCtx;
    const w = this.hudCanvas.width;
    const h = this.hudCanvas.height;
    ctx.clearRect(0, 0, w, h);
    if (mode !== 'flying') return;

    const cx = w / 2;
    const isCockpit = document.body.classList.contains('cockpit-mode');
    const cy = isCockpit ? h * 0.36 : h * 0.46;

    // 1. Translucent Green-Cyan Aviation Pitch Ladder & Roll Horizon
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((-aero.rollDeg * Math.PI) / 180);
    const pxPerDeg = 5.2;
    const pOff = aero.pitchDeg * pxPerDeg;

    ctx.strokeStyle = 'rgba(98, 250, 196, 0.72)';
    ctx.fillStyle = 'rgba(98, 250, 196, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.font = 'bold 11px monospace';

    for (let deg = -20; deg <= 20; deg += 10) {
      const y = pOff - deg * pxPerDeg;
      if (Math.abs(y) > 105) continue;
      const halfW = deg === 0 ? 78 : 42;
      const gap = 22;
      if (deg < 0) ctx.setLineDash([5, 4]);
      else ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(-halfW, y);
      ctx.lineTo(-gap, y);
      ctx.moveTo(gap, y);
      ctx.lineTo(halfW, y);
      ctx.stroke();
      if (deg !== 0) {
        ctx.textAlign = 'right';
        ctx.fillText(`${deg > 0 ? '+' : ''}${deg}`, -halfW - 5, y + 4);
        ctx.textAlign = 'left';
        ctx.fillText(`${deg > 0 ? '+' : ''}${deg}`, halfW + 5, y + 4);
      }
    }
    ctx.setLineDash([]);
    ctx.restore();

    // Center Velocity Vector / Flight Path Marker
    ctx.strokeStyle = '#62fac4';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.moveTo(cx - 20, cy);
    ctx.lineTo(cx - 8, cy);
    ctx.moveTo(cx + 8, cy);
    ctx.lineTo(cx + 20, cy);
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx, cy - 16);
    ctx.stroke();

    // 2. Vertical Airspeed Tape (left of center) & Altitude Tape (right of center)
    this._drawTape(ctx, cx - 178, cy, 'IAS', aero.airspeedKts, 20, 'right');
    this._drawTape(ctx, cx + 178, cy, 'ALT', aero.altitudeFt, 100, 'left');

    // 3. ILS Glideslope & Localizer Diamonds when locked on Runway 27
    if (telemetry.ilsActive) {
      // Glideslope bar on right of center
      const gsX = cx + 124;
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(gsX, cy - 58);
      ctx.lineTo(gsX, cy + 58);
      ctx.stroke();
      const gsY = cy + telemetry.glideslopeDots * 26;
      this._drawDiamond(ctx, gsX, gsY, 7, '#ffd166');

      // Localizer bar below center
      const locY = cy + 92;
      ctx.beginPath();
      ctx.moveTo(cx - 64, locY);
      ctx.lineTo(cx + 64, locY);
      ctx.stroke();
      const locX = cx - telemetry.localizerDots * 28;
      this._drawDiamond(ctx, locX, locY, 7, '#4ef2b8');
    }

    // 4. 3D-Projected Waypoint / Target Ring Lead Marker
    const wp = missionMgr.getActiveWaypoint();
    if (wp) {
      this._proj.set(wp.x, wp.y, wp.z).project(camera);
      if (this._proj.z < 1) {
        const sx = (this._proj.x * 0.5 + 0.5) * w;
        const sy = (-this._proj.y * 0.5 + 0.5) * h;
        const clampedX = Math.max(46, Math.min(w - 46, sx));
        const clampedY = Math.max(106, Math.min(h - 140, sy));
        const distM = Math.hypot(aero.position.x - wp.x, aero.position.y - wp.y, aero.position.z - wp.z);

        ctx.save();
        ctx.strokeStyle = '#ffbe42';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(clampedX - 14, clampedY - 14, 28, 28);
        ctx.fillStyle = '#ffe29c';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${wp.kind === 'runway' ? 'RWY 27' : `WP ${wp.id}`} · ${Math.round(distM)}m`, clampedX, clampedY - 20);
        ctx.restore();
      }
    }
  }

  _drawTape(ctx, x, cy, label, value, step, align) {
    ctx.save();
    ctx.strokeStyle = 'rgba(98, 250, 196, 0.52)';
    ctx.fillStyle = 'rgba(11, 20, 30, 0.55)';
    const boxW = 54;
    const boxX = align === 'right' ? x - boxW : x;
    ctx.fillRect(boxX, cy - 72, boxW, 144);
    ctx.strokeRect(boxX, cy - 72, boxW, 144);

    ctx.fillStyle = '#a8ffe0';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, boxX + boxW / 2, cy - 78);

    const base = Math.floor(value / step) * step;
    const pxPerStep = 28;
    ctx.font = 'bold 10.5px monospace';
    for (let k = -2; k <= 3; k++) {
      const v = base + k * step;
      if (v < 0) continue;
      const dy = (value - v) / step * pxPerStep;
      const ty = cy + dy;
      if (ty < cy - 64 || ty > cy + 64) continue;
      ctx.fillStyle = 'rgba(195, 255, 232, 0.78)';
      ctx.fillText(`${v}`, boxX + boxW / 2, ty + 3);
    }

    // Center readout highlight
    ctx.fillStyle = 'rgba(10, 18, 28, 0.92)';
    ctx.strokeStyle = '#62fac4';
    ctx.lineWidth = 1.6;
    ctx.fillRect(boxX - 3, cy - 11, boxW + 6, 22);
    ctx.strokeRect(boxX - 3, cy - 11, boxW + 6, 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`${Math.round(value)}`, boxX + boxW / 2, cy + 4);
    ctx.restore();
  }

  _drawDiamond(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    ctx.fill();
  }
}
