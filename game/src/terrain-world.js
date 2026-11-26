// Sculpted Caldera Straits Archipelago: terrain heightfield, Runway 27 w/ PAPI, Canyon Gorge, Suspension Bridge, Volcano, Lighthouse & Rings.

import * as THREE from 'three';
import { RUNWAY_27 } from './landing-crash-telemetry.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Distance from point (px, pz) to segment (ax, az)-(bx, bz)
function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const c1 = vx * wx + vz * wz;
  if (c1 <= 0) return Math.hypot(px - ax, pz - az);
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) return Math.hypot(px - bx, pz - bz);
  const b = c1 / c2;
  return Math.hypot(px - (ax + b * vx), pz - (az + b * vz));
}

// Analytic heightfield shared by terrain mesh, collision, ground effect & radar minimap
export function getTerrainHeight(x, z) {
  // 1. Caldera Field plateau around Runway 27 (x in [-520..520], z in [-150..150])
  const rwyDx = Math.max(0, Math.abs(x) - 510);
  const rwyDz = Math.max(0, Math.abs(z) - 135);
  const rwyDist = Math.hypot(rwyDx, rwyDz);
  const rwyFlat = 1 - smoothstep(0, 175, rwyDist);

  // 2. Main island mass + canyon archipelago islands
  const island1 = Math.exp(-((x + 120) ** 2 / (920 ** 2) + (z - 10) ** 2 / (540 ** 2)));
  const canyonMass = Math.exp(-((x + 1480) ** 2 / (1150 ** 2) + (z + 820) ** 2 / (780 ** 2)));
  const northRidge = Math.exp(-((x - 160) ** 2 / (1100 ** 2) + (z + 1580) ** 2 / (620 ** 2)));
  const lighthousePoint = Math.exp(-((x - 820) ** 2 / (220 ** 2) + (z + 480) ** 2 / (200 ** 2)));

  // Rolling organic ridges (deterministic trig octaves)
  const ridge1 = Math.sin(x * 0.0029 + 0.6) * Math.cos(z * 0.0031 - 0.3) * 0.5 + 0.5;
  const ridge2 = Math.sin(x * 0.0073 - z * 0.0061) * 0.5 + 0.5;
  const ridge3 = Math.cos(x * 0.015 + z * 0.014) * 0.5 + 0.5;
  const rocky = ridge1 * 0.58 + ridge2 * 0.30 + ridge3 * 0.12;

  let h = -22;
  h += island1 * (56 + rocky * 74);
  h += canyonMass * (175 + rocky * 145);
  h += northRidge * (135 + rocky * 115);
  h += lighthousePoint * (58 + rocky * 22);

  // 3. Dramatic Mount Solstice volcanic peak in NW vista (-2580, -1720)
  const volDist = Math.hypot(x + 2580, z + 1720);
  const volcano = Math.exp(-(volDist * volDist) / (780 * 780)) * 450;
  const craterDip = Math.exp(-(volDist * volDist) / (150 * 150)) * 75;
  h += Math.max(0, volcano - craterDip);

  // 4. Carve deep Redrock Canyon River Strait right along the Canyon Ring Run path!
  const dSeg1 = distToSegment(x, z, -460, -270, -1460, -830);
  const dSeg2 = distToSegment(x, z, -1460, -830, -2160, -600);
  const canyonDist = Math.min(dSeg1, dSeg2);
  const riverBed = 1 - smoothstep(72, 165, canyonDist);
  const gorgeWalls = 1 - smoothstep(145, 290, canyonDist);
  if (gorgeWalls > 0.005) {
    h = h * (1 - gorgeWalls * 0.72);
  }
  if (riverBed > 0.005) {
    // Deep turquoise water strait flowing cleanly under the crimson suspension bridge
    h = h * (1 - riverBed) - 18 * riverBed;
  }

  // 5. Keep East Runway 27 final approach channel completely clear over sunlit water
  if (x > 520 && Math.abs(z) < 380) {
    const clearMask = smoothstep(520, 680, x) * (1 - smoothstep(140, 380, Math.abs(z)));
    h = h * (1 - clearMask) + (-14) * clearMask;
  }

  // 6. Blend smoothly into the flat Caldera Field runway plateau at y = 18.0m
  if (rwyFlat > 0.001) {
    h = h * (1 - rwyFlat) + RUNWAY_27.elevationM * rwyFlat;
  }

  return Math.max(0, h);
}

function makeRunwayTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Weathered asphalt/concrete base
  ctx.fillStyle = '#333942';
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle concrete panel seams & rubber skid zone
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 0; x < 1024; x += 32) ctx.fillRect(x, 0, 2, 256);

  // Dark tire touchdown marks near east end (x=760..900)
  const g1 = ctx.createLinearGradient(700, 0, 930, 0);
  g1.addColorStop(0, 'rgba(12,14,18,0)');
  g1.addColorStop(0.5, 'rgba(12,14,18,0.45)');
  g1.addColorStop(1, 'rgba(12,14,18,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(700, 56, 230, 144);

  // Side edge lines
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(10, 14, 1004, 6);
  ctx.fillRect(10, 236, 1004, 6);

  // Threshold piano keys (both ends)
  for (let i = 0; i < 8; i++) {
    const y = 28 + i * 26;
    ctx.fillRect(962, y, 44, 14);
    ctx.fillRect(18, y, 44, 14);
  }

  // Aiming point blocks
  ctx.fillRect(790, 44, 58, 22);
  ctx.fillRect(790, 190, 58, 22);
  ctx.fillRect(176, 44, 58, 22);
  ctx.fillRect(176, 190, 58, 22);

  // Centerline dashes
  for (let x = 110; x < 915; x += 54) {
    ctx.fillRect(x, 124, 30, 8);
  }

  // Painted "27" on east threshold (readable when flying West)
  ctx.save();
  ctx.translate(918, 128);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#f5f7fa';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('27', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}

function makeSkyTexture(theme) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (theme === 'dusk-squall') {
    grad.addColorStop(0.0, '#10203a');
    grad.addColorStop(0.32, '#28456b');
    grad.addColorStop(0.50, '#785e70');
    grad.addColorStop(0.62, '#d88255');
    grad.addColorStop(0.72, '#f0b16e');
    grad.addColorStop(1.0, '#19324a');
  } else {
    grad.addColorStop(0.0, '#133566');
    grad.addColorStop(0.28, '#2d6ea3');
    grad.addColorStop(0.47, '#7cb2cc');
    grad.addColorStop(0.58, '#f0c488');
    grad.addColorStop(0.66, '#ff9c54');
    grad.addColorStop(0.75, '#ffd49b');
    grad.addColorStop(1.0, '#1c4f6e');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class TerrainWorldBuilder {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.papiMeshes = [];
    this.waypointGroup = new THREE.Group();
    this.group.add(this.waypointGroup);
    this.waypointObjects = [];
    this.radarDish = null;
    this.lighthouseBeam = null;
    this.skyMesh = null;
    this.sunLight = null;
    this.hemiLight = null;
    this.waterMesh = null;

    this._buildLightingAndSky();
    this._buildTerrainMesh();
    this._buildOcean();
    this._buildAirfieldRunway27();
    this._buildSuspensionBridge();
    this._buildLighthouseAndShip();
    this._buildClouds();
  }

  _buildLightingAndSky() {
    this.hemiLight = new THREE.HemisphereLight(0xffdfb8, 0x264860, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe0ad, 2.35);
    this.sunLight.position.set(-2200, 920, -1400);
    this.scene.add(this.sunLight);

    const fillLight = new THREE.DirectionalLight(0x7cb8e8, 0.55);
    fillLight.position.set(1600, 600, 1200);
    this.scene.add(fillLight);

    const skyGeo = new THREE.SphereGeometry(6200, 32, 20);
    const skyMat = new THREE.MeshBasicMaterial({
      map: makeSkyTexture('golden'),
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(this.skyMesh);

    // Glowing low golden sun disc + soft atmospheric halo positioned cleanly left of HUD center
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(195, 32),
      new THREE.MeshBasicMaterial({ color: 0xfff5d4, fog: false }),
    );
    sunDisc.position.set(-3750, 960, -1550);
    sunDisc.lookAt(0, 100, 0);
    this.group.add(sunDisc);

    const sunHalo = new THREE.Mesh(
      new THREE.CircleGeometry(420, 32),
      new THREE.MeshBasicMaterial({ color: 0xffc978, transparent: true, opacity: 0.24, fog: false, depthWrite: false }),
    );
    sunHalo.position.set(-3740, 960, -1545);
    sunHalo.lookAt(0, 100, 0);
    this.group.add(sunHalo);

    this.scene.fog = new THREE.FogExp2(0xd8a87e, 0.00017);
  }

  setSkyTheme(theme) {
    if (this.skyMesh) {
      this.skyMesh.material.map = makeSkyTexture(theme);
      this.skyMesh.material.needsUpdate = true;
    }
    if (theme === 'dusk-squall') {
      this.scene.fog = new THREE.FogExp2(0x7c6f7e, 0.00029);
      this.sunLight.intensity = 1.7;
      this.sunLight.color.setHex(0xffb478);
      this.hemiLight.intensity = 0.92;
    } else {
      this.scene.fog = new THREE.FogExp2(0xd8a87e, 0.00020);
      this.sunLight.intensity = 2.35;
      this.sunLight.color.setHex(0xffe0ad);
      this.hemiLight.intensity = 1.05;
    }
  }

  _buildTerrainMesh() {
    const size = 6600;
    const segs = 210;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) - 550;
      const z = pos.getZ(i) - 450;
      pos.setX(i, x);
      pos.setZ(i, z);

      const h = getTerrainHeight(x, z);
      const y = h <= 0.1 ? -14 : h;
      pos.setY(i, y);

      // Stylised cohesive palette: warm golden shore -> coastal sage/pine -> terracotta canyon strata -> basalt -> alpine snow
      if (h < 3.5) {
        col.setHex(0xdfc79b);
      } else if (h < 22) {
        col.setHex(0x4e7c51);
      } else if (h < 105) {
        const inCanyon = x < -420 && z < 80;
        col.setHex(inCanyon ? 0xc26e45 : 0x456e49);
      } else if (h < 205) {
        col.setHex(0xa85f3f);
      } else if (h < 285) {
        col.setHex(0x6d5d5a);
      } else {
        col.setHex(0xf2f6fc);
      }

      // Sedimentary cliff banding
      const strata = (Math.sin(h * 0.24) * 0.045) + (Math.cos(x * 0.011 + z * 0.009) * 0.025);
      col.offsetHSL(0, 0, strata);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04,
      flatShading: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    this.group.add(mesh);
  }

  _buildOcean() {
    const geo = new THREE.PlaneGeometry(11000, 11000, 1, 1);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x197a9c,
      emissive: 0x0b3a4f,
      emissiveIntensity: 0.52,
      roughness: 0.2,
      metalness: 0.35,
    });
    this.waterMesh = new THREE.Mesh(geo, mat);
    this.waterMesh.position.y = 0;
    this.group.add(this.waterMesh);
  }

  _buildAirfieldRunway27() {
    const y = RUNWAY_27.elevationM;
    const airfield = new THREE.Group();

    // Concrete runway strip
    const rwyGeo = new THREE.PlaneGeometry(RUNWAY_27.lengthM, RUNWAY_27.widthM);
    rwyGeo.rotateX(-Math.PI / 2);
    const rwyMat = new THREE.MeshStandardMaterial({
      map: makeRunwayTexture(),
      roughness: 0.85,
      metalness: 0.05,
    });
    const rwyMesh = new THREE.Mesh(rwyGeo, rwyMat);
    rwyMesh.position.set(0, y + 0.12, 0);
    airfield.add(rwyMesh);

    // Apron & taxiway north of runway
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x454d58, roughness: 0.9 });
    const apron = new THREE.Mesh(new THREE.BoxGeometry(280, 0.2, 86), apronMat);
    apron.position.set(-40, y + 0.08, -72);
    airfield.add(apron);

    // Runway edge lights (amber/white beacons)
    const edgeGeo = new THREE.SphereGeometry(0.85, 8, 8);
    const whiteGlow = new THREE.MeshBasicMaterial({ color: 0xfff1c9 });
    const greenGlow = new THREE.MeshBasicMaterial({ color: 0x4ef2b8 });
    const redGlow = new THREE.MeshBasicMaterial({ color: 0xff4b42 });

    for (let x = -440; x <= 440; x += 64) {
      const m1 = new THREE.Mesh(edgeGeo, x > 380 ? greenGlow : whiteGlow);
      m1.position.set(x, y + 0.9, -28);
      airfield.add(m1);
      const m2 = new THREE.Mesh(edgeGeo, x > 380 ? greenGlow : whiteGlow);
      m2.position.set(x, y + 0.9, 28);
      airfield.add(m2);
    }

    // Approach light bar extending East of Runway 27 threshold
    for (let i = 1; i <= 5; i++) {
      const ax = 460 + i * 48;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 16), whiteGlow);
      bar.position.set(ax, Math.max(2.5, y - i * 2.2), 0);
      airfield.add(bar);
    }

    // 4-Lamp Dynamic PAPI Glideslope Indicator on south side of touchdown zone
    this.papiMeshes = [];
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.7 });
    for (let i = 0; i < 4; i++) {
      const pz = RUNWAY_27.papiPos.z + i * 7.2;
      const box = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 3.8), housingMat);
      box.position.set(RUNWAY_27.papiPos.x, y + 1.2, pz);
      airfield.add(box);

      const lampMat = new THREE.MeshBasicMaterial({ color: i < 2 ? 0xfff8e6 : 0xff3b30 });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(2.35, 12, 12), lampMat);
      lamp.position.set(RUNWAY_27.papiPos.x + 2.0, y + 1.7, pz);
      airfield.add(lamp);
      this.papiMeshes.push(lamp);
    }

    // Twin Arched Steel Hangars
    const hangarMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.65, metalness: 0.25 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xc85734, roughness: 0.55, metalness: 0.35 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x243242, roughness: 0.8 });

    [-115, -35].forEach((hx) => {
      const body = new THREE.Mesh(new THREE.BoxGeometry(58, 16, 40), hangarMat);
      body.position.set(hx, y + 8, -108);
      airfield.add(body);

      const roof = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 58, 14, 1, false, 0, Math.PI), roofMat);
      roof.rotation.z = Math.PI / 2;
      roof.position.set(hx, y + 16, -108);
      airfield.add(roof);

      const door = new THREE.Mesh(new THREE.PlaneGeometry(38, 12), doorMat);
      door.position.set(hx, y + 6.2, -87.8);
      airfield.add(door);
    });

    // Control Tower with glowing observation deck & rotating radar
    const towerShaft = new THREE.Mesh(new THREE.BoxGeometry(12, 26, 12), hangarMat);
    towerShaft.position.set(42, y + 13, -98);
    airfield.add(towerShaft);

    const towerCab = new THREE.Mesh(
      new THREE.CylinderGeometry(10.5, 8.2, 7.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x45a3c8, emissive: 0x195e7a, emissiveIntensity: 0.7, roughness: 0.2 }),
    );
    towerCab.position.set(42, y + 29, -98);
    airfield.add(towerCab);

    const towerRoof = new THREE.Mesh(new THREE.CylinderGeometry(11.2, 11.2, 1.5, 8), roofMat);
    towerRoof.position.set(42, y + 33.4, -98);
    airfield.add(towerRoof);

    this.radarDish = new THREE.Mesh(new THREE.BoxGeometry(9, 1.6, 1.1), whiteGlow);
    this.radarDish.position.set(42, y + 36.2, -98);
    airfield.add(this.radarDish);

    // Fuel depot tanks
    const tankMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.45, metalness: 0.3 });
    for (let i = 0; i < 3; i++) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 11, 14), tankMat);
      tank.position.set(88 + i * 15, y + 5.5, -104);
      airfield.add(tank);
    }

    // Coastal pine clusters near airfield perimeter
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3e2a, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2c5c39, roughness: 0.85, flatShading: true });
    const treeCoords = [
      [-240, -95], [-275, -110], [-310, -88], [-350, -105], [160, -90], [210, -105],
      [255, -85], [-180, 95], [-230, 108], [130, 92], [190, 104], [240, 88],
    ];
    for (const [tx, tz] of treeCoords) {
      const th = getTerrainHeight(tx, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 6, 6), trunkMat);
      trunk.position.set(tx, th + 3, tz);
      airfield.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(6.5, 17, 7), leafMat);
      crown.position.set(tx, th + 13, tz);
      airfield.add(crown);
    }

    // End red runway lights
    const rEnd1 = new THREE.Mesh(edgeGeo, redGlow);
    rEnd1.position.set(-455, y + 1, -24);
    airfield.add(rEnd1);
    const rEnd2 = new THREE.Mesh(edgeGeo, redGlow);
    rEnd2.position.set(-455, y + 1, 24);
    airfield.add(rEnd2);

    this.group.add(airfield);
  }

  _buildSuspensionBridge() {
    // Iconic crimson suspension bridge spanning Redrock Canyon Gorge at (-1460, -830)
    const bridge = new THREE.Group();
    bridge.position.set(-1460, 0, -830);
    // Align bridge perpendicular to canyon channel (channel runs ~W-NW, bridge spans SW-NE)
    bridge.rotation.y = 0.52;

    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xc9422c, roughness: 0.45, metalness: 0.4 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x3b414a, roughness: 0.85 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0xe6a15c, roughness: 0.4, metalness: 0.5 });

    // Road deck at y = 84m (leaves generous 84m vertical arch underneath for Gate 4!)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(20, 4, 420), deckMat);
    deck.position.y = 84;
    bridge.add(deck);

    // Twin main suspension towers
    [-110, 110].forEach((tz) => {
      [-10, 10].forEach((tx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(5.5, 185, 6.5), crimsonMat);
        leg.position.set(tx, 92.5, tz);
        bridge.add(leg);
      });
      [54, 118, 176].forEach((cy) => {
        const cross = new THREE.Mesh(new THREE.BoxGeometry(24, 5, 5.5), crimsonMat);
        cross.position.set(0, cy, tz);
        bridge.add(cross);
      });
      // Red aviation warning beacons on top of bridge towers
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(2.2, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff4036 }),
      );
      beacon.position.set(0, 188, tz);
      bridge.add(beacon);
    });

    // Parabolic main suspension cables + vertical suspenders
    [-10, 10].forEach((cx) => {
      const pts = [];
      for (let z = -205; z <= 205; z += 18) {
        let cy;
        if (Math.abs(z) <= 110) {
          const t = z / 110;
          cy = 96 + 86 * t * t;
        } else {
          const t = (Math.abs(z) - 110) / 95;
          cy = 182 - 96 * t;
        }
        pts.push(new THREE.Vector3(cx, cy, z));
        if (Math.abs(z) < 190 && Math.abs(Math.abs(z) - 110) > 10) {
          const h = Math.max(4, cy - 86);
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, h, 5), cableMat);
          rod.position.set(cx, 86 + h * 0.5, z);
          bridge.add(rod);
        }
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 1.35, 6, false), cableMat);
      bridge.add(tube);
    });

    this.group.add(bridge);
  }

  _buildLighthouseAndShip() {
    // Beacon Point Lighthouse at (820, -480)
    const lh = new THREE.Group();
    const baseY = getTerrainHeight(820, -480);
    lh.position.set(820, baseY, -480);

    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.6 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xcc3a2b, roughness: 0.55 });
    for (let i = 0; i < 4; i++) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(5.5 - i * 0.6, 6.1 - i * 0.6, 8, 12),
        i % 2 === 0 ? whiteMat : redMat,
      );
      band.position.y = 4 + i * 8;
      lh.add(band);
    }
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 3.8, 5, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe48f }),
    );
    lantern.position.y = 34.5;
    lh.add(lantern);

    const beamGeo = new THREE.ConeGeometry(16, 160, 12, 1, true);
    beamGeo.rotateZ(-Math.PI / 2);
    beamGeo.translate(80, 0, 0);
    this.lighthouseBeam = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({ color: 0xffe596, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.lighthouseBeam.position.y = 34.5;
    lh.add(this.lighthouseBeam);
    this.group.add(lh);

    // Anchored coastal freighter near Runway 27 approach channel (880, 220)
    const ship = new THREE.Group();
    ship.position.set(860, 1.5, 220);
    ship.rotation.y = 0.4;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(22, 10, 92), new THREE.MeshStandardMaterial({ color: 0x26384d, roughness: 0.7 }));
    ship.add(hull);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(19, 2, 86), new THREE.MeshStandardMaterial({ color: 0xa64830, roughness: 0.8 }));
    deck.position.y = 6;
    ship.add(deck);
    const bridgeBox = new THREE.Mesh(new THREE.BoxGeometry(16, 14, 18), whiteMat);
    bridgeBox.position.set(0, 13, -24);
    ship.add(bridgeBox);
    this.group.add(ship);
  }

  _buildClouds() {
    // Bright sunlit warm-cream golden-hour cumulus clouds (never dark backlit silhouettes)
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xfff8ee,
      emissive: 0xe6be93,
      emissiveIntensity: 0.56,
      roughness: 0.92,
      flatShading: false,
    });
    const clusters = [
      [-1550, 390, -1550, 1.35], [-2350, 440, -1100, 1.55], [600, 360, -1100, 1.2],
      [1400, 340, 320, 1.35], [-550, 410, 950, 1.3], [-1950, 500, 420, 1.65],
      [250, 400, -2100, 1.45], [1550, 390, -680, 1.2], [-2750, 540, -2050, 1.75],
    ];
    const puffGeo = new THREE.SphereGeometry(46, 14, 10);
    for (const [cx, cy, cz, sc] of clusters) {
      const g = new THREE.Group();
      g.position.set(cx, cy, cz);
      for (let i = 0; i < 4; i++) {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set((i - 1.5) * 44 * sc, Math.sin(i * 1.9) * 12 * sc, Math.cos(i * 2.3) * 24 * sc);
        puff.scale.set(1.35 * sc, 0.52 * sc, 1.0 * sc);
        g.add(puff);
      }
      this.group.add(g);
    }
  }

  setMissionWaypoints(mission) {
    while (this.waypointGroup.children.length > 0) {
      this.waypointGroup.remove(this.waypointGroup.children[0]);
    }
    this.waypointObjects = [];

    for (let i = 0; i < mission.waypoints.length; i++) {
      const wp = mission.waypoints[i];
      const next = mission.waypoints[i + 1];
      const holder = new THREE.Group();
      holder.position.set(wp.x, wp.y, wp.z);

      if (wp.kind === 'drop') {
        // Rising orange relief smoke column + ground target cross
        const gy = getTerrainHeight(wp.x, wp.z);
        holder.position.y = gy;
        const flareRing = new THREE.Mesh(
          new THREE.RingGeometry(18, 25, 28),
          new THREE.MeshBasicMaterial({ color: 0xff7b29, side: THREE.DoubleSide }),
        );
        flareRing.rotation.x = -Math.PI / 2;
        flareRing.position.y = 1.5;
        holder.add(flareRing);

        const plume = new THREE.Mesh(
          new THREE.CylinderGeometry(16, 4, 130, 10, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xff8c42, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }),
        );
        plume.position.y = 66;
        holder.add(plume);
      } else {
        // Luminous aviation target ring (outer amber-gold ring + inner cyan halo + 4 chevron ticks)
        const outerMat = new THREE.MeshBasicMaterial({ color: 0xffb838, transparent: true, opacity: 0.94 });
        const innerMat = new THREE.MeshBasicMaterial({ color: 0x52f2c8, transparent: true, opacity: 0.8 });
        const outer = new THREE.Mesh(new THREE.TorusGeometry(wp.radius, 1.85, 12, 36), outerMat);
        const inner = new THREE.Mesh(new THREE.TorusGeometry(wp.radius * 0.87, 0.65, 8, 36), innerMat);
        holder.add(outer, inner);

        // 4 directional bracket pylons around ring rim so ring reads vividly even from afar
        const tickGeo = new THREE.BoxGeometry(2.6, 8.5, 2.6);
        for (let t = 0; t < 4; t++) {
          const ang = (t * Math.PI) / 2;
          const tick = new THREE.Mesh(tickGeo, outerMat);
          tick.position.set(Math.cos(ang) * (wp.radius + 3.8), Math.sin(ang) * (wp.radius + 3.8), 0);
          tick.rotation.z = ang + Math.PI / 2;
          holder.add(tick);
        }

        // Orient ring facing along the canyon flight path
        if (next) {
          holder.lookAt(next.x, next.y, next.z);
        } else {
          holder.lookAt(RUNWAY_27.thresholdX, RUNWAY_27.elevationM + 20, 0);
        }
      }

      this.waypointGroup.add(holder);
      this.waypointObjects.push({ holder, wp });
    }
  }

  update(dt, time, activeIdx, papiLamps) {
    if (this.radarDish) this.radarDish.rotation.y += dt * 1.8;
    if (this.lighthouseBeam) this.lighthouseBeam.rotation.y += dt * 0.7;

    // Update live 4-lamp PAPI colors
    for (let i = 0; i < this.papiMeshes.length; i++) {
      const color = papiLamps[i] === 'white' ? 0xfff8e6 : 0xff3b30;
      this.papiMeshes[i].material.color.setHex(color);
    }

    // Highlight active target ring vs upcoming rings
    for (let i = 0; i < this.waypointObjects.length; i++) {
      const { holder, wp } = this.waypointObjects[i];
      if (i < activeIdx) {
        holder.visible = false;
      } else {
        holder.visible = true;
        const isCurrent = i === activeIdx;
        const pulse = isCurrent ? 1 + Math.sin(time * 4.2) * 0.045 : 0.88;
        holder.scale.setScalar(pulse);
        if (wp.kind !== 'drop' && holder.children[0]) {
          holder.children[0].material.color.setHex(isCurrent ? 0xffb838 : 0x52b8e8);
          holder.children[0].material.opacity = isCurrent ? 0.96 : 0.45;
        }
      }
    }
  }
}
