// High-DPI cockpit instrument renderer: 6-pack backlit analog dials, Synthetic Vision ILS/PAPI MFD & Master Caution strip.
import * as THREE from 'three';

const ln = (c, x1, y1, x2, y2, s, w = 2) => { if (s) c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
const dot = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
const txt = (c, s, x, y, col, fnt, al = 'center') => { c.fillStyle = col; c.font = fnt; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y); };

export class LitGaugesMfdRenderer {
  constructor() {
    this.panelCanvas = document.createElement('canvas'); this.panelCanvas.width = 1024; this.panelCanvas.height = 440;
    this.panelCtx = this.panelCanvas.getContext('2d');
    this.panelTexture = new THREE.CanvasTexture(this.panelCanvas);
    this.panelTexture.colorSpace = THREE.SRGBColorSpace; this.panelTexture.anisotropy = 8;

    this.annunCanvas = document.createElement('canvas'); this.annunCanvas.width = 512; this.annunCanvas.height = 64;
    this.annunCtx = this.annunCanvas.getContext('2d');
    this.annunTexture = new THREE.CanvasTexture(this.annunCanvas);
    this.annunTexture.colorSpace = THREE.SRGBColorSpace;
  }

  render(aero, sys, ils) {
    const a = this.annunCtx; a.fillStyle = '#0c1118'; a.fillRect(0, 0, 512, 64);
    [['MASTER CAUT', sys.fuelPct <= sys.bingoPct || sys.overheatWarn, '#d97706', '#fff8e1'],
      ['BINGO FUEL', sys.fuelPct <= sys.bingoPct, '#dc2626', '#fff5f5'], ['ILS LOCK', ils.ilsActive, '#0d9488', '#e6fff8'],
      [aero.gearDown ? '3 GREEN' : 'GEAR UP', aero.gearDown, '#16a34a', '#ecfdf5'], [`FLAPS ${aero.flapsDeg}°`, aero.flapsDeg > 0, '#0284c7', '#e0f2fe'],
    ].forEach(([t, on, bg, fg], i) => {
      const bx = 6 + i * 101; a.fillStyle = on ? bg : '#18212d'; a.fillRect(bx, 10, 96, 44);
      a.strokeStyle = on ? '#fff' : '#2d3b4d'; a.lineWidth = 2; a.strokeRect(bx, 10, 96, 44);
      txt(a, t, bx + 48, 33, on ? fg : '#4f6278', 'bold 13px monospace');
    });
    this.annunTexture.needsUpdate = true;

    const c = this.panelCtx, bg = c.createLinearGradient(0, 0, 0, 440);
    bg.addColorStop(0, '#18202a'); bg.addColorStop(1, '#0e141c'); c.fillStyle = bg; c.fillRect(0, 0, 1024, 440);
    ln(c, 682, 22, 682, 418, 'rgba(255,224,175,.14)', 2);
    this._asi(c, 145, 148, 92, aero.airspeedKts);
    this._adi(c, 365, 148, 98, aero.pitchDeg, aero.rollDeg, ils);
    this._alt(c, 585, 148, 92, aero.altitudeFt);
    this._vsi(c, 145, 338, 70, aero.vsiFpm);
    this._hsi(c, 365, 338, 76, aero.headingDeg, ils);
    this._eng(c, 585, 338, 70, sys.egtC, sys.fuelPct);
    this._mfd(c, 700, 42, 292, 353, aero, sys, ils);
    this.panelTexture.needsUpdate = true;
  }

