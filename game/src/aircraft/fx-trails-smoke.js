// Airborne FX pool: layered wispy tire-touchdown rubber smoke & continuous Phos-Chek/white mist wildfire retardant curtain.

import * as THREE from 'three';
import { createVolumetricPuffTexture } from '../world/procedural-textures.js';

export class AircraftFxTrails {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.tireTex = createVolumetricPuffTexture('tire');
    this.mistTex = createVolumetricPuffTexture('cloud');

    for (let i = 0; i < 84; i++) {
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.tireTex, color: 0xf4f8fc, transparent: true, opacity: 0, depthWrite: false,
      }));
      spr.visible = false;
      scene.add(spr);
      this.particles.push({ sprite: spr, life: 0, maxLife: 1, vel: new THREE.Vector3(), gravity: 0, s0: 2, s1: 8 });
    }
  }

  emitSmoke(pos, count = 14, colorHex = 0xf5f9fc) {
    let n = 0;
    for (let i = 0; i < this.particles.length && n < count; i++) {
      const p = this.particles[i];
      if (p.life <= 0) {
        const frac = n / Math.max(1, count - 1);
        const wheelZ = (n % 2 === 0 ? -1.85 : 1.85);
        p.life = 1.1 + frac * 0.4;
        p.maxLife = p.life;
        p.sprite.visible = true;
        p.sprite.material.map = this.tireTex;
        p.sprite.material.color.setHex(colorHex);
        p.sprite.material.opacity = 0.78 - frac * 0.42;
        // Trail cleanly behind BOTH main landing gear tires along the asphalt!
        p.sprite.position.set(
          pos.x + 1.2 + frac * 15.5,
          pos.y - 0.55 + frac * 1.45 + Math.sin(n * 2.1) * 0.25,
          pos.z + wheelZ * (1 + frac * 0.45) + Math.cos(n * 1.7) * 0.35,
        );
        p.vel.set(4.0, 0.8 + frac * 0.7, (n % 2 === 0 ? -0.4 : 0.4));
        p.gravity = 0;
        p.s0 = 2.0 + frac * 4.8;
        p.s1 = 5.5 + frac * 6.0;
        p.sprite.scale.set(p.s0 * 1.45, p.s0 * 0.78, 1);
        n++;
      }
    }
  }

  emitRetardantDrop(pos, vel, count = 46) {
    let n = 0;
    const sp = Math.max(20, vel.length()), dx = vel.x / sp, dz = vel.z / sp;
    for (let i = 0; i < this.particles.length && n < count; i++) {
      const p = this.particles[i];
      if (p.life <= 0) {
        const f = n / Math.max(1, count - 1), bk = 1.4 + f * 36, dy = 1.2 + Math.pow(f, 1.55) * 42, sw = Math.sin(n * 2.7) * (0.65 + f * 2.6);
        p.life = p.maxLife = 1.8; p.sprite.visible = true; p.sprite.material.map = this.mistTex;
        p.sprite.material.color.setHex(n % 3 === 0 ? 0xfffaf6 : (n % 3 === 1 ? 0xff543c : 0xff8870));
        p.sprite.material.opacity = 0.94 - f * 0.22;
        p.sprite.position.set(pos.x - dx * bk + (-dz) * sw, pos.y - dy, pos.z - dz * bk + dx * sw);
        p.vel.set(vel.x * 0.16, -15 - f * 12, vel.z * 0.16); p.gravity = -16;
        p.s0 = 3.2 + f * 7.6; p.s1 = 8.5 + f * 10; p.sprite.scale.set(p.s0 * 1.24, p.s0 * 1.04, 1); n++;
      }
    }
  }

  update(dt) {
    for (const p of this.particles) {
      if (p.life > 0) {
        p.life -= dt;
        p.vel.y += p.gravity * dt;
        p.sprite.position.addScaledVector(p.vel, dt);
        const t = 1 - Math.max(0, p.life / p.maxLife);
        const sc = p.s0 + (p.s1 - p.s0) * t;
        p.sprite.scale.set(sc * 1.2, sc * 0.9, 1);
        p.sprite.material.opacity = (1 - t) * 0.78;
        if (p.life <= 0) p.sprite.visible = false;
      }
    }
  }
}
