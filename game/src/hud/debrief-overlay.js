// Landing telemetry debrief & crash forensics card with live 3.4-degree approach glidepath & flare profile chart.
export class DebriefOverlayUi {
  constructor(modalRoot, cb) {
    this.cb = cb;
    this.overlay = document.createElement('section');
    this.overlay.className = 'modal-overlay debrief-overlay hidden';
    this.overlay.innerHTML = `<div class="debrief-card"><div class="debrief-head"><div><div class="eyebrow" data-b="eyebrow"></div><h2 class="debrief-title" data-b="title"></h2><p class="debrief-sub" data-b="sub"></p></div><div class="grade-seal grade-s" data-b="grade">S</div></div><div class="debrief-metrics" data-b="metrics"></div><div class="debrief-chart-box"><div class="chart-caption"><span>APPROACH GLIDEPATH &amp; FLARE</span><strong data-b="chartTag">3.4° PAPI</strong></div><canvas class="debrief-chart" width="400" height="60"></canvas></div><div class="debrief-breakdown" data-b="breakdown"></div><div class="debrief-actions"><button class="action-btn primary" data-act="retry">FLY AGAIN</button><button class="action-btn" data-act="next">NEXT SORTIE</button><button class="action-btn" data-act="hangar">5 SORTIES · HANGAR</button></div></div>`;
    modalRoot.appendChild(this.overlay);
    this.card = this.overlay.querySelector('.debrief-card');
    this.chart = this.overlay.querySelector('.debrief-chart');
    this.ctx = this.chart.getContext('2d');
    this.overlay.querySelector('[data-act="retry"]').addEventListener('click', () => cb.onRetrySortie());
    this.overlay.querySelector('[data-act="next"]').addEventListener('click', () => cb.onNextSortie());
    this.overlay.querySelector('[data-act="hangar"]').addEventListener('click', () => cb.onOpenHangar());
  }

  hide() { this.overlay.classList.add('hidden'); }

  show(out, aero, sys, mgr) {
    this.overlay.classList.remove('hidden');
    const q = (k) => this.overlay.querySelector(`[data-b="${k}"]`);
    if (out.kind === 'crashed') {
      const c = out.crash; this.card.classList.add('crash');
      q('eyebrow').textContent = `CRASH FORENSICS · ${c.causeCode}`; q('title').textContent = c.title; q('sub').textContent = c.detail;
      q('grade').className = 'grade-seal grade-f'; q('grade').textContent = 'X'; q('chartTag').textContent = `IMPACT ${c.sinkRateFpm} FPM`;
      q('metrics').innerHTML = `<div class="dm-box"><span>IMPACT SINK</span><strong>${c.sinkRateFpm} FPM</strong></div><div class="dm-box"><span>AIRSPEED</span><strong>${c.airspeedKts} KT</strong></div><div class="dm-box"><span>AOA</span><strong>${c.aoaDeg}°</strong></div><div class="dm-box"><span>GEAR</span><strong>${c.gearDown ? 'LOCKED' : 'UP'}</strong></div>`;
      q('breakdown').innerHTML = `<div class="db-row bad"><span>Failure Cause</span><strong>${c.causeCode}</strong></div><div class="db-row"><span>Bank Angle</span><strong>${c.rollDeg}°</strong></div><div class="db-row"><span>Fuel Left</span><strong>${c.fuelPct}%</strong></div><div class="db-row"><span>Tip</span><strong>${c.gearDown ? 'Flare gently under −300 FPM' : 'Press G (Gear) & V (Flaps) on final'}</strong></div>`;
      this._drawChart(true, c.sinkRateFpm);
    } else {
      const td = out.touchdown, total = mgr.score + td.bonusPts + Math.round(sys.fuelPct * 8);
      this.card.classList.remove('crash');
      q('eyebrow').textContent = `${mgr.activeMission.code} · ${mgr.activeMission.name} · RWY 27`;
      q('title').textContent = `SORTIE COMPLETE — ${td.rating}`;
      q('sub').textContent = `Flared on Runway 27 at ${td.sinkRateFpm} FPM (${td.centerlineErrM}m centerline) with flaps ${td.flapsDeg}° and gear locked.`;
      q('grade').className = `grade-seal ${td.grade === 'S' ? 'grade-s' : 'grade-a'}`; q('grade').textContent = td.grade;
      q('chartTag').textContent = `3.4° PAPI · ${td.sinkRateFpm} FPM TD`;
      q('metrics').innerHTML = `<div class="dm-box"><span>TOUCHDOWN</span><strong>${td.sinkRateFpm} FPM</strong></div><div class="dm-box"><span>CENTERLINE</span><strong>${td.centerlineErrM} M</strong></div><div class="dm-box"><span>FUEL LEFT</span><strong>${Math.round(sys.fuelPct)}%</strong></div><div class="dm-box"><span>SCORE</span><strong>${total.toLocaleString()}</strong></div>`;
      q('breakdown').innerHTML = `<div class="db-row"><span>Sortie Objectives</span><strong>${mgr.completedCount} / ${mgr.activeMission.waypoints.length} COMPLETE</strong></div><div class="db-row"><span>Landing Bonus (${td.rating})</span><strong>+${td.bonusPts} PTS</strong></div><div class="db-row"><span>Airframe · Peak G-Load</span><strong>${Math.round(sys.airframePct)}% · +${aero.maxGLoad.toFixed(1)}G</strong></div><div class="db-row"><span>Touchdown · Loadouts</span><strong>${td.airspeedKts} KT · 3 GREEN · 5 SORTIES / 3 LOADS</strong></div>`;
      this._drawChart(false, td.sinkRateFpm);
    }
  }

  _drawChart(isCrash, sinkFpm) {
    const ctx = this.ctx, w = this.chart.width, h = this.chart.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(110,175,220,.14)'; ctx.lineWidth = 1;
    for (let x = 40; x < w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x, h - 12); ctx.stroke(); }
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(16, h - 12); ctx.lineTo(w - 14, h - 12); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,209,102,.65)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(22, 10); ctx.lineTo(w - 110, h - 12); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = isCrash ? '#ff6257' : '#4ef2b8'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(22, 12);
    if (isCrash) ctx.quadraticCurveTo(w * 0.45, 24, w - 115, h - 12);
    else { ctx.bezierCurveTo(w * 0.36, 26, w * 0.58, h - 22, w - 98, h - 13); ctx.lineTo(w - 20, h - 13); }
    ctx.stroke();
    const tdX = isCrash ? w - 115 : w - 98;
    ctx.fillStyle = isCrash ? '#ff6257' : '#ffd166'; ctx.beginPath(); ctx.arc(tdX, h - 13, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cbe2f5'; ctx.font = 'bold 9px monospace'; ctx.fillText('OUTER MARKER', 22, h - 2); ctx.fillText('RWY 27 TDZ', tdX - 28, h - 2);
    ctx.fillStyle = isCrash ? '#ff8b82' : '#4ef2b8'; ctx.fillText(`${sinkFpm} FPM`, tdX + 10, h - 20);
  }
}
