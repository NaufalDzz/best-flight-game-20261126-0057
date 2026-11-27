// Procedural PBR canvas textures: SW-9 riveted livery, wing markings, asphalt skids, hangar signs, volumetric smoke & prop blur.
import * as THREE from 'three';

const rngFn = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const mkC = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const mkTex = (c, aniso = 0, rep) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (aniso) t.anisotropy = aniso;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
};

export function createSkyEnvironmentTexture(theme = 'golden') {
  const [c, x] = mkC(512, 256), g = x.createLinearGradient(0, 0, 0, 256);
  const st = theme === 'dusk-squall'
    ? [[0, '#132645'], [.32, '#345276'], [.47, '#c2795e'], [.51, '#f4b072'], [.56, '#46586e'], [1, '#122436']]
    : [[0, '#143a72'], [.28, '#2f78b8'], [.45, '#ecc28c'], [.50, '#ffd998'], [.56, '#6492a6'], [1, '#143c54']];
  st.forEach(([p, col]) => g.addColorStop(p, col)); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  const sg = x.createRadialGradient(148, 112, 4, 148, 112, 92);
  sg.addColorStop(0, 'rgba(255,250,230,.96)'); sg.addColorStop(.28, 'rgba(255,212,136,.52)'); sg.addColorStop(1, 'rgba(255,180,96,0)');
  x.fillStyle = sg; x.fillRect(0, 0, 512, 256);
  const t = mkTex(c); t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

export function createGlowSpriteTexture(inner, outer) {
  const [c, x] = mkC(64, 64), g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, inner); g.addColorStop(.38, outer); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return mkTex(c);
}

export function createAircraftLiveryTextures() {
  const r = rngFn(90210), [c, x] = mkC(1024, 512), [bc, bx] = mkC(1024, 512);
  bx.fillStyle = '#808080'; bx.fillRect(0, 0, 1024, 512); x.fillStyle = '#f8f2e6'; x.fillRect(0, 0, 1024, 512);
  x.fillStyle = '#18283b'; x.fillRect(654, 0, 228, 512);
  for (const cx of [622, 914]) { x.fillStyle = '#e03d1c'; x.fillRect(cx - 26, 0, 52, 512); x.fillStyle = '#ffc244'; x.fillRect(cx - 38, 0, 12, 512); x.fillRect(cx + 28, 0, 8, 512); }
  x.fillStyle = '#1e2b39'; x.fillRect(214, 336, 84, 176); x.fillStyle = '#e03d1c'; x.fillRect(0, 444, 1024, 68); x.fillStyle = '#ffc244'; x.fillRect(0, 430, 1024, 12);
  x.strokeStyle = 'rgba(20,30,42,.34)'; x.lineWidth = 2.4; bx.strokeStyle = '#404040'; bx.lineWidth = 2.4;
  for (let y = 42; y < 512; y += 58) {
    x.beginPath(); x.moveTo(0, y); x.lineTo(1024, y); x.stroke(); bx.beginPath(); bx.moveTo(0, y); bx.lineTo(1024, y); bx.stroke();
    for (let px = 10; px < 1024; px += 18) { x.fillStyle = 'rgba(18,28,38,.32)'; x.fillRect(px, y - 5, 2.2, 2.2); bx.fillStyle = '#b4b4b4'; bx.fillRect(px, y - 5, 2.2, 2.2); }
  }
  for (let i = 0; i < 240; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(18,28,40,.035)'; x.fillRect(r() * 1024, 0, 2, 512); }
  for (const [cx, rt] of [[492, -Math.PI / 2], [68, Math.PI / 2]]) {
    x.save(); x.translate(cx, 196); x.rotate(rt); x.fillStyle = '#18283a'; x.font = 'bold 46px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SW-09', 0, 0); x.restore();
  }
  const bumpMap = new THREE.CanvasTexture(bc); bumpMap.anisotropy = 8;
  return { map: mkTex(c, 8), bumpMap };
}

export function createWingSkinTexture() {
  const [c, x] = mkC(512, 512); x.fillStyle = '#f7f1e4'; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = 'rgba(20,30,44,.34)'; x.lineWidth = 2.4;
  for (let i = 32; i < 512; i += 44) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); }
  for (let j = 40; j < 512; j += 68) { x.beginPath(); x.moveTo(0, j); x.lineTo(512, j); x.stroke(); }
  x.fillStyle = '#e03d1c'; x.fillRect(348, 0, 92, 512); x.fillStyle = '#ffc244'; x.fillRect(326, 0, 18, 512);
  x.fillStyle = '#1b2838'; x.fillRect(22, 165, 102, 235); x.fillStyle = '#18283b'; x.font = 'bold 42px monospace'; x.fillText('SW-9', 166, 306);
  return mkTex(c, 8);
}

export function createCockpitMetalTexture() {
  const r = rngFn(4411), [c, x] = mkC(256, 256); x.fillStyle = '#212934'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) { const v = r() > 0.5 ? 255 : 0; x.fillStyle = `rgba(${v},${v},${v},${0.04 + r() * 0.06})`; x.fillRect(r() * 256, r() * 256, 2, 2); }
  return mkTex(c, 0, [4, 3]);
}

