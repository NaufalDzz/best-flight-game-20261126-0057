// Caldera Straits terrain heightfield, GLSL fractured sandstone/alpine shader, pine forests, bridge, lighthouse & volumetric wildfire ridges.
import * as THREE from 'three';
import { RUNWAY_27 } from '../sim/landing-crash-physics.js';
import { CalderaAirfieldBuilder } from './caldera-airfield.js';
import { createGlowSpriteTexture, createVolumetricPuffTexture } from './procedural-textures.js';
import { SkyCloudsWaterSystem } from './sky-clouds-water.js';

const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dSeg = (px, pz, ax, az, bx, bz) => {
  const vx = bx - ax, vz = bz - az, c1 = vx * (px - ax) + vz * (pz - az);
  if (c1 <= 0) return Math.hypot(px - ax, pz - az);
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) return Math.hypot(px - bx, pz - bz);
  const b = c1 / c2;
  return Math.hypot(px - (ax + b * vx), pz - (az + b * vz));
};

export function getTerrainHeight(x, z) {
  const rwyFlat = 1 - ss(0, 175, Math.hypot(Math.max(0, Math.abs(x) - 510), Math.max(0, Math.abs(z) - 138)));
  const i1 = Math.exp(-((x + 120) ** 2 / 883600 + (z - 10) ** 2 / 313600));
  const cm = Math.exp(-((x + 1480) ** 2 / 1392400 + (z + 820) ** 2 / 672400));
  const nr = Math.exp(-((x - 160) ** 2 / 1299600 + (z + 1580) ** 2 / 409600));
  const lh = Math.exp(-((x - 820) ** 2 / 48400 + (z + 480) ** 2 / 40000));
  const sa = Math.exp(-((x + 620) ** 2 / 176400 + (z - 720) ** 2 / 129600));
  const rocky = (1 - Math.abs(Math.sin(x * 0.0026 + 0.6) * Math.cos(z * 0.0029 - 0.3))) * 0.5
    + (Math.sin(x * 0.0068 - z * 0.0059) * 0.5 + 0.5) * 0.32 + (1 - Math.abs(Math.cos(x * 0.0135 + z * 0.0125))) * 0.18;
  let h = -22 + i1 * (56 + rocky * 84) + cm * (195 + rocky * 175) + nr * (155 + rocky * 135) + lh * (58 + rocky * 24) + sa * (72 + rocky * 52);
  const vd = Math.hypot(x + 2580, z + 1720);
  h += Math.max(0, Math.exp(-(vd * vd) / 608400) * 495 - Math.exp(-(vd * vd) / 22500) * 82);
  const cd = Math.min(dSeg(x, z, -460, -270, -1460, -830), dSeg(x, z, -1460, -830, -2160, -600));
  const rb = 1 - ss(66, 152, cd), gw = 1 - ss(138, 285, cd);
  if (gw > 0.005) h = h * (1 - gw * 0.64) + Math.floor(h / 26) * 4.2 * gw;
  if (rb > 0.005) h = h * (1 - rb) - 18 * rb;
  if (x > 520 && Math.abs(z) < 380) {
    const clr = ss(520, 680, x) * (1 - ss(140, 380, Math.abs(z)));
    h = h * (1 - clr) - 14 * clr;
  }
  if (rwyFlat > 0.001) h = h * (1 - rwyFlat) + RUNWAY_27.elevationM * rwyFlat;
  return Math.max(0, h);
}

