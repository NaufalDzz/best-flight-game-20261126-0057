// Sculpted SW-9 Shearwater 3D airframe: Lathe fuselage, riveted livery, dihedral wings, prop blur, warm-lit canopy & gear.
import * as THREE from 'three';
import { createAircraftLiveryTextures, createGlowSpriteTexture, createPropBlurTexture, createWingSkinTexture } from '../world/procedural-textures.js';
import { Cockpit3DPanel } from './cockpit-3d-panel.js';
import { AircraftFxTrails } from './fx-trails-smoke.js';

const { Mesh, Group, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, CircleGeometry, TorusGeometry, LatheGeometry, ExtrudeGeometry, Shape, Vector2, MeshStandardMaterial, MeshBasicMaterial, Sprite, SpriteMaterial, AdditiveBlending, DoubleSide } = THREE;
const mk = (p, g, m, pos, rot) => { const o = new Mesh(g, m); if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot); p.add(o); return o; };
const std = (o) => new MeshStandardMaterial(o);
const bas = (o) => new MeshBasicMaterial(o);

export class AircraftAirframeModel {
  constructor(scene) {
    this.root = new Group(); scene.add(this.root);
    this.exteriorGroup = new Group(); this.root.add(this.exteriorGroup);
    this.cockpit = new Cockpit3DPanel(this.root);
    this.fx = new AircraftFxTrails(scene);
    this.exhaustFlames = [];
    this._buildExterior();
  }

