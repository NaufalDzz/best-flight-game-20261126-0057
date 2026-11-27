// Rotating tactical navigation radar: Runway 27 strip, divert vector, sweep wedge, target rings & wildfire firelines.

import { RUNWAY_27 } from '../sim/landing-crash-physics.js';

export class TacticalNavRadar {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(aero, missionMgr) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = 0.034;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#07131e';
    ctx.fillRect(0, 0, w, h);

    const sweep = ctx.createRadialGradient(cx, cy, 4, cx, cy, 68);
    sweep.addColorStop(0, 'rgba(78, 242, 184, 0.16)');
    sweep.addColorStop(1, 'rgba(78, 242, 184, 0.0)');
    ctx.fillStyle = sweep;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 68, -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(84, 184, 240, 0.20)';
    ctx.lineWidth = 1;
    for (const r of [22, 44, 66]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    const toRadar = (wx, wz) => {
      const dx = (wx - aero.position.x) * scale;
      const dz = (wz - aero.position.z) * scale;
      const rad = (aero.headingDeg * Math.PI) / 180;
      return [cx + dx * Math.cos(rad) + dz * Math.sin(rad), cy - dx * Math.sin(rad) + dz * Math.cos(rad)];
    };

    const [r1x, r1y] = toRadar(RUNWAY_27.thresholdX, 0);
    const [r2x, r2y] = toRadar(RUNWAY_27.endX, 0);
    ctx.strokeStyle = '#4ef2b8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(r1x, r1y);
    ctx.lineTo(r2x, r2y);
    ctx.stroke();

    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(78, 242, 184, 0.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(r1x, r1y);
    ctx.stroke();
    ctx.setLineDash([]);

    const wps = missionMgr.activeMission.waypoints;
    for (let i = missionMgr.currentWaypointIdx; i < wps.length; i++) {
      const wp = wps[i];
      const [px, py] = toRadar(wp.x, wp.z);
      const isNext = i === missionMgr.currentWaypointIdx;
      ctx.fillStyle = wp.kind === 'wildfire' ? (isNext ? '#ff6a2b' : '#ffa352') : (isNext ? '#ffb838' : '#58b8eb');
      ctx.beginPath();
      ctx.arc(px, py, isNext ? 4.4 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6.5);
    ctx.lineTo(cx - 4.5, cy + 4.5);
    ctx.lineTo(cx + 4.5, cy + 4.5);
    ctx.closePath();
    ctx.fill();
  }
}
