// Sculpted SW-9 Shearwater 3D aircraft (moving control surfaces, gear, prop, nav lights) + lit 3D cockpit interior.

import * as THREE from 'three';

function makeFuselageTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Cream-ivory fuselage upper + slate-navy lower belly + crimson-amber racing cheatline
  ctx.fillStyle = '#efe7d6';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#1f2e40';
  ctx.fillRect(0, 152, 512, 104);

  ctx.fillStyle = '#d95328';
  ctx.fillRect(0, 128, 512, 20);

  ctx.fillStyle = '#f5b841';
  ctx.fillRect(0, 118, 512, 8);

  // Riveted panel seams
  ctx.strokeStyle = 'rgba(20,30,45,0.22)';
  ctx.lineWidth = 2;
  for (let x = 32; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Tail registration stencil "SW-09"
  ctx.fillStyle = '#1d2b3c';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('SW-09', 310, 96);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class AircraftBuilder {
  constructor(scene) {
    this.root = new THREE.Group();
    scene.add(this.root);

    this.exteriorGroup = new THREE.Group();
    this.cockpitGroup = new THREE.Group();
    this.root.add(this.exteriorGroup);
    this.root.add(this.cockpitGroup);

    // Animated exterior sub-parts
    this.propGroup = null;
    this.leftAileron = null;
    this.rightAileron = null;
    this.leftFlap = null;
    this.rightFlap = null;
    this.elevator = null;
    this.rudder = null;
    this.gearGroup = null;
    this.exhaustFlames = [];
    this.smokeParticles = [];
    this.vortexLeft = null;
    this.vortexRight = null;

    // Live 3D cockpit instrument texture + movable yoke & throttle lever
    this.panelCanvas = document.createElement('canvas');
    this.panelCanvas.width = 1024;
    this.panelCanvas.height = 384;
    this.panelCtx = this.panelCanvas.getContext('2d');
    this.panelTexture = new THREE.CanvasTexture(this.panelCanvas);
    this.panelTexture.colorSpace = THREE.SRGBColorSpace;
    this.yokeGroup = null;
    this.throttleLever = null;

    this._buildExteriorAirframe();
    this._buildCockpitInterior();
    this._buildSmokePool(scene);
  }

  _buildExteriorAirframe() {
    const bodyTex = makeFuselageTexture();
    const hullMat = new THREE.MeshStandardMaterial({ map: bodyTex, roughness: 0.36, metalness: 0.28 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xeee6d5, roughness: 0.38, metalness: 0.24 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd95328, roughness: 0.4, metalness: 0.25 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x24303e, roughness: 0.45, metalness: 0.6 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x274c6b,
      emissive: 0x102a3d,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.55,
      transparent: true,
      opacity: 0.82,
    });

    // Streamlined fuselage segments (CylinderGeometry +rotateX(PI/2) maps +Y/radiusTop -> +Z/rear, -Y/radiusBottom -> -Z/front)
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.52, 2.5, 18), hullMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.05, -4.1);
    this.exteriorGroup.add(nose);

    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.92, 4.2, 18), hullMat);
    mid.rotation.x = Math.PI / 2;
    mid.position.set(0, 0.06, -0.8);
    this.exteriorGroup.add(mid);

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.88, 4.9, 18), hullMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(0, 0.14, 3.7);
    this.exteriorGroup.add(tail);

    const tailCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), stripeMat);
    tailCap.position.set(0, 0.14, 6.15);
    this.exteriorGroup.add(tailCap);

    // Chin air scoop intake
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 1.5), darkMetal);
    scoop.position.set(0, -0.66, -3.7);
    this.exteriorGroup.add(scoop);

    // Sculpted bubble canopy + rollbar frame + pilot silhouette + lit interior dash glow
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.84, 16, 12), glassMat);
    canopy.scale.set(0.96, 0.86, 2.35);
    canopy.position.set(0, 0.78, -0.9);
    this.exteriorGroup.add(canopy);

    const canopyBow = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.055, 8, 18, Math.PI), darkMetal);
    canopyBow.position.set(0, 0.72, -1.35);
    this.exteriorGroup.add(canopyBow);

    // Pilot helmet + illuminated dash glow visible from chase view
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4a836, roughness: 0.3 }),
    );
    helmet.position.set(0, 0.92, -0.65);
    this.exteriorGroup.add(helmet);

    const dashGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.24, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x4ef2b8 }),
    );
    dashGlow.position.set(0, 0.68, -1.78);
    this.exteriorGroup.add(dashGlow);

    // Sculpted dorsal spine fairing blending canopy into the tail
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 3.6), hullMat);
    spine.position.set(0, 0.68, 1.55);
    spine.rotation.x = -0.11;
    this.exteriorGroup.add(spine);

    // Tapered swept cantilever wings (ExtrudeGeometry airfoil planform, left & right)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0.55, -2.15);
    wingShape.lineTo(5.85, -1.22);
    wingShape.lineTo(5.85, -0.35);
    wingShape.lineTo(0.55, 0.02);
    wingShape.closePath();
    const wingExtrude = new THREE.ExtrudeGeometry(wingShape, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
    wingExtrude.rotateX(Math.PI / 2);

    const rightWing = new THREE.Mesh(wingExtrude, wingMat);
    rightWing.position.set(0, 0.22, 0);
    const leftWing = rightWing.clone();
    leftWing.scale.x = -1;
    this.exteriorGroup.add(rightWing, leftWing);

    // Wing leading-edge charcoal de-ice boots + wingtip racing stripes + swept winglets
    [-1, 1].forEach((side) => {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.14, 0.24), darkMetal);
      boot.position.set(side * 3.15, 0.14, -1.68);
      boot.rotation.y = side * -0.175;
      this.exteriorGroup.add(boot);

      const band = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.23, 0.96), stripeMat);
      band.position.set(side * 5.05, 0.14, -0.82);
      this.exteriorGroup.add(band);

      const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.95), stripeMat);
      winglet.position.set(side * 5.9, 0.58, -0.78);
      winglet.rotation.z = side < 0 ? 0.26 : -0.26;
      winglet.rotation.x = -0.2;
      this.exteriorGroup.add(winglet);
    });

    // Underwing fuel drop tanks with sleek nose cones
    [-2.45, 2.45].forEach((tx) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 2.15, 10), darkMetal);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(tx, -0.26, -1.05);
      const podTip = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.55, 10), stripeMat);
      podTip.rotation.x = -Math.PI / 2;
      podTip.position.set(tx, -0.26, -2.38);
      this.exteriorGroup.add(pod, podTip);
    });

    // Articulated Ailerons & Slotted Flaps
    this.leftAileron = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.38), stripeMat);
    this.leftAileron.position.set(-4.15, 0.12, -0.28);
    this.rightAileron = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.38), stripeMat);
    this.rightAileron.position.set(4.15, 0.12, -0.28);

    this.leftFlap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.11, 0.44), darkMetal);
    this.leftFlap.position.set(-1.95, 0.1, -0.05);
    this.rightFlap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.11, 0.44), darkMetal);
    this.rightFlap.position.set(1.95, 0.1, -0.05);
    this.exteriorGroup.add(this.leftAileron, this.rightAileron, this.leftFlap, this.rightFlap);

    // Swept Shark-Fin Vertical Stabilizer (ExtrudeGeometry) + Rudder
    const finShape = new THREE.Shape();
    finShape.moveTo(3.6, 0.3);
    finShape.lineTo(5.65, 2.65);
    finShape.lineTo(6.15, 2.65);
    finShape.lineTo(5.95, 0.3);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
    finGeo.rotateY(-Math.PI / 2);
    const vStab = new THREE.Mesh(finGeo, stripeMat);
    vStab.position.set(0.08, 0, 0);
    this.exteriorGroup.add(vStab);

    this.rudder = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.05, 0.56), wingMat);
    this.rudder.position.set(0, 1.48, 6.22);
    this.exteriorGroup.add(this.rudder);

    // Swept Tapered Horizontal Stabilizer + Elevator
    const hShape = new THREE.Shape();
    hShape.moveTo(0.25, 4.65);
    hShape.lineTo(2.35, 5.28);
    hShape.lineTo(2.35, 5.78);
    hShape.lineTo(0.25, 5.85);
    hShape.closePath();
    const hGeo = new THREE.ExtrudeGeometry(hShape, { depth: 0.12, bevelEnabled: false });
    hGeo.rotateX(Math.PI / 2);
    const rStab = new THREE.Mesh(hGeo, wingMat);
    rStab.position.y = 0.56;
    const lStab = rStab.clone();
    lStab.scale.x = -1;
    this.exteriorGroup.add(rStab, lStab);

    this.elevator = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 0.42), stripeMat);
    this.elevator.position.set(0, 0.5, 5.98);
    this.exteriorGroup.add(this.elevator);

    // Spinning Nose Propeller + Translucent Motion Blur Disc
    this.propGroup = new THREE.Group();
    this.propGroup.position.set(0, 0.05, -5.45);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.95, 14), stripeMat);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.z = -0.35;
    this.propGroup.add(spinner);

    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 0.04), darkMetal);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.24, 0.045), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      tip.position.y = 0.72;
      blade.add(tip);
      const holder = new THREE.Group();
      holder.rotation.z = (i * Math.PI * 2) / 3;
      blade.position.y = 0.85;
      holder.add(blade);
      this.propGroup.add(holder);
    }

    const blurDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.72, 24),
      new THREE.MeshBasicMaterial({ color: 0xdce8f4, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.propGroup.add(blurDisc);
    this.exteriorGroup.add(this.propGroup);

    // Twin Turboprop Side Exhaust Plumes (glow brighter at high throttle / WEP)
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.75 });
    [-0.78, 0.78].forEach((ex) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.35, 8), flameMat.clone());
      cone.rotation.x = Math.PI / 2;
      cone.position.set(ex, -0.08, -2.9);
      this.exteriorGroup.add(cone);
      this.exhaustFlames.push(cone);
    });

    // Wingtip Navigation Beacons (Port Red, Starboard Green, Tail White)
    const portLight = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    portLight.position.set(-5.95, 0.85, -1.0);
    const stbdLight = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38f29c }));
    stbdLight.position.set(5.95, 0.85, -1.0);
    const tailLight = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    tailLight.position.set(0, 2.52, 5.55);
    this.exteriorGroup.add(portLight, stbdLight, tailLight);

    // Wingtip Aerodynamic Vortex Ribbons (fade in during high-G turns / high speed!)
    const vortexGeo = new THREE.CylinderGeometry(0.03, 0.16, 14, 6, 1, true);
    vortexGeo.rotateX(Math.PI / 2);
    vortexGeo.translate(0, 0, 7);
    const vortexMat = new THREE.MeshBasicMaterial({ color: 0xfff6eb, transparent: true, opacity: 0.28, depthWrite: false });
    this.vortexLeft = new THREE.Mesh(vortexGeo, vortexMat);
    this.vortexLeft.position.set(-5.9, 0.92, -0.7);
    this.vortexRight = new THREE.Mesh(vortexGeo, vortexMat.clone());
    this.vortexRight.position.set(5.9, 0.92, -0.7);
    this.exteriorGroup.add(this.vortexLeft, this.vortexRight);

    // Retractable Tricycle Landing Gear
    this.gearGroup = new THREE.Group();
    const strutMat = new THREE.MeshStandardMaterial({ color: 0x9aa6b4, roughness: 0.35, metalness: 0.7 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.9 });
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
    wheelGeo.rotateZ(Math.PI / 2);

    const gearSpecs = [
      [0, -1.2, -3.1],
      [-1.75, -1.2, -0.7],
      [1.75, -1.2, -0.7],
    ];
    for (const [gx, gy, gz] of gearSpecs) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 1.15, 8), strutMat);
      strut.position.set(gx, gy + 0.52, gz);
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(gx, gy, gz);
      this.gearGroup.add(strut, wheel);
    }
    this.exteriorGroup.add(this.gearGroup);
  }

  _buildCockpitInterior() {
    // 3D Pilot Cockpit framed so ALL 4 lit gauges + 6 annunciators + yoke + throttle lever are 100% visible below the windshield!
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.7, metalness: 0.4 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0x10161e, roughness: 0.9 });
    const cowlingMat = new THREE.MeshStandardMaterial({ color: 0xd95328, roughness: 0.38, metalness: 0.25 });

    // Low forward nose cowling visible through bottom of windshield without blocking Runway 27 or PAPI!
    const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.72, 2.3, 16), cowlingMat);
    cowl.rotation.x = Math.PI / 2;
    cowl.position.set(0, 0.24, -3.15);
    this.cockpitGroup.add(cowl);

    // Sculpted glare shield hood
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.08, 0.42), padMat);
    hood.position.set(0, 0.77, -1.48);
    this.cockpitGroup.add(hood);

    // Raised Angled Lit Instrument Panel Face (live CanvasTexture updated every frame!)
    const panelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.62, 0.58),
      new THREE.MeshBasicMaterial({ map: this.panelTexture }),
    );
    panelMesh.position.set(0, 0.46, -1.42);
    panelMesh.rotation.x = -0.14;
    this.cockpitGroup.add(panelMesh);

    // Instrument bezel surround + enclosed cabin side consoles & lower footwell coaming
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.72, 0.1), trimMat);
    bezel.position.set(0, 0.44, -1.48);
    bezel.rotation.x = -0.14;
    this.cockpitGroup.add(bezel);

    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 0.2), padMat);
    lowerWall.position.set(0, 0.18, -1.72);
    const leftSideWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 2.0), trimMat);
    leftSideWall.position.set(-1.02, 0.34, -0.82);
    const rightSideWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 2.0), trimMat);
    rightSideWall.position.set(1.02, 0.34, -0.82);
    this.cockpitGroup.add(lowerWall, leftSideWall, rightSideWall);

    // Canopy windshield struts framing outer edges cleanly
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.92, 0.065), trimMat);
    leftPost.position.set(-0.84, 1.18, -1.36);
    leftPost.rotation.z = -0.14;
    leftPost.rotation.x = 0.22;

    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.92, 0.065), trimMat);
    rightPost.position.set(0.84, 1.18, -1.36);
    rightPost.rotation.z = 0.14;
    rightPost.rotation.x = 0.22;

    const topArch = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.05, 0.07), trimMat);
    topArch.position.set(0, 1.62, -1.24);

    // Wet magnetic standby compass mounted neatly on top glare shield
    const compassBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.12), trimMat);
    compassBox.position.set(0, 0.85, -1.46);
    const compassFace = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.06), new THREE.MeshBasicMaterial({ color: 0x4ef2b8 }));
    compassFace.position.set(0, 0.85, -1.395);

    this.cockpitGroup.add(leftPost, rightPost, topArch, compassBox, compassFace);

    // Animated Control Yoke (bottom center, just below annunciators)
    this.yokeGroup = new THREE.Group();
    this.yokeGroup.position.set(0, 0.08, -1.16);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 10), trimMat);
    hub.rotation.x = Math.PI / 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.036, 0.036), trimMat);
    const lGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.18, 8), padMat);
    lGrip.position.set(-0.21, 0.07, 0);
    const rGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.18, 8), padMat);
    rGrip.position.set(0.21, 0.07, 0);
    this.yokeGroup.add(hub, bar, lGrip, rGrip);
    this.cockpitGroup.add(this.yokeGroup);

    // Animated Throttle Quadrant Lever (left cockpit console, clear of GEAR DOWN annunciator)
    this.throttleLever = new THREE.Group();
    this.throttleLever.position.set(-0.84, 0.16, -1.16);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6), trimMat);
    stem.position.y = 0.11;
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.09, 10), new THREE.MeshStandardMaterial({ color: 0xe68822, roughness: 0.4 }));
    knob.rotation.z = Math.PI / 2;
    knob.position.y = 0.22;
    this.throttleLever.add(stem, knob);
    this.cockpitGroup.add(this.throttleLever);

    this.cockpitGroup.visible = false;
  }

  _buildSmokePool(scene) {
    const geo = new THREE.DodecahedronGeometry(1.1, 0);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xe6edf4, transparent: true, opacity: 0 });
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      scene.add(m);
      this.smokeParticles.push({ mesh: m, life: 0, maxLife: 1, vel: new THREE.Vector3() });
    }
  }

  emitSmoke(pos, count = 4, colorHex = 0xe8eff5) {
    let emitted = 0;
    for (const p of this.smokeParticles) {
      if (p.life <= 0 && emitted < count) {
        p.life = 0.9 + Math.random() * 0.5;
        p.maxLife = p.life;
        p.mesh.visible = true;
        p.mesh.material.color.setHex(colorHex);
        p.mesh.position.set(
          pos.x + (Math.random() - 0.5) * 2.8,
          pos.y - 1.1,
          pos.z + (Math.random() - 0.5) * 2.8,
        );
        p.mesh.scale.setScalar(1.2);
        p.vel.set((Math.random() - 0.5) * 4, 2.2 + Math.random() * 2.5, (Math.random() - 0.5) * 4);
        emitted++;
      }
    }
  }

  setCockpitVisible(isCockpit) {
    this.exteriorGroup.visible = !isCockpit;
    this.cockpitGroup.visible = isCockpit;
  }

  update(dt, aero, input, systems, telemetry, isCockpit) {
    this.root.position.copy(aero.position);
    this.root.quaternion.copy(aero.quaternion);
    this.setCockpitVisible(isCockpit);

    // Spin propeller proportional to RPM
    if (this.propGroup) {
      this.propGroup.rotation.z += dt * (aero.propRpm * 0.025);
    }

    // Animate aerodynamic control surfaces
    if (this.leftAileron && this.rightAileron) {
      this.leftAileron.rotation.x = input.roll * 0.42;
      this.rightAileron.rotation.x = -input.roll * 0.42;
    }
    if (this.leftFlap && this.rightFlap) {
      const flapRad = (aero.flapsDeg / 25) * 0.52;
      this.leftFlap.rotation.x = flapRad;
      this.rightFlap.rotation.x = flapRad;
    }
    if (this.elevator) this.elevator.rotation.x = -input.pitch * 0.4;
    if (this.rudder) this.rudder.rotation.y = input.yaw * 0.42;

    // Retractable landing gear
    if (this.gearGroup) {
      this.gearGroup.visible = aero.gearDown;
    }

    // Exhaust plume scale & glow
    const plumeScale = 0.35 + aero.throttle * 1.1;
    for (const cone of this.exhaustFlames) {
      cone.scale.set(1, plumeScale, 1);
      cone.material.opacity = aero.throttle > 0.08 ? 0.32 + aero.throttle * 0.5 : 0;
    }

    // Wingtip vortices glow visibly in high-G turns or fast canyon runs
    const vortexAlpha = Math.max(0, Math.min(0.42, (aero.gLoad - 1.35) * 0.24 + (aero.airspeedKts - 140) * 0.004));
    if (this.vortexLeft && this.vortexRight) {
      this.vortexLeft.material.opacity = vortexAlpha;
      this.vortexRight.material.opacity = vortexAlpha;
    }

    // Animate cockpit yoke & throttle lever
    if (this.yokeGroup) {
      this.yokeGroup.rotation.z = -input.roll * 0.55;
      this.yokeGroup.position.z = -1.25 + input.pitch * 0.06;
    }
    if (this.throttleLever) {
      this.throttleLever.rotation.x = -0.35 + aero.throttle * 0.72;
    }

    // Update smoke particles
    for (const p of this.smokeParticles) {
      if (p.life > 0) {
        p.life -= dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        const progress = 1 - Math.max(0, p.life / p.maxLife);
        p.mesh.scale.setScalar(1.2 + progress * 3.8);
        p.mesh.material.opacity = (1 - progress) * 0.62;
        if (p.life <= 0) p.mesh.visible = false;
      }
    }

    if (isCockpit) {
      this._renderCockpitPanel(aero, systems, telemetry);
    }
  }

  _renderCockpitPanel(aero, systems, telemetry) {
    const ctx = this.panelCtx;
    const w = this.panelCanvas.width;
    const h = this.panelCanvas.height;

    ctx.fillStyle = '#0e151f';
    ctx.fillRect(0, 0, w, h);

    // Subtle brushed panel border & screws
    ctx.strokeStyle = '#2c3d52';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // 1. Airspeed Dial (left)
    this._drawDial(ctx, 130, 175, 92, 'AIRSPEED', `${Math.round(aero.airspeedKts)}`, 'KT', aero.airspeedKts / 240, '#4ef2b8');

    // 2. Artificial Horizon Attitude Indicator (center-left)
    this._drawAttitudeBall(ctx, 370, 175, 108, aero.pitchDeg, aero.rollDeg, telemetry);

    // 3. Altimeter Dial (center-right)
    this._drawDial(ctx, 610, 175, 92, 'ALTITUDE', `${Math.round(aero.altitudeFt)}`, 'FT', (aero.altitudeFt % 2000) / 2000, '#ffd166');

    // 4. Heading Gyro Compass (right)
    this._drawHeadingGauge(ctx, 845, 155, 86, aero.headingDeg);

    // 5. Bottom Illuminated Annunciator & Engine/Fuel Strip
    const chips = [
      { label: aero.gearDown ? 'GEAR DOWN' : 'GEAR UP', on: aero.gearDown, col: '#4ef2b8' },
      { label: `FLAPS ${aero.flapsDeg}°`, on: aero.flapsDeg > 0, col: '#5be3ff' },
      { label: telemetry.ilsActive ? 'ILS LOCK' : 'ILS STBY', on: telemetry.ilsActive, col: '#4ef2b8' },
      { label: systems.fuelPct <= systems.bingoPct ? 'BINGO FUEL' : `FUEL ${Math.round(systems.fuelPct)}%`, on: systems.fuelPct <= systems.bingoPct, col: '#ff5a4e' },
      { label: aero.stallWarning ? 'STALL WARN' : `EGT ${Math.round(systems.egtC)}°C`, on: aero.stallWarning || systems.overheatWarn, col: '#ff5a4e' },
      { label: `VSI ${aero.vsiFpm >= 0 ? '+' : ''}${Math.round(aero.vsiFpm)}`, on: true, col: '#ffd166' },
    ];

    const cw = 152;
    for (let i = 0; i < chips.length; i++) {
      const ch = chips[i];
      const cx = 24 + i * (cw + 12);
      ctx.fillStyle = ch.on ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)';
      ctx.strokeStyle = ch.on ? ch.col : '#33465c';
      ctx.lineWidth = 3;
      ctx.fillRect(cx, 308, cw, 50);
      ctx.strokeRect(cx, 308, cw, 50);
      ctx.fillStyle = ch.on ? ch.col : '#6e849c';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch.label, cx + cw / 2, 334);
    }

    this.panelTexture.needsUpdate = true;
  }

  _drawDial(ctx, cx, cy, r, title, valStr, unit, frac, accent) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#091018';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#3b4f66';
    ctx.stroke();

    // Tick marks
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI * 1.25 + (i / 11) * Math.PI * 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 16), cy + Math.sin(a) * (r - 16));
      ctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
      ctx.strokeStyle = i >= 9 ? '#ff6257' : '#a7c2db';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Needle
    const angle = -Math.PI * 1.25 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * (r - 20), cy + Math.sin(angle) * (r - 20));
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = '#8db0cc';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, cx, cy - 30);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(valStr, cx, cy + 20);

    ctx.fillStyle = accent;
    ctx.font = 'bold 15px monospace';
    ctx.fillText(unit, cx, cy + 46);
    ctx.restore();
  }

  _drawAttitudeBall(ctx, cx, cy, r, pitchDeg, rollDeg, telemetry) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.translate(cx, cy);
    ctx.rotate((-rollDeg * Math.PI) / 180);
    const pitchPx = Math.max(-70, Math.min(70, pitchDeg * 3.1));

    // Sky upper / ground lower
    ctx.fillStyle = '#1f6da8';
    ctx.fillRect(-r - 20, -r - 80 + pitchPx, (r + 20) * 2, r + 80);
    ctx.fillStyle = '#754626';
    ctx.fillRect(-r - 20, pitchPx, (r + 20) * 2, r + 80);

    // Horizon line & pitch bars
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r, pitchPx);
    ctx.lineTo(r, pitchPx);
    ctx.stroke();

    ctx.lineWidth = 2;
    for (const deg of [-20, -10, 10, 20]) {
      const py = pitchPx - deg * 3.1;
      ctx.beginPath();
      ctx.moveTo(-34, py);
      ctx.lineTo(34, py);
      ctx.stroke();
    }
    ctx.restore();

    // Fixed orange aircraft boresight wings
    ctx.strokeStyle = '#ffb838';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 48, cy);
    ctx.lineTo(cx - 14, cy);
    ctx.lineTo(cx - 14, cy + 10);
    ctx.moveTo(cx + 48, cy);
    ctx.lineTo(cx + 14, cy);
    ctx.lineTo(cx + 14, cy + 10);
    ctx.stroke();

    // ILS crosshairs inside attitude indicator when locked
    if (telemetry.ilsActive) {
      ctx.strokeStyle = '#4ef2b8';
      ctx.lineWidth = 3;
      const lx = cx - telemetry.localizerDots * 24;
      const gy = cy + telemetry.glideslopeDots * 24;
      ctx.beginPath();
      ctx.moveTo(lx, cy - 65);
      ctx.lineTo(lx, cy + 65);
      ctx.moveTo(cx - 65, gy);
      ctx.lineTo(cx + 65, gy);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#3b4f66';
    ctx.stroke();
  }

  _drawHeadingGauge(ctx, cx, cy, r, hdgDeg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#091018';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#3b4f66';
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((-hdgDeg * Math.PI) / 180);
    const dirs = [['N', 0], ['E', 90], ['S', 180], ['W', 270]];
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [lbl, deg] of dirs) {
      const rad = ((deg - 90) * Math.PI) / 180;
      ctx.fillStyle = lbl === 'N' ? '#ff6257' : '#d5e6f5';
      ctx.fillText(lbl, Math.cos(rad) * (r - 22), Math.sin(rad) * (r - 22));
    }
    ctx.restore();

    ctx.fillStyle = '#4ef2b8';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${String(Math.round(hdgDeg) % 360).padStart(3, '0')}°`, cx, cy + 10);
    ctx.fillStyle = '#8db0cc';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('HDG', cx, cy - 18);
    ctx.restore();
  }
}