  _base(c, cx, cy, r) {
    const g = c.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.1, cx, cy, r);
    g.addColorStop(0, '#161e28'); g.addColorStop(0.75, '#0b1017'); g.addColorStop(1, '#05080d');
    dot(c, cx, cy, r, g); c.strokeStyle = 'rgba(255,214,150,.22)'; c.lineWidth = 2.5; c.stroke();
  }

  _asi(c, cx, cy, r, ias) {
    c.save(); this._base(c, cx, cy, r);
    const toA = (k) => -Math.PI * 0.5 + (Math.max(0, Math.min(240, k)) / 240) * Math.PI * 1.82;
    for (const [k0, k1, col, lw] of [[48, 110, '#e2e8f0', 5], [62, 185, '#34d399', 6], [185, 218, '#fbbf24', 6], [218, 232, '#ef4444', 7]]) {
      c.beginPath(); c.arc(cx, cy, r - 11, toA(k0), toA(k1)); c.strokeStyle = col; c.lineWidth = lw; c.stroke();
    }
    for (let k = 40; k <= 220; k += 20) {
      const a = toA(k); ln(c, cx + Math.cos(a) * (r - 22), cy + Math.sin(a) * (r - 22), cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7), '#e5eef8', 2.5);
      if (k % 40 === 0) txt(c, `${k}`, cx + Math.cos(a) * (r - 36), cy + Math.sin(a) * (r - 36), '#f2f6fb', 'bold 13px monospace');
    }
    txt(c, 'AIRSPEED', cx, cy - 26, '#9bb6cf', 'bold 11px sans-serif'); txt(c, 'KNOTS', cx, cy + 44, '#9bb6cf', 'bold 11px sans-serif');
    c.fillStyle = '#060a0f'; c.strokeStyle = '#384b60'; c.lineWidth = 2; c.fillRect(cx - 28, cy + 12, 56, 22); c.strokeRect(cx - 28, cy + 12, 56, 22);
    txt(c, `${Math.round(ias)}`, cx, cy + 24, '#62fac4', 'bold 16px monospace');
    c.save(); c.translate(cx, cy); c.rotate(toA(ias)); c.fillStyle = '#f8fafc';
    c.beginPath(); c.moveTo(-18, -3); c.lineTo(r - 12, 0); c.lineTo(-18, 3); c.closePath(); c.fill(); c.restore();
    dot(c, cx, cy, 8, '#475569'); c.restore();
  }

  _adi(c, cx, cy, r, pitch, roll, ils) {
    c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
    c.translate(cx, cy); c.rotate((-roll * Math.PI) / 180);
    const p = Math.max(-64, Math.min(64, pitch * 3.2));
    const sk = c.createLinearGradient(0, -r - 70 + p, 0, p); sk.addColorStop(0, '#10497d'); sk.addColorStop(1, '#3189c8');
    c.fillStyle = sk; c.fillRect(-r - 20, -r - 70 + p, (r + 20) * 2, r + 70);
    const gd = c.createLinearGradient(0, p, 0, r + 70 + p); gd.addColorStop(0, '#8a5228'); gd.addColorStop(1, '#472814');
    c.fillStyle = gd; c.fillRect(-r - 20, p, (r + 20) * 2, r + 70);
    ln(c, -r, p, r, p, '#fff', 3);
    for (const d of [-20, -10, -5, 5, 10, 20]) { const py = p - d * 3.2, hw = Math.abs(d) === 5 ? 16 : 32; ln(c, -hw, py, hw, py, '#fff', 2); }
    c.restore(); c.save();
    for (const b of [-45, -30, -20, -10, 0, 10, 20, 30, 45]) {
      const a = ((-90 + b) * Math.PI) / 180;
      ln(c, cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12), cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2), b ? '#e2edf8' : '#ffd166', b % 30 ? 2 : 3);
    }
    if (ils.ilsActive) {
      const lx = cx - ils.localizerDots * 22, gy = cy + ils.glideslopeDots * 22;
      ln(c, lx, cy - 58, lx, cy + 58, '#4ef2c4', 3); ln(c, cx - 58, gy, cx + 58, gy, '#4ef2c4', 3);
    }
    c.strokeStyle = '#ffb838'; c.lineWidth = 5; c.beginPath();
    c.moveTo(cx - 44, cy); c.lineTo(cx - 14, cy); c.lineTo(cx - 14, cy + 10);
    c.moveTo(cx + 44, cy); c.lineTo(cx + 14, cy); c.lineTo(cx + 14, cy + 10); c.stroke(); c.restore();
  }

  _alt(c, cx, cy, r, altFt) {
    c.save(); this._base(c, cx, cy, r);
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI * 0.5 + (i / 10) * Math.PI * 2;
      ln(c, cx + Math.cos(a) * (r - 19), cy + Math.sin(a) * (r - 19), cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6), '#e5eef8', 2.6);
      txt(c, `${i}`, cx + Math.cos(a) * (r - 33), cy + Math.sin(a) * (r - 33), '#f2f6fb', 'bold 14px monospace');
    }
    c.fillStyle = '#060a0f'; c.strokeStyle = '#384b60'; c.lineWidth = 1.6;
    c.fillRect(cx + 22, cy - 9, 38, 18); c.strokeRect(cx + 22, cy - 9, 38, 18); txt(c, '29.92', cx + 41, cy + 1, '#ffd166', 'bold 10px monospace');
    c.fillStyle = '#060a0f'; c.fillRect(cx - 32, cy + 16, 64, 22); c.strokeRect(cx - 32, cy + 16, 64, 22); txt(c, `${Math.round(altFt)}`, cx, cy + 28, '#ffd166', 'bold 16px monospace');
    const a1k = -Math.PI * 0.5 + ((altFt % 10000) / 10000) * Math.PI * 2, a100 = -Math.PI * 0.5 + ((altFt % 1000) / 1000) * Math.PI * 2;
    ln(c, cx, cy, cx + Math.cos(a1k) * (r - 40), cy + Math.sin(a1k) * (r - 40), '#ffd166', 5.5);
    ln(c, cx, cy, cx + Math.cos(a100) * (r - 16), cy + Math.sin(a100) * (r - 16), '#fff', 3.2);
    dot(c, cx, cy, 7.5, '#475569'); c.restore();
  }

  _vsi(c, cx, cy, r, vsi) {
    c.save(); this._base(c, cx, cy, r);
    const a = Math.PI + (Math.max(-2000, Math.min(2000, vsi)) / 2000) * Math.PI * 0.78;
    for (let v = -2; v <= 2; v++) { const t = Math.PI + (v / 2) * Math.PI * 0.78; ln(c, cx + Math.cos(t) * (r - 15), cy + Math.sin(t) * (r - 15), cx + Math.cos(t) * (r - 5), cy + Math.sin(t) * (r - 5), '#d7e6f5', 2.2); }
    txt(c, 'VERT SPD', cx, cy - 18, '#8fb0cc', 'bold 11px sans-serif'); txt(c, `${vsi >= 0 ? '+' : ''}${Math.round(vsi)}`, cx, cy + 22, '#ffd166', 'bold 16px monospace');
    ln(c, cx, cy, cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14), '#fff', 3.2); dot(c, cx, cy, 6, '#475569'); c.restore();
  }

  _hsi(c, cx, cy, r, hdg, ils) {
    c.save(); this._base(c, cx, cy, r); c.save(); c.translate(cx, cy); c.rotate((-hdg * Math.PI) / 180);
    for (let d = 0; d < 360; d += 30) { const rd = ((d - 90) * Math.PI) / 180; ln(c, Math.cos(rd) * (r - 13), Math.sin(rd) * (r - 13), Math.cos(rd) * (r - 4), Math.sin(rd) * (r - 4), '#cbdcf0', d % 90 ? 1.5 : 2.6); }
    for (const [l, dg] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) { const rd = ((dg - 90) * Math.PI) / 180; txt(c, l, Math.cos(rd) * (r - 24), Math.sin(rd) * (r - 24), l === 'N' ? '#ff6257' : '#e2eef8', 'bold 14px sans-serif'); }
    c.restore(); c.fillStyle = '#060a0f'; c.fillRect(cx - 28, cy - 11, 56, 22);
    txt(c, `${String(Math.round(hdg) % 360).padStart(3, '0')}°`, cx, cy + 1, '#4ef2b8', 'bold 16px monospace');
    if (ils.ilsActive) txt(c, 'CRS 270°', cx, cy + 24, '#ffd166', 'bold 10px monospace'); c.restore();
  }

  _eng(c, cx, cy, r, egt, fuel) {
    c.save(); this._base(c, cx, cy, r);
    const ef = Math.max(0, Math.min(1, (egt - 350) / 600)), ff = Math.max(0, Math.min(1, fuel / 100));
    const arc = (a0, a1, col) => { c.beginPath(); c.arc(cx, cy, r - 14, a0, a1); c.strokeStyle = col; c.lineWidth = 8; c.stroke(); };
    arc(Math.PI * 1.12, Math.PI * 1.88, '#253445'); arc(Math.PI * 0.12, Math.PI * 0.88, '#253445');
    arc(Math.PI * 1.12, Math.PI * (1.12 + ef * 0.76), egt > 860 ? '#ff5a4e' : '#5be3ff');
    arc(Math.PI * (0.88 - ff * 0.76), Math.PI * 0.88, fuel <= 25 ? '#ff5a4e' : '#f6ba42');
    txt(c, 'EGT', cx, cy - 22, '#8fb0cc', 'bold 10px sans-serif'); txt(c, `${Math.round(egt)}°`, cx, cy - 6, '#fff', 'bold 15px monospace');
    txt(c, 'FUEL', cx, cy + 14, '#8fb0cc', 'bold 10px sans-serif'); txt(c, `${Math.round(fuel)}%`, cx, cy + 31, fuel <= 25 ? '#ff746b' : '#ffd166', 'bold 16px monospace');
    c.restore();
  }

  _mfd(c, x, y, w, h, aero, sys, ils) {
    c.save(); c.fillStyle = '#07111a'; c.fillRect(x, y, w, h); c.fillStyle = '#0e1e2e'; c.fillRect(x, y + 14, w, 30);
    txt(c, 'RWY 27 · ILS MFD', x + 12, y + 29, '#4ef2b8', 'bold 13px monospace', 'left');
    txt(c, `${ils.distanceToThresholdNm.toFixed(1)} NM`, x + w - 12, y + 29, '#ffd166', 'bold 13px monospace', 'right');
    const mCx = x + w * 0.5, mCy = y + 114;
    c.strokeStyle = 'rgba(78,242,184,.22)'; c.lineWidth = 1.2;
    for (const r of [30, 58]) { c.beginPath(); c.arc(mCx, mCy, r, 0, Math.PI * 2); c.stroke(); }
    c.setLineDash([5, 4]); ln(c, mCx, y + 48, mCx, mCy + 60, 'rgba(78,242,184,.72)', 1.4); c.setLineDash([]);
    c.fillStyle = '#4ef2b8'; c.fillRect(mCx - 5, y + 50, 10, 26);
    const acX = mCx + ils.localizerDots * 22;
    c.fillStyle = '#ffb838'; c.beginPath(); c.moveTo(acX, mCy + 16); c.lineTo(acX - 9, mCy + 32); c.lineTo(acX + 9, mCy + 32); c.closePath(); c.fill();
    const pT = y + 194; ln(c, x + 12, pT, x + w - 12, pT, 'rgba(255,255,255,.14)', 1);
    txt(c, 'GLIDESLOPE 3.4°', x + 12, pT + 15, '#8eb2cf', 'bold 11px monospace', 'left');
    txt(c, ils.papiSummary, x + w - 12, pT + 15, ils.papiSummary === 'ON SLOPE' ? '#4ef2b8' : '#ffd166', 'bold 11px monospace', 'right');
    ln(c, x + 22, pT + 72, x + w - 22, pT + 30, 'rgba(255,209,102,.72)', 2);
    dot(c, x + w * 0.56, pT + 51 - ils.glideslopeDots * 12, 6, '#4ef2b8');
    const lY = y + h - 42; c.fillStyle = '#0e1a26'; c.fillRect(x + 14, lY - 18, w - 28, 36);
    for (let i = 0; i < 4; i++) dot(c, x + 54 + i * 60, lY, 10, ils.papiLamps[i] === 'white' ? '#fff8e2' : '#ff4438');
    txt(c, `FUEL ${Math.round(sys.fuelPct)}% · ENDUR ${sys.enduranceMin.toFixed(1)}M · THR ${Math.round(aero.throttle * 100)}%`, mCx, y + h - 10, sys.fuelPct <= sys.bingoPct ? '#ff6b61' : '#8fb0cc', 'bold 12px monospace');
    c.restore();
  }
}