export function createRunwayAsphaltTexture() {
  const r = rngFn(2727), [c, x] = mkC(2048, 512); x.fillStyle = '#292f38'; x.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 18000; i++) { const b = r() > 0.5 ? 235 : 14; x.fillStyle = `rgba(${b},${b},${b},${0.05 + r() * 0.075})`; x.fillRect(r() * 2048, r() * 512, 2 + r() * 2, 2); }
  x.fillStyle = 'rgba(255,255,255,.04)'; for (let px = 0; px < 2048; px += 64) x.fillRect(px, 0, 2, 512);
  for (let s = 0; s < 38; s++) {
    const sy = 104 + r() * 304, sx = 980 + r() * 620, sw = 120 + r() * 240, g = x.createLinearGradient(sx, 0, sx + sw, 0);
    g.addColorStop(0, 'rgba(8,10,12,0)'); g.addColorStop(.5, `rgba(8,10,12,${0.26 + r() * 0.28})`); g.addColorStop(1, 'rgba(8,10,12,0)');
    x.fillStyle = g; x.fillRect(sx, sy, sw, 4 + r() * 7);
  }
  x.fillStyle = '#eef2f7'; x.fillRect(18, 24, 2012, 11); x.fillRect(18, 477, 2012, 11);
  for (let i = 0; i < 8; i++) { const y = 52 + i * 52; x.fillRect(1916, y, 92, 28); x.fillRect(40, y, 92, 28); }
  for (const ax of [1560, 360]) { x.fillRect(ax, 84, 130, 44); x.fillRect(ax, 384, 130, 44); }
  for (let px = 220; px < 1810; px += 108) x.fillRect(px, 247, 62, 18);
  x.save(); x.translate(1825, 256); x.rotate(-Math.PI / 2); x.fillStyle = '#f4f7fb'; x.font = 'bold 132px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('27', 0, 0); x.restore();
  return mkTex(c, 8);
}

export function createCorrugatedMetalTexture(base = '#cfc4b2', acc = '#b3a692') {
  const [c, x] = mkC(256, 256); x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 8) { x.fillStyle = 'rgba(255,255,255,.15)'; x.fillRect(i, 0, 3, 256); x.fillStyle = 'rgba(20,26,34,.18)'; x.fillRect(i + 4, 0, 3, 256); }
  x.fillStyle = acc; x.fillRect(0, 124, 256, 4); return mkTex(c, 0, [3, 1]);
}

export function createHangarSignTexture(lbl) {
  const [c, x] = mkC(512, 64); x.fillStyle = '#182433'; x.fillRect(0, 0, 512, 64);
  x.strokeStyle = '#f6ba42'; x.lineWidth = 4; x.strokeRect(4, 4, 504, 56);
  x.fillStyle = '#f6efe2'; x.font = 'bold 28px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(lbl, 256, 34);
  return mkTex(c);
}

export function createVolumetricPuffTexture(mode = 'cloud') {
  const [c, x] = mkC(256, 256);
  const sets = {
    cloud: [[128, 128, 92, 'rgba(255,243,224,.86)'], [82, 138, 66, 'rgba(255,232,202,.78)'], [176, 136, 68, 'rgba(255,236,210,.8)'], [128, 94, 68, 'rgba(255,250,240,.94)'], [126, 162, 74, 'rgba(182,160,170,.48)']],
    smoke: [[128, 134, 82, 'rgba(54,48,46,.78)'], [82, 122, 60, 'rgba(84,68,62,.72)'], [174, 120, 62, 'rgba(48,42,42,.74)'], [122, 84, 58, 'rgba(162,126,102,.64)'], [118, 166, 56, 'rgba(232,118,52,.58)']],
    tire: [[128, 128, 72, 'rgba(244,248,252,.78)'], [82, 136, 54, 'rgba(228,236,244,.65)'], [174, 122, 58, 'rgba(238,244,250,.7)'], [124, 96, 50, 'rgba(255,255,255,.72)']],
  };
  for (const [bx, by, r, col] of sets[mode] || sets.cloud) {
    const g = x.createRadialGradient(bx, by - r * 0.14, r * 0.1, bx, by, r);
    g.addColorStop(0, col); g.addColorStop(.58, col.replace(/[\d.]+\)$/, '0.28)')); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.beginPath(); x.arc(bx, by, r, 0, Math.PI * 2); x.fill();
  }
  return mkTex(c);
}

export function createPropBlurTexture() {
  const [c, x] = mkC(256, 256);
  for (let i = 0; i < 4; i++) {
    x.save(); x.translate(128, 128); x.rotate((i * Math.PI) / 2);
    const g = x.createRadialGradient(0, 0, 12, 0, 0, 122);
    g.addColorStop(0, 'rgba(30,38,48,0)'); g.addColorStop(.25, 'rgba(210,224,240,.24)'); g.addColorStop(.84, 'rgba(210,224,240,.16)'); g.addColorStop(.92, 'rgba(255,214,102,.44)'); g.addColorStop(1, 'rgba(255,214,102,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 122, -0.32, 0.32); x.closePath(); x.fill(); x.restore();
  }
  return mkTex(c);
}