function createTerrainShaderMaterial(sunDir) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() }, uSunColor: { value: new THREE.Color(0xffe3b0) },
      uSkyAmbient: { value: new THREE.Color(0x88b8de) }, uGroundBounce: { value: new THREE.Color(0x9a5c3c) },
      uFogColor: { value: new THREE.Color(0xdea97d) }, uFogSunColor: { value: new THREE.Color(0xffcc8a) }, uFogDensity: { value: 0.00016 },
    },
    vertexShader: `varying vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `
      uniform vec3 uSunDir,uSunColor,uSkyAmbient,uGroundBounce,uFogColor,uFogSunColor;uniform float uFogDensity;varying vec3 vW,vN;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n2(p);p=p*2.07+vec2(13.1,7.7);a*=.5;}return v;}
      void main(){
        float h=vW.y;vec3 n=normalize(vN);float sl=1.-clamp(n.y,0.,1.),m=fbm(vW.xz*.0032),d=fbm(vW.xz*.036),mi=n2(vW.xz*.19);
        float sp=h*.34+m*7.2+d*2.2,s1=sin(sp)*.5+.5,s2=sin(sp*3.1+1.2)*.5+.5,ck=smoothstep(.62,.92,n2(vec2(vW.x*.09+vW.z*.09,h*.035)));
        vec3 sh=mix(vec3(.24,.22,.2),vec3(.56,.46,.35),smoothstep(-.5,5.,h));
        vec3 sc=mix(vec3(.2,.13,.11),vec3(.38,.22,.16),d);
        vec3 md=mix(vec3(.24,.44,.25),vec3(.4,.52,.28),d),pn=mix(vec3(.14,.32,.21),vec3(.24,.4,.25),m);
        vec3 cy=mix(vec3(.42,.2,.14),mix(vec3(.7,.34,.2),vec3(.9,.54,.31),s1),s1*.62+s2*.38)*(1.-ck*.26);
        vec3 ba=mix(vec3(.3,.29,.32),vec3(.52,.46,.42),d)*(1.-ck*.22),sn=mix(vec3(.88,.93,.98),vec3(.99,.98,.96),d);
        float cM=smoothstep(-320.,-760.,vW.x)*smoothstep(260.,-140.,vW.z);
        vec3 b=mix(mix(sh,sc,cM),mix(md,pn,smoothstep(14.,78.,h)*.72+m*.28),smoothstep(1.5,8.+d*7.,h));
        float cl=smoothstep(.12,.36,sl+cM*.24);
        b=mix(b,mix(ba,cy,clamp(cM*.88+.34*(1.-smoothstep(125.,255.,h)),0.,1.)),cl);
        b=mix(b,ba,smoothstep(155.,225.,h)*.64);
        float sL=212.+m*34.+sl*72.;b=mix(b,sn,smoothstep(sL-18.,sL+20.,h)*(1.-smoothstep(.45,.68,sl)));
        float fd=length(vW.xz-vec2(-560.,-1220.));
        b=mix(b,vec3(.14,.1,.09),(1.-smoothstep(22.,72.,fd))*.78);
        float em=(1.-smoothstep(6.,44.,fd))*smoothstep(.54,.84,d);
        b*=(.84+d*.22+mi*.1)*mix(1.,.82+s2*.28,cl);
        vec3 sun=normalize(uSunDir);float bm=(d-.5)*.38+(s1-.5)*.28*cl-ck*.22*cl;
        vec3 ln=normalize(n+vec3(bm,0.,-bm*.7));
        vec3 col=b*(mix(uGroundBounce,uSkyAmbient,ln.y*.5+.5)*.54+uSunColor*(max(0.,dot(ln,sun))*.9+max(0.,(dot(ln,sun)+.44)/1.44)*.3))+vec3(1.8,.52,.1)*em*1.4;
        vec3 tc=vW-cameraPosition;float di=length(tc);
        gl_FragColor=vec4(mix(col,mix(uFogColor,uFogSunColor,pow(max(0.,dot(tc/max(1.,di),sun)),4.)*.6),clamp(1.-exp(-pow(di*uFogDensity,1.3)),0.,.92)),1.);
      }
    `,
  });
}

export class TerrainWorldBuilder {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.sunDir = new THREE.Vector3(-0.62, 0.29, -0.73).normalize();
    this.atmosphere = new SkyCloudsWaterSystem(scene, this.sunDir);
    this.airfield = new CalderaAirfieldBuilder(this.group);
    this.waypointGroup = new THREE.Group();
    this.group.add(this.waypointGroup);
    this.waypointObjects = [];
    this.terrainMat = null;
    this.lighthouseBeam = null;
    this._buildTerrain(); this._buildForests(); this._buildBridge(); this._buildCoastLandmarks();
  }

  setSkyTheme(theme) {
    const sq = theme === 'dusk-squall';
    this.atmosphere.setTheme(theme);
    this.terrainMat.uniforms.uSunColor.value.setHex(sq ? 0xffb77c : 0xffe3b0);
    this.terrainMat.uniforms.uFogColor.value.setHex(sq ? 0x867282 : 0xdea97d);
    this.terrainMat.uniforms.uFogSunColor.value.setHex(sq ? 0xe59c72 : 0xffcc8a);
    this.terrainMat.uniforms.uFogDensity.value = sq ? 0.00022 : 0.00016;
  }

  _buildTerrain() {
    const g = new THREE.PlaneGeometry(6800, 6800, 232, 232); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - 550, z = p.getZ(i) - 450, h = getTerrainHeight(x, z);
      p.setXYZ(i, x, h <= 0.1 ? -14 : h, z);
    }
    g.computeVertexNormals();
    this.terrainMat = createTerrainShaderMaterial(this.sunDir);
    this.group.add(new THREE.Mesh(g, this.terrainMat));
  }

  _buildForests() {
    const pl = []; let s = 7331;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const groves = [[-280, -145, 160, 75, 32], [215, -135, 165, 70, 32], [-210, 125, 190, 70, 30], [185, 122, 175, 65, 28],
      [-680, -110, 240, 120, 26], [-1260, -1160, 300, 180, 26], [780, -450, 120, 110, 24],
      [-560, -1220, 220, 180, 78], [-390, -1110, 140, 120, 34], [240, -1340, 250, 180, 40]];
    for (const [gx, gz, rx, rz, cnt] of groves) {
      for (let i = 0; i < cnt; i++) {
        const tx = gx + (rnd() * 2 - 1) * rx, tz = gz + (rnd() * 2 - 1) * rz;
        if ((Math.abs(tx) < 510 && tz > -145 && tz < 70) || Math.hypot(tx + 960, tz + 510) < 120 || Math.hypot(tx + 562, tz + 1242) < 34) continue;
        const th = getTerrainHeight(tx, tz);
        if (th >= 8 && th <= 215) pl.push([tx, th, tz, 0.72 + rnd() * 0.82, rnd() * Math.PI * 2]);
      }
    }
    const n = pl.length, d = new THREE.Object3D();
    const parts = [
      [new THREE.CylinderGeometry(0.9, 1.35, 7, 6), 0x4e3424, 3.2],
      [new THREE.ConeGeometry(6.8, 13, 7), 0x1d442b, 10.5],
      [new THREE.ConeGeometry(5.2, 11, 7), 0x255334, 16.5],
      [new THREE.ConeGeometry(3.4, 8.5, 7), 0x2f6440, 21.8],
    ].map(([geo, col, yo]) => ({ im: new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.86, flatShading: true }), n), yo }));
    for (let i = 0; i < n; i++) {
      const [tx, th, tz, sc, rot] = pl[i];
      d.rotation.set(0, rot, 0); d.scale.set(sc, sc, sc);
      for (const pt of parts) { d.position.set(tx, th + pt.yo * sc, tz); d.updateMatrix(); pt.im.setMatrixAt(i, d.matrix); }
    }
    parts.forEach((pt) => this.group.add(pt.im));
  }

  _buildBridge() {
    const br = new THREE.Group(); br.position.set(-1460, 0, -830); br.rotation.y = 0.52;
    const red = new THREE.MeshStandardMaterial({ color: 0xc93f28, roughness: 0.4, metalness: 0.48 });
    const dck = new THREE.MeshStandardMaterial({ color: 0x363d46, roughness: 0.82 });
    const pir = new THREE.MeshStandardMaterial({ color: 0x7b756c, roughness: 0.9 });
    const cbl = new THREE.MeshStandardMaterial({ color: 0xe09b56, roughness: 0.36, metalness: 0.58 });
    const rH = createGlowSpriteTexture('#ffaba4', 'rgba(255,64,54,.55)');
    const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); br.add(o); };
    add(new THREE.BoxGeometry(22, 4.5, 440), dck, 0, 84, 0);
    [-11.2, 11.2].forEach((gx) => add(new THREE.BoxGeometry(1.4, 6.2, 440), red, gx, 85.2, 0));
    [-112, 112].forEach((tz) => {
      add(new THREE.BoxGeometry(34, 24, 22), pir, 0, 6, tz);
      [-11, 11].forEach((tx) => { add(new THREE.BoxGeometry(6.5, 95, 7.5), red, tx, 58, tz); add(new THREE.BoxGeometry(5, 92, 6), red, tx, 148, tz); });
      [52, 116, 152, 188].forEach((cy) => add(new THREE.BoxGeometry(26, 5.2, 5.5), red, 0, cy, tz));
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: rH, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      s.position.set(0, 196, tz); s.scale.set(18, 18, 1); br.add(s);
    });
    [-11, 11].forEach((cx) => {
      const pts = [];
      for (let z = -212; z <= 212; z += 16) {
        const cy = Math.abs(z) <= 112 ? 96 + 96 * (z / 112) ** 2 : 192 - 104 * ((Math.abs(z) - 112) / 100);
        pts.push(new THREE.Vector3(cx, cy, z));
        if (Math.abs(z) < 196 && Math.abs(Math.abs(z) - 112) > 10) {
          const h = Math.max(4, cy - 86);
          add(new THREE.CylinderGeometry(0.38, 0.38, h, 5), cbl, cx, 86 + h * 0.5, z);
        }
      }
      br.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 1.5, 6, false), cbl));
    });
    this.group.add(br);
  }

  _buildCoastLandmarks() {
    const lh = new THREE.Group(); lh.position.set(820, getTerrainHeight(820, -480), -480);
    const wM = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.6 }), rM = new THREE.MeshStandardMaterial({ color: 0xc93828, roughness: 0.52 });
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(5.5 - i * 0.6, 6.1 - i * 0.6, 8.5, 14), i % 2 ? rM : wM); b.position.y = 4.25 + i * 8.5; lh.add(b); }
    const lnt = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 5.2, 12), new THREE.MeshBasicMaterial({ color: 0xffe99d })); lnt.position.y = 36.5; lh.add(lnt);
    const bG = new THREE.ConeGeometry(18, 180, 12, 1, true); bG.rotateZ(-Math.PI / 2); bG.translate(90, 0, 0);
    this.lighthouseBeam = new THREE.Mesh(bG, new THREE.MeshBasicMaterial({ color: 0xffe596, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.lighthouseBeam.position.y = 36.5; lh.add(this.lighthouseBeam); this.group.add(lh);
    const sh = new THREE.Group(); sh.position.set(860, 1.5, 220); sh.rotation.y = 0.42;
    sh.add(new THREE.Mesh(new THREE.BoxGeometry(22, 10, 96), new THREE.MeshStandardMaterial({ color: 0x203448, roughness: 0.65 })));
    const dk = new THREE.Mesh(new THREE.BoxGeometry(19.5, 2, 88), new THREE.MeshStandardMaterial({ color: 0xa2452d, roughness: 0.78 })); dk.position.y = 6;
    const br = new THREE.Mesh(new THREE.BoxGeometry(17, 16, 18), wM); br.position.set(0, 14, -26); sh.add(dk, br); this.group.add(sh);
  }

  setMissionWaypoints(mission) {
    while (this.waypointGroup.children.length) this.waypointGroup.remove(this.waypointGroup.children[0]);
    this.waypointObjects = [];
    const emTex = createGlowSpriteTexture('#fff3ba', 'rgba(255,96,24,.68)'), smTex = createVolumetricPuffTexture('smoke');
    for (let i = 0; i < mission.waypoints.length; i++) {
      const wp = mission.waypoints[i], nx = mission.waypoints[i + 1], hd = new THREE.Group();
      hd.position.set(wp.x, wp.y, wp.z);
      if (wp.kind === 'wildfire') {
        const gy = getTerrainHeight(wp.x, wp.z); hd.position.y = gy;
        const fl = new THREE.PointLight(0xff6b24, 3.6, 160); fl.position.set(0, 18, 0); hd.add(fl);
        [[-44, -8], [-32, 4], [-22, -6], [-12, 8], [-2, -2], [10, 6], [20, -6], [32, 4], [42, -8], [-26, -18], [0, -16], [24, -14], [-14, 18], [14, 16]].forEach(([ox, oz], k) => {
          const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: emTex, color: k % 2 ? 0xffb844 : 0xff7824, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
          const sc = 18 + (k % 4) * 5; g.position.set(ox, getTerrainHeight(wp.x + ox, wp.z + oz) - gy + 5.5, oz); g.scale.set(sc * 1.35, sc * 0.72, 1); hd.add(g);
        });
        for (const [cx, cz] of [[-38, -8], [-12, 6], [14, -6], [36, 4]]) {
          for (let p = 0; p < 9; p++) {
            const sm = new THREE.Sprite(new THREE.SpriteMaterial({ map: smTex, color: p < 2 ? 0xffa84c : (p < 5 ? 0x9c7b6a : 0xc8b8ac), transparent: true, opacity: 0.86 - p * 0.05, depthWrite: false }));
            const ly = getTerrainHeight(wp.x + cx, wp.z + cz) - gy, sc = 28 + p * 14;
            sm.position.set(cx + p * 8 + Math.sin(p * 1.9 + cx) * 7, ly + 12 + p * 17, cz - p * 7); sm.scale.set(sc * 1.24, sc * 0.96, 1); hd.add(sm);
          }
        }
        for (let e = 0; e < 22; e++) {
          const ex = -44 + ((e * 19) % 88), ez = -20 + ((e * 13) % 40), ey = getTerrainHeight(wp.x + ex, wp.z + ez) - gy + 14 + (e % 7) * 11;
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emTex, color: e % 2 ? 0xffe886 : 0xff942e, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
          const sc = 3.8 + (e % 3) * 1.6; sp.position.set(ex, ey, ez); sp.scale.set(sc, sc, 1); hd.add(sp);
        }
      } else {
        const oM = new THREE.MeshBasicMaterial({ color: 0xffbf44, transparent: true, opacity: 0.92 }), iM = new THREE.MeshBasicMaterial({ color: 0x4ef2c4, transparent: true, opacity: 0.72 });
        hd.add(new THREE.Mesh(new THREE.TorusGeometry(wp.radius, 1.15, 12, 48), oM), new THREE.Mesh(new THREE.TorusGeometry(wp.radius * 0.91, 0.42, 8, 48), iM));
        const tG = new THREE.BoxGeometry(1.6, 6.2, 1.6);
        for (let t = 0; t < 4; t++) {
          const a = (t * Math.PI) / 2 + Math.PI / 4, tk = new THREE.Mesh(tG, oM);
          tk.position.set(Math.cos(a) * (wp.radius + 2.8), Math.sin(a) * (wp.radius + 2.8), 0); tk.rotation.z = a + Math.PI / 2; hd.add(tk);
        }
        if (nx) hd.lookAt(nx.x, nx.y, nx.z); else hd.lookAt(RUNWAY_27.thresholdX, RUNWAY_27.elevationM + 20, 0);
      }
      this.waypointGroup.add(hd); this.waypointObjects.push({ holder: hd, wp });
    }
  }

  update(dt, time, activeIdx, papiLamps, hideRunwayRings = false) {
    this.atmosphere.update(time); this.airfield.update(dt, time, papiLamps);
    if (this.lighthouseBeam) this.lighthouseBeam.rotation.y += dt * 0.7;
    for (let i = 0; i < this.waypointObjects.length; i++) {
      const { holder, wp } = this.waypointObjects[i];
      if ((i < activeIdx && wp.kind !== 'wildfire') || (hideRunwayRings && wp.kind !== 'wildfire')) holder.visible = false;
      else {
        holder.visible = true;
        if (wp.kind !== 'wildfire') {
          const cur = i === activeIdx;
          holder.scale.setScalar(cur ? 1 + Math.sin(time * 4.2) * 0.032 : 0.86);
          if (holder.children[0]) { holder.children[0].material.color.setHex(cur ? 0xffbf44 : 0x52b8e8); holder.children[0].material.opacity = cur ? 0.94 : 0.36; }
        }
      }
    }
  }
}
