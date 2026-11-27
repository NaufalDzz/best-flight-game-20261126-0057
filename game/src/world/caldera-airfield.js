// Caldera Field Runway 27: weathered asphalt, ALSF-2 strobes, bright 4-lamp PAPI, signed hangars, ATC tower & windsock.
import * as THREE from 'three';
import { RUNWAY_27 } from '../sim/landing-crash-physics.js';
import { createCorrugatedMetalTexture, createGlowSpriteTexture, createHangarSignTexture, createRunwayAsphaltTexture } from './procedural-textures.js';

const { Mesh, Group, BoxGeometry, CylinderGeometry, SphereGeometry, PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, Sprite, SpriteMaterial, AdditiveBlending } = THREE;
const mk = (p, g, m, pos, rot) => { const o = new Mesh(g, m); if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot); p.add(o); return o; };
const std = (o) => new MeshStandardMaterial(o);
const bas = (o) => new MeshBasicMaterial(o);
const spr = (p, map, x, y, z, sc) => { const s = new Sprite(new SpriteMaterial({ map, transparent: true, blending: AdditiveBlending, depthWrite: false })); s.position.set(x, y, z); s.scale.set(sc, sc, 1); p.add(s); return s; };

export class CalderaAirfieldBuilder {
  constructor(parentGroup) {
    this.group = new Group(); parentGroup.add(this.group);
    this.papiMeshes = []; this.papiHalos = [];
    this._buildAirfield();
  }

