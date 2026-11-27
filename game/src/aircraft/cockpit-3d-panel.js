// Physically modeled 3D cockpit: pebbled glare shield, standby compass, metallic recessed bezels, screws, yoke & THR/PROP/MIX quadrant.
import * as THREE from 'three';
import { createCockpitMetalTexture } from '../world/procedural-textures.js';
import { LitGaugesMfdRenderer } from './lit-gauges-mfd.js';

const { Mesh, Group, BoxGeometry, CylinderGeometry, SphereGeometry, PlaneGeometry, CircleGeometry, TorusGeometry, MeshStandardMaterial, MeshBasicMaterial, PointLight, DoubleSide } = THREE;
const mk = (p, g, m, pos, rot) => { const o = new Mesh(g, m); if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot); p.add(o); return o; };
const std = (o) => new MeshStandardMaterial(o);
const bas = (o) => new MeshBasicMaterial(o);

function createQuadrantPlateTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#252e3a'; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = '#6c7f94'; x.lineWidth = 3; x.strokeRect(3, 3, 122, 122);
  x.fillStyle = '#090e14'; [26, 64, 102].forEach((s) => x.fillRect(s - 5, 22, 10, 86));
  x.fillStyle = '#f2eadb'; x.font = 'bold 13px monospace'; x.textAlign = 'center';
  x.fillText('THR', 26, 16); x.fillText('PRP', 64, 16); x.fillText('MIX', 102, 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Cockpit3DPanel {
  constructor(parentRoot) {
    this.group = new Group(); parentRoot.add(this.group);
    this.gauges = new LitGaugesMfdRenderer();
    this.gearLedMeshes = [];
    this._buildCockpit();
    this.group.visible = false;
  }

  _buildCockpit() {
    const g = this.group, dTex = createCockpitMetalTexture();
    const panelM = std({ map: dTex, roughness: 0.6, metalness: 0.48 });
    const leather = std({ map: dTex, color: 0x262d36, roughness: 0.88, metalness: 0.14 });
    const bezel = std({ color: 0x67788a, roughness: 0.26, metalness: 0.84 });
    const screw = std({ color: 0xa4b6c8, roughness: 0.24, metalness: 0.9 });
    const frame = std({ color: 0x222c38, roughness: 0.44, metalness: 0.64 });
    const cowlM = std({ color: 0xc94924, roughness: 0.36, metalness: 0.3 });

    [[0xffb462, 2.55, 4.6, 0, 0.86, -0.94], [0xff9b48, 0.95, 2.4, -0.22, 0.72, -1.25], [0x6ad6ff, 0.9, 3.8, 0.38, 0.55, -0.85]].forEach(([c, i, d, x, y, z]) => {
      const l = new PointLight(c, i, d); l.position.set(x, y, z); g.add(l);
    });

    mk(g, new CylinderGeometry(0.42, 0.66, 2.2, 20), cowlM, [0, 0.14, -3.15], [Math.PI / 2, 0, 0]);
    mk(g, new BoxGeometry(0.68, 0.08, 1.9), frame, [0, 0.57, -2.95], [0.09, 0, 0]);
    mk(g, new BoxGeometry(1.94, 0.065, 0.44), leather, [0, 0.805, -1.48]);
    mk(g, new CylinderGeometry(0.034, 0.034, 1.94, 12), leather, [0, 0.805, -1.26], [0, 0, Math.PI / 2]);
    // Standby magnetic wet compass atop glare shield
    mk(g, new CylinderGeometry(0.055, 0.068, 0.09, 14), frame, [0.42, 0.88, -1.36]);
    mk(g, new SphereGeometry(0.052, 12, 10), std({ color: 0x1a3548, roughness: 0.12, metalness: 0.75 }), [0.42, 0.91, -1.36]);
    mk(g, new PlaneGeometry(0.068, 0.026), bas({ color: 0x56f5c2 }), [0.42, 0.9, -1.306]);
    // Eyebrow Master Caution bar
    mk(g, new BoxGeometry(1.06, 0.088, 0.06), frame, [0, 0.735, -1.32], [-0.15, 0, 0]);
    mk(g, new PlaneGeometry(1.01, 0.07), bas({ map: this.gauges.annunTexture }), [0, 0.735, -1.288], [-0.15, 0, 0]);

    const pg = new Group(); pg.position.set(0, 0.39, -1.42); pg.rotation.x = -0.15;
    const pW = 1.72, pH = 0.64;
    mk(pg, new BoxGeometry(1.94, 0.76, 0.1), panelM, [0, 0, -0.055]);
    mk(pg, new PlaneGeometry(pW, pH), bas({ map: this.gauges.panelTexture }), [0, 0, 0.002]);

    const lensM = std({ color: 0xaad4f0, roughness: 0.08, metalness: 0.7, transparent: true, opacity: 0.14 });
    const scG = new CylinderGeometry(0.0085, 0.0085, 0.012, 6); scG.rotateX(Math.PI / 2);
    for (const [cx, cy, r] of [[145, 148, 94], [365, 148, 100], [585, 148, 94], [145, 338, 72], [365, 338, 78], [585, 338, 72]]) {
      const lx = ((cx / 1024) - 0.5) * pW, ly = (0.5 - (cy / 440)) * pH, lr = (r / 1024) * pW, sd = lr * 0.92;
      mk(pg, new TorusGeometry(lr * 1.01, 0.014, 10, 32), bezel, [lx, ly, 0.014]);
      mk(pg, new CylinderGeometry(lr * 1.04, lr * 1.06, 0.024, 24, 1, true), frame, [lx, ly, 0.006], [Math.PI / 2, 0, 0]);
      mk(pg, new CircleGeometry(lr * 0.96, 20), lensM, [lx, ly, 0.019]);
      for (const [sx, sy] of [[-sd, -sd], [sd, -sd], [-sd, sd], [sd, sd]]) mk(pg, scG, screw, [lx + sx, ly + sy, 0.008]);
    }

    const mL = ((700 / 1024) - 0.5) * pW, mR = ((992 / 1024) - 0.5) * pW, mT = (0.5 - (42 / 440)) * pH, mB = (0.5 - (395 / 440)) * pH;
    const mCx = (mL + mR) * 0.5, mCy = (mT + mB) * 0.5, mW = mR - mL, mH = mT - mB;
    mk(pg, new BoxGeometry(mW + 0.03, 0.02, 0.026), bezel, [mCx, mT + 0.009, 0.012]);
    mk(pg, new BoxGeometry(mW + 0.03, 0.02, 0.026), bezel, [mCx, mB - 0.009, 0.012]);
    mk(pg, new BoxGeometry(0.02, mH + 0.03, 0.026), bezel, [mL - 0.009, mCy, 0.012]);
    mk(pg, new BoxGeometry(0.02, mH + 0.03, 0.026), bezel, [mR + 0.009, mCy, 0.012]);
    for (let k = 0; k < 5; k++) mk(pg, new BoxGeometry(0.036, 0.014, 0.016), frame, [mL + 0.055 + k * 0.095, mB - 0.01, 0.024]);
    mk(pg, new BoxGeometry(0.18, 0.14, 0.02), frame, [mCx, mB - 0.08, 0.01]);
    for (let i = 0; i < 3; i++) this.gearLedMeshes.push(mk(pg, new SphereGeometry(0.012, 8, 8), bas({ color: 0x4ef2b8 }), [mCx - 0.04 + i * 0.04, mB - 0.052, 0.024]));
    for (let i = 0; i < 6; i++) mk(pg, new CylinderGeometry(0.005, 0.006, 0.032, 6), screw, [-0.74 + i * 0.068, -0.34, 0.018], [Math.PI * 0.35, 0, 0]);
    g.add(pg);

    mk(g, new BoxGeometry(2.6, 0.92, 0.22), leather, [0, 0, -1.68]);
    [-1.04, 1.04].forEach((sx) => mk(g, new BoxGeometry(0.26, 0.92, 2), panelM, [sx, 0.34, -0.82]));
    [-1, 1].forEach((s) => mk(g, new BoxGeometry(0.048, 0.98, 0.065), frame, [s * 0.9, 1.24, -1.34], [0.22, 0, s * 0.15]));
    mk(g, new BoxGeometry(1.74, 0.052, 0.075), frame, [0, 1.68, -1.22]);
    [-0.24, 0.24].forEach((cx) => mk(g, new BoxGeometry(0.012, 0.24, 0.016), frame, [cx, 0.93, -1.32], [-0.32, 0, 0]));
    mk(g, new PlaneGeometry(0.46, 0.23), bas({ color: 0x4ef2b8, transparent: true, opacity: 0.06, side: DoubleSide, depthWrite: false }), [0, 0.93, -1.32], [-0.32, 0, 0]);

    this.yokeGroup = new Group(); this.yokeGroup.position.set(0, 0.09, -1.16);
    mk(this.yokeGroup, new CylinderGeometry(0.048, 0.054, 0.14, 12), frame, null, [Math.PI / 2, 0, 0]);
    mk(this.yokeGroup, new BoxGeometry(0.42, 0.036, 0.036), frame);
    [-0.21, 0.21].forEach((x) => mk(this.yokeGroup, new CylinderGeometry(0.025, 0.028, 0.19, 10), leather, [x, 0.08, 0]));
    mk(this.yokeGroup, new SphereGeometry(0.018, 8, 8), std({ color: 0xe64532, roughness: 0.35 }), [-0.19, 0.17, 0.02]);
    g.add(this.yokeGroup);

    mk(g, new BoxGeometry(0.24, 0.24, 0.34), frame, [-0.82, 0.18, -1.18]);
    mk(g, new PlaneGeometry(0.22, 0.28), bas({ map: createQuadrantPlateTexture() }), [-0.82, 0.305, -1.17], [-Math.PI / 2 + 0.18, 0, 0]);
    const mkL = (x, h, r, w, col) => {
      const lv = new Group(); lv.position.set(x, 0.28, -1.16);
      mk(lv, new CylinderGeometry(0.01, 0.012, h, 8), screw, [0, h * 0.5, 0]);
      mk(lv, new CylinderGeometry(r, r, w, 12), std({ color: col, roughness: 0.4, metalness: 0.25 }), [0, h, 0], [0, 0, Math.PI / 2]);
      g.add(lv); return lv;
    };
    this.throttleLever = mkL(-0.89, 0.21, 0.032, 0.068, 0xe87b1e);
    this.propLever = mkL(-0.82, 0.19, 0.025, 0.052, 0x2e82c4);
    mkL(-0.75, 0.17, 0.024, 0.048, 0xd63b2f).rotation.x = 0.22;
  }

  update(aero, input, systems, ils, visible) {
    this.group.visible = visible; if (!visible) return;
    this.yokeGroup.rotation.z = -input.roll * 0.52; this.yokeGroup.position.z = -1.16 + input.pitch * 0.05;
    this.throttleLever.rotation.x = -0.35 + aero.throttle * 0.72;
    this.propLever.rotation.x = -0.18 + Math.min(1, aero.propRpm / 2800) * 0.45;
    for (const led of this.gearLedMeshes) led.material.color.setHex(aero.gearDown ? 0x4ef2b8 : 0x2a3542);
    this.gauges.render(aero, systems, ils);
  }
}