  _buildExterior() {
    const ext = this.exteriorGroup, { map, bumpMap } = createAircraftLiveryTextures();
    const hull = std({ map, bumpMap, bumpScale: 0.022, roughness: 0.3, metalness: 0.36 });
    const wing = std({ map: createWingSkinTexture(), roughness: 0.34, metalness: 0.3 });
    const ivory = std({ color: 0xf7f1e4, roughness: 0.3, metalness: 0.24 });
    const stripe = std({ color: 0xe03d1c, roughness: 0.3, metalness: 0.28 });
    const gold = std({ color: 0xffc244, roughness: 0.3, metalness: 0.48 });
    const dark = std({ color: 0x1c2632, roughness: 0.36, metalness: 0.74 });
    const chrome = std({ color: 0xc2cddb, roughness: 0.18, metalness: 0.9 });
    const glass = std({ color: 0x2a5472, emissive: 0x2c4654, emissiveIntensity: 0.56, roughness: 0.06, metalness: 0.78, transparent: true, opacity: 0.66 });

    const fGeo = new LatheGeometry([[.01, -5.55], [.44, -5.15], [.76, -4.35], [.94, -3.1], [.98, -1.6], [.94, -.25], [.82, 1.25], [.58, 3.05], [.32, 4.95], [.14, 6.25], [.01, 6.45]].map(([r, y]) => new Vector2(r, y)), 28);
    fGeo.rotateX(Math.PI / 2); fGeo.scale(0.94, 1.06, 1);
    mk(ext, fGeo, hull, [0, 0.08, 0]);
    const dGeo = new ConeGeometry(0.52, 4.6, 10); dGeo.scale(0.62, 1, 0.85); dGeo.rotateX(Math.PI / 2 + 0.14);
    mk(ext, dGeo, ivory, [0, 0.82, 2.35]);
    mk(ext, new BoxGeometry(0.72, 0.44, 1.65), dark, [0, -0.78, -3.85]);
    mk(ext, new BoxGeometry(0.76, 0.46, 0.14), stripe, [0, -0.78, -4.65]);
    [-0.84, 0.84].forEach((ex) => mk(ext, new CylinderGeometry(0.11, 0.14, 0.92, 10), chrome, [ex, -0.1, -3.55], [Math.PI / 2 + 0.12, 0, ex < 0 ? 0.25 : -0.25]));

    const cGeo = new SphereGeometry(0.84, 24, 16); cGeo.scale(0.92, 0.84, 2.55);
    mk(ext, cGeo, glass, [0, 0.84, -0.82]);
    [-1.48, -0.62].forEach((bz) => { const b = mk(ext, new TorusGeometry(0.76, 0.045, 8, 22, Math.PI), dark, [0, 0.78, bz]); b.scale.set(0.95, 0.92, 1); });
    mk(ext, new BoxGeometry(0.56, 0.66, 0.14), dark, [0, 0.82, -0.18], [-0.18, 0, 0]);
    mk(ext, new SphereGeometry(0.24, 14, 12), std({ color: 0xf4f6fa, roughness: 0.22 }), [0, 1.05, -0.58]);
    mk(ext, new BoxGeometry(0.92, 0.30, 0.16), bas({ color: 0x4ef2c4 }), [0, 0.76, -1.72]);
    mk(ext, new BoxGeometry(0.88, 0.2, 0.28), bas({ color: 0xffc858 }), [0, 0.94, -1.52]);

    const wS = new Shape(); wS.moveTo(0.45, -2.25); wS.lineTo(6.15, -1.18); wS.lineTo(6.15, -0.28); wS.lineTo(0.45, 0.18); wS.closePath();
    const wG = new ExtrudeGeometry(wS, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.055, bevelSegments: 3 }); wG.rotateX(Math.PI / 2);
    const rWG = new Group(); rWG.rotation.z = 0.055; const rWM = mk(rWG, wG, wing, [0, 0.16, 0]);
    const lWG = new Group(); lWG.rotation.z = -0.055; const lWM = rWM.clone(); lWM.scale.x = -1; lWG.add(lWM);
    const wlS = new Shape(); wlS.moveTo(0, 0); wlS.lineTo(0.45, 1.15); wlS.lineTo(0.95, 1.15); wlS.lineTo(0.98, 0); wlS.closePath();
    const wlG = new ExtrudeGeometry(wlS, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }); wlG.rotateY(-Math.PI / 2);
    const tkG = new LatheGeometry([[.01, -1.45], [.19, -.95], [.22, 0], [.19, .92], [.01, 1.38]].map(([r, y]) => new Vector2(r, y)), 14); tkG.rotateX(Math.PI / 2);

    [-1, 1].forEach((s) => {
      const wg = s > 0 ? rWG : lWG;
      mk(wg, new BoxGeometry(5.65, 0.15, 0.24), dark, [s * 3.28, 0.06, -1.72], [0, s * -0.185, 0]);
      mk(wg, new BoxGeometry(1.15, 0.26, 0.98), stripe, [s * 5.25, 0.05, -0.76]);
      mk(wg, new BoxGeometry(0.18, 0.27, 1.02), gold, [s * 4.58, 0.05, -0.8]);
      mk(wg, wlG, stripe, [s * 6.18, 0.05, -1.24], [0, 0, s < 0 ? 0.28 : -0.28]);
      mk(wg, new BoxGeometry(0.14, 0.42, 1.25), dark, [s * 2.55, -0.18, -1.05]);
      mk(wg, tkG, dark, [s * 2.55, -0.44, -1.05]);
      mk(wg, new SphereGeometry(0.13, 8, 8), bas({ color: 0xfff5d6 }), [s * 2.05, 0.05, -1.96]);
    });
    this.leftAileron = mk(lWG, new BoxGeometry(2.15, 0.11, 0.4), stripe, [-4.35, 0.05, -0.2]);
    this.rightAileron = mk(rWG, new BoxGeometry(2.15, 0.11, 0.4), stripe, [4.35, 0.05, -0.2]);
    this.leftFlap = mk(lWG, new BoxGeometry(1.95, 0.11, 0.46), dark, [-2, 0.03, 0.06]);
    this.rightFlap = mk(rWG, new BoxGeometry(1.95, 0.11, 0.46), dark, [2, 0.03, 0.06]);
    ext.add(rWG, lWG);

    const fS = new Shape(); fS.moveTo(3.4, 0.32); fS.lineTo(5.55, 2.75); fS.lineTo(6.18, 2.75); fS.lineTo(6.02, 0.32); fS.closePath();
    const finG = new ExtrudeGeometry(fS, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2 }); finG.rotateY(-Math.PI / 2);
    mk(ext, finG, stripe, [0.08, 0, 0]);
    mk(ext, new BoxGeometry(0.24, 0.24, 1.35), gold, [0, 2.18, 5.45]);
    this.rudder = mk(ext, new BoxGeometry(0.14, 2.18, 0.56), ivory, [0, 1.54, 6.26]);
    const hS = new Shape(); hS.moveTo(0.22, 4.68); hS.lineTo(2.45, 5.34); hS.lineTo(2.45, 5.86); hS.lineTo(0.22, 5.92); hS.closePath();
    const hG = new ExtrudeGeometry(hS, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1 }); hG.rotateX(Math.PI / 2);
    const rSt = mk(ext, hG, ivory, [0, 0.58, 0]); const lSt = rSt.clone(); lSt.scale.x = -1; ext.add(lSt);
    this.elevator = mk(ext, new BoxGeometry(4.4, 0.1, 0.44), stripe, [0, 0.52, 6.06]);

    this.propGroup = new Group(); this.propGroup.position.set(0, 0.08, -5.52);
    const spG = new LatheGeometry([[.01, -.82], [.26, -.45], [.45, .02], [.46, .22]].map(([r, y]) => new Vector2(r, y)), 18); spG.rotateX(Math.PI / 2);
    mk(this.propGroup, spG, stripe);
    for (let i = 0; i < 4; i++) {
      const hd = new Group(); hd.rotation.z = (i * Math.PI) / 2;
      const bl = mk(hd, new BoxGeometry(0.18, 1.62, 0.036), dark, [0, 0.82, 0], [0, 0.26, 0]);
      mk(bl, new BoxGeometry(0.19, 0.22, 0.042), gold, [0, 0.7, 0]); this.propGroup.add(hd);
    }
    mk(this.propGroup, new CircleGeometry(1.78, 28), bas({ map: createPropBlurTexture(), transparent: true, opacity: 0.72, side: DoubleSide, depthWrite: false }));
    ext.add(this.propGroup);

    [-0.86, 0.86].forEach((ex) => this.exhaustFlames.push(mk(ext, new ConeGeometry(0.12, 1.1, 8), bas({ color: 0xffa64a, transparent: true, opacity: 0.45, blending: AdditiveBlending, depthWrite: false }), [ex, -0.1, -2.75], [Math.PI / 2, 0, 0])));
    [[-6.45, 1.18, -0.82, 0xff3b30, '#ffaba4', 'rgba(255,58,48,.55)'], [6.45, 1.18, -0.82, 0x38f29c, '#a8ffe2', 'rgba(56,242,156,.55)'], [0, 2.76, 5.75, 0xffffff, '#ffffff', 'rgba(255,245,220,.48)']].forEach(([x, y, z, col, c1, c2]) => {
      mk(ext, new SphereGeometry(0.14, 8, 8), bas({ color: col }), [x, y, z]);
      const sp = new Sprite(new SpriteMaterial({ map: createGlowSpriteTexture(c1, c2), transparent: true, blending: AdditiveBlending, depthWrite: false }));
      sp.position.set(x, y, z); sp.scale.set(1.45, 1.45, 1); ext.add(sp);
    });

    const vGeo = new CylinderGeometry(0.012, 0.055, 5.2, 6, 1, true); vGeo.rotateX(Math.PI / 2); vGeo.translate(0, 0, 2.6);
    this.vortexLeft = mk(ext, vGeo, bas({ color: 0xfff8f0, transparent: true, opacity: 0.1, depthWrite: false }), [-6.42, 1.16, -0.5]);
    this.vortexRight = mk(ext, vGeo, bas({ color: 0xfff8f0, transparent: true, opacity: 0.1, depthWrite: false }), [6.42, 1.16, -0.5]);

    this.gearGroup = new Group();
    const tire = std({ color: 0x181c22, roughness: 0.92 }), wG2 = new CylinderGeometry(0.34, 0.34, 0.24, 14), hG2 = new CylinderGeometry(0.16, 0.16, 0.26, 10);
    wG2.rotateZ(Math.PI / 2); hG2.rotateZ(Math.PI / 2);
    for (const [gx, gy, gz] of [[0, -1.24, -3.25], [-1.85, -1.24, -0.75], [1.85, -1.24, -0.75]]) {
      mk(this.gearGroup, new CylinderGeometry(0.085, 0.068, 1.24, 10), chrome, [gx, gy + 0.58, gz]);
      mk(this.gearGroup, wG2, tire, [gx, gy, gz]); mk(this.gearGroup, hG2, chrome, [gx, gy, gz]);
    }
    ext.add(this.gearGroup);
  }

  update(dt, aero, input, systems, ils, isCockpit) {
    this.root.position.copy(aero.position); this.root.quaternion.copy(aero.quaternion);
    this.exteriorGroup.visible = !isCockpit;
    this.cockpit.update(aero, input, systems, ils, isCockpit);
    this.propGroup.rotation.z += dt * (aero.propRpm * 0.025);
    this.leftAileron.rotation.x = input.roll * 0.42; this.rightAileron.rotation.x = -input.roll * 0.42;
    this.leftFlap.rotation.x = this.rightFlap.rotation.x = (aero.flapsDeg / 25) * 0.52;
    this.elevator.rotation.x = -input.pitch * 0.4; this.rudder.rotation.y = input.yaw * 0.42;
    this.gearGroup.visible = aero.gearDown;
    const pS = 0.3 + aero.throttle * 1.05;
    for (const c of this.exhaustFlames) { c.scale.set(1, pS, 1); c.material.opacity = aero.throttle > 0.12 ? 0.2 + aero.throttle * 0.4 : 0; }
    const vA = aero.airspeedKts > 145 ? Math.max(0, Math.min(0.24, (aero.gLoad - 1.4) * 0.18)) : 0;
    this.vortexLeft.visible = this.vortexRight.visible = vA > 0.02;
    this.vortexLeft.material.opacity = this.vortexRight.material.opacity = vA;
    this.fx.update(dt);
  }
}
