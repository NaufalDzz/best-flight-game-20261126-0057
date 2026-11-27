// Playable Hangar Briefing & Fuel/Weight Loadout Drawer (5 distinct sorties, 3 fuel/agility loadouts).
import { LOADOUT_PRESETS, MISSIONS } from '../missions/sortie-definitions.js';

export class HangarLoadoutUi {
  constructor(modalRoot, cb) {
    this.overlay = document.createElement('section');
    this.overlay.className = 'modal-overlay hidden';
    this.overlay.innerHTML = `<div class="hangar-crest"><div class="eyebrow">CALDERA STRAITS FLIGHT OPERATIONS · SW-9 SHEARWATER</div><h1 class="hangar-title">SOLSTICE WING</h1></div><div class="hangar-shell"><div class="hangar-columns"><div><div class="section-header-row"><span class="section-label">SELECT SORTIE (5 DISTINCT GOALS)</span><span class="pod-sub">RWY 27 · WIND <strong data-b="wind"></strong></span></div><div class="mission-cards" data-b="missions"></div></div><div><div class="section-label">FUEL &amp; WEIGHT LOADOUT</div><div class="loadout-cards" data-b="loadouts"></div><div class="loadout-bottom"><div class="loadout-stats" data-b="summary"></div><button class="launch-btn" data-act="launch">LAUNCH SORTIE</button></div></div></div></div>`;
    modalRoot.appendChild(this.overlay);
    this.overlay.querySelector('[data-act="launch"]').addEventListener('click', () => cb.onLaunchSortie());
  }
  show(mgr) { this.overlay.classList.remove('hidden'); this.render(mgr); }
  hide() { this.overlay.classList.add('hidden'); }
  render(mgr) {
    const q = (k) => this.overlay.querySelector(`[data-b="${k}"]`);
    q('wind').textContent = mgr.activeMission.windLabel;
    q('missions').innerHTML = MISSIONS.map((m, i) => `<div class="mission-card ${i === mgr.selectedMissionIndex ? 'selected' : ''}" data-m="${i}"><div class="mc-top"><span class="badge-amber">${m.code}</span><span class="pod-sub">${m.difficulty}</span></div><div class="mc-title">${m.name}</div><div class="mc-desc">${m.summary}</div></div>`).join('');
    q('missions').querySelectorAll('.mission-card').forEach((c) => c.addEventListener('click', () => { mgr.selectMission(Number(c.dataset.m)); this.render(mgr); }));
    q('loadouts').innerHTML = LOADOUT_PRESETS.map((l, i) => `<div class="loadout-card ${i === mgr.selectedLoadoutIndex ? 'selected' : ''}" data-l="${i}"><div class="lc-top"><span>${l.name}</span><span class="badge-green">${l.badge}</span></div><div class="lc-sub">${l.desc}</div></div>`).join('');
    q('loadouts').querySelectorAll('.loadout-card').forEach((c) => c.addEventListener('click', () => { mgr.selectLoadout(Number(c.dataset.l)); this.render(mgr); }));
    const l = mgr.activeLoadout;
    q('summary').innerHTML = `<div>FUEL: <strong>${l.fuelPct}%</strong></div><div>ENDUR: <strong>${l.enduranceLabel}</strong></div><div>CLIMB: <strong>${l.climbLabel}</strong></div><div>STALL: <strong>${l.stallLabel}</strong></div>`;
  }
}