  _buildAirfield() {
    const g = this.group, y = RUNWAY_27.elevationM;
    const rG = new PlaneGeometry(RUNWAY_27.lengthM, RUNWAY_27.widthM); rG.rotateX(-Math.PI / 2);
    mk(g, rG, std({ map: createRunwayAsphaltTexture(), roughness: 0.86, metalness: 0.06 }), [0, y + 0.14, 0]);
    mk(g, new BoxGeometry(RUNWAY_27.lengthM + 40, 0.18, RUNWAY_27.widthM + 18), std({ color: 0x5c5b52, roughness: 0.95 }), [0, y + 0.03, 0]);
    const apronM = std({ color: 0x3b424c, roughness: 0.88 }), yP = bas({ color: 0xf2bc44 });
    mk(g, new BoxGeometry(310, 0.22, 92), apronM, [-40, y + 0.08, -74]);
    [-160, 55].forEach((tx) => {
      mk(g, new BoxGeometry(22, 0.22, 34), apronM, [tx, y + 0.08, -32]);
      mk(g, new PlaneGeometry(1.1, 30), yP, [tx, y + 0.21, -32], [-Math.PI / 2, 0, 0]);
    });

    const wH = createGlowSpriteTexture('#fffbe8', 'rgba(255,228,158,.55)'), gH = createGlowSpriteTexture('#b8ffe6', 'rgba(68,242,180,.58)'), rH = createGlowSpriteTexture('#ffc0b8', 'rgba(255,64,52,.66)');
    const postM = std({ color: 0x202730, roughness: 0.7, metalness: 0.5 }), pG = new CylinderGeometry(0.18, 0.22, 0.8, 6), bG = new SphereGeometry(0.35, 8, 8);
    const wB = bas({ color: 0xfff8de }), gB = bas({ color: 0x4ef2b8 }), rB = bas({ color: 0xff4b42 });
    const addL = (lx, lz, k) => {
      mk(g, pG, postM, [lx, y + 0.4, lz]); mk(g, bG, k === 'g' ? gB : k === 'r' ? rB : wB, [lx, y + 0.85, lz]);
      spr(g, k === 'g' ? gH : k === 'r' ? rH : wH, lx, y + 0.9, lz, 5.4);
    };
    for (let x = -440; x <= 440; x += 64) { const k = x > 380 ? 'g' : x < -370 ? 'r' : 'w'; addL(x, -29.5, k); addL(x, 29.5, k); }
    for (let i = 1; i <= 6; i++) {
      const ax = 468 + i * 52, bY = Math.max(4.5, y - i * 1.9), bW = i === 3 ? 28 : 16;
      mk(g, new BoxGeometry(1.1, 0.7, bW), postM, [ax, bY, 0]);
      [-bW * 0.42, 0, bW * 0.42].forEach((lz) => spr(g, i === 1 ? gH : wH, ax + 0.4, bY + 0.6, lz, 8.2));
    }

    const hM = std({ color: 0x1b222c, roughness: 0.6, metalness: 0.45 });
    for (let i = 0; i < 4; i++) {
      const pz = RUNWAY_27.papiPos.z + i * 8.4, isW = i < 2;
      mk(g, new BoxGeometry(4, 2.2, 4.6), hM, [RUNWAY_27.papiPos.x, y + 1.1, pz]);
      this.papiMeshes.push(mk(g, new SphereGeometry(1.45, 12, 12), bas({ color: isW ? 0xfffbe6 : 0xff362b }), [RUNWAY_27.papiPos.x + 2.2, y + 1.35, pz]));
      this.papiHalos.push({ sprite: spr(g, isW ? wH : rH, RUNWAY_27.papiPos.x + 2.8, y + 1.4, pz, 16.5), wTex: wH, rTex: rH });
    }

    const hanM = std({ map: createCorrugatedMetalTexture('#d4c9b8', '#a69a88'), roughness: 0.62, metalness: 0.3 });
    const rfM = std({ map: createCorrugatedMetalTexture('#bd4b2a', '#8c331a'), roughness: 0.5, metalness: 0.38 });
    const stM = std({ color: 0x263342, roughness: 0.5, metalness: 0.65 }), bayM = std({ color: 0x24262c, emissive: 0x6e4418, emissiveIntensity: 0.65, roughness: 0.85 });
    [[-124, 'HANGAR 02 · RESCUE'], [-36, 'HANGAR 01 · CALDERA OPS']].forEach(([hx, lbl]) => {
      mk(g, new BoxGeometry(62, 16, 42), hanM, [hx, y + 8, -116]);
      mk(g, new CylinderGeometry(21.4, 21.4, 63, 18, 1, false, 0, Math.PI), rfM, [hx, y + 16, -116], [0, 0, Math.PI / 2]);
      mk(g, new PlaneGeometry(40, 11.4), bayM, [hx, y + 5.8, -94.8]);
      mk(g, new PlaneGeometry(36, 1.4), bas({ color: 0xffd284 }), [hx, y + 10.8, -94.6]);
      mk(g, new PlaneGeometry(36, 4.2), bas({ map: createHangarSignTexture(lbl) }), [hx, y + 13.8, -94.5]);
    });

    mk(g, new BoxGeometry(11, 28, 11), hanM, [46, y + 14, -104]);
    mk(g, new CylinderGeometry(11.4, 10.6, 1.4, 8), stM, [46, y + 27.6, -104]);
    mk(g, new CylinderGeometry(10.6, 8.6, 7.6, 8), std({ color: 0x3b8ea8, emissive: 0x1a566b, emissiveIntensity: 0.78, roughness: 0.14, metalness: 0.65 }), [46, y + 31.8, -104]);
    mk(g, new CylinderGeometry(11.5, 11.5, 1.4, 8), rfM, [46, y + 36.2, -104]);
    this.radarDish = mk(g, new BoxGeometry(9.5, 1.6, 1.1), wB, [46, y + 39.2, -104]);

    mk(g, new CylinderGeometry(0.22, 0.28, 11.5, 6), stM, [18, y + 5.75, -46]);
    this.windsockGroup = new Group(); this.windsockGroup.position.set(18, y + 11, -46);
    const sO = std({ color: 0xff5a18, emissive: 0x4a1604, emissiveIntensity: 0.35, roughness: 0.65 }), sW = std({ color: 0xf7f4ec, roughness: 0.65 });
    for (let i = 0; i < 4; i++) mk(this.windsockGroup, new CylinderGeometry(0.95 - i * 0.14, 1.1 - i * 0.14, 1.45, 10), i % 2 ? sW : sO, [0.8 + i * 1.4, 0, 0], [0, 0, Math.PI / 2]);
    g.add(this.windsockGroup);

    const tkM = std({ color: 0xe6dfd3, roughness: 0.42, metalness: 0.35 });
    for (let i = 0; i < 3; i++) mk(g, new CylinderGeometry(4.2, 4.2, 16, 14), tkM, [92 + i * 18, y + 5.2, -108], [0, 0, Math.PI / 2]);
  }

  update(dt, time, papi) {
    if (this.radarDish) this.radarDish.rotation.y += dt * 1.8;
    if (this.windsockGroup) this.windsockGroup.rotation.y = Math.sin(time * 2.4) * 0.14;
    for (let i = 0; i < this.papiMeshes.length; i++) {
      const isW = papi[i] === 'white';
      this.papiMeshes[i].material.color.setHex(isW ? 0xfffbe6 : 0xff362b);
      if (this.papiHalos[i]) this.papiHalos[i].sprite.material.map = isW ? this.papiHalos[i].wTex : this.papiHalos[i].rTex;
    }
  }
}
