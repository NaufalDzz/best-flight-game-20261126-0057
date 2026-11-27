// Flight avionics HUD: translucent emerald pitch ladder, IAS/ALT tapes, ILS diamonds, 4-zone systems & radio comms.
import * as THREE from 'three';
import { TacticalNavRadar } from './nav-radar.js';
import { DebriefOverlayUi } from './debrief-overlay.js';
import { HangarLoadoutUi } from '../missions/loadout-hangar.js';

const card = (d) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((d % 360) / 45) % 8];
const fmtT = (s) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, '0')}:${String(Math.floor(Math.max(0, s)) % 60).padStart(2, '0')}`;

export class AvionicsHudRenderer {
  constructor(cb) {
    this.hudCanvas = document.getElementById('hud-canvas');
    this.hudCtx = this.hudCanvas.getContext('2d');
    this._proj = new THREE.Vector3();
    const hR = document.getElementById('hud-root'), mR = document.getElementById('modal-root');
    hR.innerHTML = `<header class="hud-layer hud-top"><div class="glass-pod radar-pod"><div class="pod-header"><span class="pod-tag">NAV RADAR</span><span class="pod-sub">3.5 NM</span></div><canvas class="radar-canvas" width="160" height="126"></canvas><div class="radar-footer"><span data-b="rWind"></span><span data-b="rDiv"></span></div></div><div class="glass-pod mission-pod"><div class="mission-row"><span class="badge-amber" data-b="mCode"></span><span class="mission-name" data-b="mTitle"></span><span class="mono-strong" data-b="mTime"></span></div><div class="compass-strip"><span class="compass-label">HDG</span><span class="compass-value" data-b="hdg"></span><span class="compass-card" data-b="card"></span><span class="sep">|</span><span class="mission-goal" data-b="goal"></span></div><div class="progress-track"><div class="progress-fill" data-b="prog"></div></div></div><div class="glass-pod radio-pod"><div class="pod-header"><span class="pod-tag">COMMS · 121.8</span><span class="score-pill" data-b="score"></span></div><div class="radio-feed" data-b="radio"></div><div class="pod-keyhint"><button class="mini-link" data-act="cam">VIEW: <b data-b="camLbl">CHASE</b> [C]</button><button class="mini-link" data-act="hangar">HANGAR [M]</button></div></div></header><div class="alert-banner hidden" data-b="banner"></div><footer class="hud-layer hud-bottom"><div class="glass-pod flight-pod"><div class="pod-header"><span class="pod-tag">SW-9 SHEARWATER</span><span class="badge-green" data-b="disc"></span></div><div class="metric-grid-3"><div class="metric-box"><span class="m-label">AIRSPEED</span><span class="m-val" data-b="ias"></span></div><div class="metric-box"><span class="m-label">ALTITUDE</span><span class="m-val" data-b="alt"></span></div><div class="metric-box"><span class="m-label">VSI</span><span class="m-val" data-b="vsi"></span></div></div><div class="discipline-row"><span>AOA <strong data-b="aoa"></strong></span><span>LOAD <strong data-b="gload"></strong></span><span>THR <strong data-b="thr"></strong></span><span>ENGY <strong data-b="engy"></strong></span></div><div class="config-chips"><span class="chip" data-b="flaps"></span><span class="chip" data-b="gear"></span><span class="chip" data-b="brake"></span><span class="chip hidden" data-b="ils">ILS LOCK</span></div></div><div class="controls-pill"><b>WASD</b> Flight · <b>Shift/Ctrl</b> Thr · <b>Space</b> Drop · <b>G</b> Gear · <b>V</b> Flaps · <b>C</b> View · <b>M</b> Hangar</div><div class="glass-pod systems-pod"><div class="pod-header"><span class="pod-tag">SYSTEMS &amp; DIVERT</span><span class="badge-cyan" data-b="divSt"></span></div><div class="bar-row"><span class="bar-label">FUEL</span><div class="bar-track"><div class="bar-fill fill-amber" data-b="bFuel"></div></div><span class="bar-val" data-b="vFuel"></span></div><div class="bar-row"><span class="bar-label">EGT</span><div class="bar-track"><div class="bar-fill fill-cyan" data-b="bEgt"></div></div><span class="bar-val" data-b="vEgt"></span></div><div class="bar-row"><span class="bar-label">FRAME</span><div class="bar-track"><div class="bar-fill fill-green" data-b="bFrm"></div></div><span class="bar-val" data-b="vFrm"></span></div><div class="zones-row" data-b="zones"></div><div class="systems-footer"><span data-b="papi"></span><span data-b="req"></span></div></div></footer>`;
    this.hudTop = hR.querySelector('.hud-top'); this.hudBottom = hR.querySelector('.hud-bottom');
    this.el = {}; hR.querySelectorAll('[data-b]').forEach((n) => { this.el[n.dataset.b] = n; });
    this.radar = new TacticalNavRadar(hR.querySelector('.radar-canvas'));
    this.hangar = new HangarLoadoutUi(mR, cb); this.debrief = new DebriefOverlayUi(mR, cb);
    hR.querySelector('[data-act="cam"]').addEventListener('click', () => cb.onCycleCamera?.());
    hR.querySelector('[data-act="hangar"]').addEventListener('click', () => cb.onOpenHangar?.());
  }

  resize(w, h) { this.hudCanvas.width = w; this.hudCanvas.height = h; }
  setCameraMode(m) { document.body.classList.toggle('cockpit-mode', m === 'cockpit'); this.el.camLbl.textContent = m.toUpperCase(); }
  showHangar(mgr) { this.hudTop.classList.add('hidden'); this.hudBottom.classList.add('hidden'); this.el.banner.classList.add('hidden'); this.debrief.hide(); this.hangar.show(mgr); }
  showFlightHud() { this.hangar.hide(); this.debrief.hide(); this.hudTop.classList.remove('hidden'); this.hudBottom.classList.remove('hidden'); }
  showDebrief(o, a, s, m) { this.hangar.hide(); this.hudTop.classList.remove('hidden'); this.hudBottom.classList.add('hidden'); this.el.banner.classList.add('hidden'); this.debrief.show(o, a, s, m); }

  renderFrame(a, sys, ils, mgr, cam, mode) {
    const e = this.el, m = mgr.activeMission, wp = mgr.getActiveWaypoint(), hdg = Math.round(a.headingDeg) % 360;
    e.mCode.textContent = m.code; e.mTitle.textContent = m.name; e.mTime.textContent = fmtT(mgr.elapsedSec);
    e.hdg.textContent = `${String(hdg).padStart(3, '0')}°`; e.card.textContent = card(hdg);
    e.goal.textContent = wp ? wp.label : 'LAND CALDERA RWY 27'; e.prog.style.width = `${mgr.getProgressPct()}%`;
    e.score.textContent = `${mgr.score.toLocaleString()} PTS`; e.rWind.textContent = `WIND ${m.windLabel}`; e.rDiv.textContent = `RWY27 ${sys.divertDistNm.toFixed(1)} NM`;

    const vsi = Math.round(a.vsiFpm / 10) * 10, er = Math.round(a.energyRateKts);
    e.ias.innerHTML = `${Math.round(a.airspeedKts)}<small>KT</small>`; e.alt.innerHTML = `${Math.round(a.altitudeFt)}<small>FT</small>`;
    e.vsi.innerHTML = `${vsi >= 0 ? '+' : ''}${vsi}<small>FPM</small>`;
    e.aoa.textContent = `${a.aoaDeg.toFixed(1)}°`; e.gload.textContent = `${a.gLoad >= 0 ? '+' : ''}${a.gLoad.toFixed(1)}G`;
    e.thr.textContent = `${Math.round(a.throttle * 100)}%`; e.engy.textContent = `${er >= 0 ? '+' : ''}${er}`;
    e.disc.textContent = a.turnEfficiency;
    e.disc.className = a.stalling ? 'badge-red' : (a.stallWarning || a.turnEfficiency === 'HIGH BLEED' ? 'badge-amber' : 'badge-green');

    e.flaps.textContent = `FLAPS ${a.flapsDeg}°`; e.flaps.className = `chip ${a.flapsDeg > 0 ? 'active' : ''}`;
    e.gear.textContent = a.gearDown ? 'GEAR DOWN' : 'GEAR UP'; e.gear.className = `chip ${a.gearDown ? 'active' : ''}`;
    e.brake.textContent = a.airbrake ? 'AIRBRAKE ON' : (m.goalType === 'wildfire' ? `RETARDANT ${mgr.retardantTanks}/3` : 'BRAKE OFF');
    e.brake.className = `chip ${a.airbrake || m.goalType === 'wildfire' ? 'warn' : ''}`;
    e.ils.className = `chip ${ils.ilsActive ? 'active' : 'hidden'}`;

    const fp = Math.max(0, Math.min(100, sys.fuelPct)), z = sys.zones;
    e.bFuel.style.width = `${fp}%`; e.bFuel.className = `bar-fill ${fp <= sys.bingoPct ? 'fill-red' : 'fill-amber'}`; e.vFuel.textContent = `${Math.round(fp)}% · ${sys.enduranceMin.toFixed(1)}m`;
    e.bEgt.style.width = `${Math.max(0, Math.min(100, ((sys.egtC - 350) / 620) * 100))}%`; e.bEgt.className = `bar-fill ${sys.overheatWarn ? 'fill-red' : 'fill-cyan'}`; e.vEgt.textContent = `${Math.round(sys.egtC)}°C`;
    e.bFrm.style.width = `${sys.airframePct}%`; e.bFrm.className = `bar-fill ${sys.airframePct < 75 ? 'fill-red' : 'fill-green'}`; e.vFrm.textContent = `${Math.round(sys.airframePct)}%`;
    e.zones.innerHTML = `<span>ENG <b class="${z.engine < 85 ? 'warn' : ''}">${Math.round(z.engine)}%</b></span><span>WNG <b class="${z.wings < 85 ? 'warn' : ''}">${Math.round(z.wings)}%</b></span><span>GER <b>${Math.round(z.gear)}%</b></span><span>AVN <b>${Math.round(z.avionics)}%</b></span>`;
    e.divSt.textContent = sys.divertStatus;
    e.divSt.className = sys.divertStatus === 'DIVERT OK' ? 'badge-cyan' : (sys.divertStatus === 'BINGO FUEL' || sys.divertStatus === 'CAUTION SYS' ? 'badge-amber' : 'badge-red');
    e.papi.textContent = ils.ilsActive ? `PAPI: ${ils.papiSummary}` : 'PAPI: STBY'; e.req.textContent = `REQ RWY27: ${sys.divertFuelReqPct}%`;
    e.radio.innerHTML = mgr.radioLog.slice(0, 2).map((i) => `<div class="radio-line ${i.tone}"><b>${i.sender}:</b> ${i.text}</div>`).join('');

    if (mode === 'flying') {
      if (a.stalling) { e.banner.textContent = 'STALL WARNING — LOWER NOSE & ADD THROTTLE'; e.banner.className = 'alert-banner'; }
      else if (sys.overheatWarn) { e.banner.textContent = 'ENGINE EGT CAUTION — REDUCE THROTTLE OR DIVERT RWY 27'; e.banner.className = 'alert-banner caution'; }
      else if (sys.fuelPct <= sys.bingoPct) { e.banner.textContent = `BINGO FUEL ${Math.round(sys.fuelPct)}% — DIVERT CALDERA RWY 27 (${sys.divertDistNm.toFixed(1)} NM)`; e.banner.className = 'alert-banner caution'; }
      else e.banner.classList.add('hidden');
    }
    this.radar.render(a, mgr);
    this._drawGlassHud(a, ils, mgr, cam, mode);
  }

  _drawGlassHud(a, ils, mgr, cam, mode) {
    const c = this.hudCtx, w = this.hudCanvas.width, h = this.hudCanvas.height;
    c.clearRect(0, 0, w, h); if (mode !== 'flying') return;
    const cx = w / 2, isC = document.body.classList.contains('cockpit-mode'), cy = isC ? h * 0.27 : h * 0.37;
    c.save(); c.shadowColor = 'rgba(0,12,18,.72)'; c.shadowBlur = 4;

    c.save(); c.translate(cx, cy); c.rotate((-a.rollDeg * Math.PI) / 180);
    const pxD = isC ? 4.2 : 4.6, pOff = a.pitchDeg * pxD;
    c.strokeStyle = 'rgba(98,250,196,.68)'; c.fillStyle = 'rgba(130,255,210,.86)'; c.lineWidth = 1.6; c.font = 'bold 10px monospace';
    for (const d of [-10, 0, 10]) {
      const y = pOff - d * pxD; if (Math.abs(y) > (isC ? 58 : 70)) continue;
      const hw = d === 0 ? 60 : 34; c.setLineDash(d < 0 ? [4, 4] : []);
      c.beginPath(); c.moveTo(-hw, y); c.lineTo(-20, y); c.moveTo(20, y); c.lineTo(hw, y); c.stroke();
      if (d) { c.textAlign = 'right'; c.fillText(`${d > 0 ? '+' : ''}${d}`, -hw - 5, y + 3); c.textAlign = 'left'; c.fillText(`${d > 0 ? '+' : ''}${d}`, hw + 5, y + 3); }
    }
    c.setLineDash([]); c.restore();

    c.strokeStyle = '#62fac4'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 7, 0, Math.PI * 2);
    c.moveTo(cx - 17, cy); c.lineTo(cx - 7, cy); c.moveTo(cx + 7, cy); c.lineTo(cx + 17, cy); c.moveTo(cx, cy - 7); c.lineTo(cx, cy - 14); c.stroke();
    const tOff = isC ? 156 : 226;
    this._tape(c, cx - tOff, cy, 'IAS', a.airspeedKts, 20, 'right', isC ? 50 : 60);
    this._tape(c, cx + tOff, cy, 'ALT', a.altitudeFt, 100, 'left', isC ? 50 : 60);

    if (ils.ilsActive) {
      const gsX = cx + (isC ? 112 : 146), lY = cy + (isC ? 56 : 72);
      c.strokeStyle = 'rgba(255,209,102,.76)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(gsX, cy - 42); c.lineTo(gsX, cy + 42); c.moveTo(cx - 52, lY); c.lineTo(cx + 52, lY); c.stroke();
      this._dia(c, gsX, cy + ils.glideslopeDots * 18, 6, '#ffd166');
      this._dia(c, cx - ils.localizerDots * 22, lY, 6, '#4ef2b8');
    }

    const wp = mgr.getActiveWaypoint();
    if (wp && !isC) {
      this._proj.set(wp.x, wp.y + (wp.kind === 'wildfire' ? 56 : (wp.radius ? wp.radius * 1.48 : 22)), wp.z).project(cam);
      if (this._proj.z < 1) {
        const sx = Math.max(96, Math.min(w - 96, (this._proj.x * 0.5 + 0.5) * w + (wp.kind === 'wildfire' ? 0 : 28)));
        const sy = Math.max(106, Math.min(h - 155, (-this._proj.y * 0.5 + 0.5) * h));
        const dM = Math.round(Math.hypot(a.position.x - wp.x, a.position.y - wp.y, a.position.z - wp.z));
        const lbl = wp.kind === 'wildfire' ? `FIRELINE ${wp.id} · ${dM}m` : (wp.kind === 'runway' ? `RWY 27 · ${dM}m` : `GATE ${wp.id} · ${dM}m`);
        c.font = 'bold 10.5px monospace'; const tw = c.measureText(lbl).width + 14;
        c.fillStyle = 'rgba(9,16,26,.78)'; c.strokeStyle = wp.kind === 'wildfire' ? '#ff7434' : '#ffbf44'; c.lineWidth = 1.4;
        c.fillRect(sx - tw / 2, sy - 18, tw, 18); c.strokeRect(sx - tw / 2, sy - 18, tw, 18);
        c.fillStyle = wp.kind === 'wildfire' ? '#ffd4b8' : '#ffe5a8'; c.textAlign = 'center'; c.fillText(lbl, sx, sy - 5);
      }
    }
    c.restore();
  }

  _tape(c, x, cy, lbl, val, step, align, hH) {
    c.save(); c.strokeStyle = 'rgba(98,250,196,.54)'; c.fillStyle = 'rgba(8,16,26,.52)';
    const bW = 50, bX = align === 'right' ? x - bW : x;
    c.fillRect(bX, cy - hH, bW, hH * 2); c.strokeRect(bX, cy - hH, bW, hH * 2);
    c.fillStyle = '#a8ffe0'; c.font = 'bold 9.5px monospace'; c.textAlign = 'center'; c.fillText(lbl, bX + bW / 2, cy - hH - 5);
    const base = Math.floor(val / step) * step; c.font = 'bold 10px monospace';
    for (let k = -2; k <= 3; k++) {
      const v = base + k * step; if (v < 0) continue;
      const ty = cy + ((val - v) / step) * 25; if (ty >= cy - hH + 8 && ty <= cy + hH - 6) { c.fillStyle = 'rgba(195,255,232,.78)'; c.fillText(`${v}`, bX + bW / 2, ty + 3); }
    }
    c.fillStyle = 'rgba(9,17,27,.92)'; c.strokeStyle = '#62fac4'; c.lineWidth = 1.6;
    c.fillRect(bX - 3, cy - 10, bW + 6, 20); c.strokeRect(bX - 3, cy - 10, bW + 6, 20);
    c.fillStyle = '#fff'; c.font = 'bold 12.5px monospace'; c.fillText(`${Math.round(val)}`, bX + bW / 2, cy + 4); c.restore();
  }

  _dia(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill(); }
}
