// GLSL Rayleigh/Mie sky dome, volumetric sunlit clouds, and domain-warped FBM river/ocean water.
import * as THREE from 'three';
import { createSkyEnvironmentTexture, createVolumetricPuffTexture } from './procedural-textures.js';

const { Color, ShaderMaterial, BackSide, Group, HemisphereLight, DirectionalLight, Mesh, SphereGeometry, PlaneGeometry, Sprite, SpriteMaterial, FogExp2 } = THREE;

export function createAtmosphereSkyMaterial(sunDir) {
  return new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: { uSunDir: { value: sunDir.clone().normalize() }, uZenith: { value: new Color(0x10366c) }, uMidSky: { value: new Color(0x2f7ab8) }, uHorizon: { value: new Color(0xf6c286) }, uSunColor: { value: new Color(0xfff2cc) }, uGroundHaze: { value: new Color(0x2d5a72) }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 uSunDir,uZenith,uMidSky,uHorizon,uSunColor,uGroundHaze;uniform float uTime;varying vec3 vD;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n2(p);p*=2.05;a*=.5;}return v;}
      void main(){vec3 d=normalize(vD);float e=clamp(d.y,-.3,1.),sd=max(0.,dot(d,normalize(uSunDir)));
        vec3 col=mix(uGroundHaze,mix(mix(uHorizon,uMidSky,smoothstep(-.04,.25,e)),uZenith,smoothstep(.18,.78,e)),smoothstep(-.14,.02,e));
        col+=vec3(1.,.6,.28)*exp(-abs(e-.05)*6.5)*pow(sd,2.)*.52+uSunColor*(pow(sd,16.)*.36+pow(sd,140.)*.92);
        col=mix(col,vec3(1.,.99,.94),smoothstep(.9988,.99945,sd));
        if(d.y>.04){float c=smoothstep(.54,.82,fbm((d.xz/(d.y+.16))*vec2(1.3,3.1)+vec2(uTime*.004,0.)))*smoothstep(.04,.22,d.y);col=mix(col,mix(vec3(.97,.88,.8),vec3(1.,.8,.54),pow(sd,2.)),c*.36);}
        gl_FragColor=vec4(col,1.);}`,
  });
}

export function createWaterShaderMaterial(sunDir) {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSunDir: { value: sunDir.clone().normalize() }, uSunColor: { value: new Color(0xffe0a8) }, uDeepColor: { value: new Color(0x0c425e) }, uShallowColor: { value: new Color(0x1f8e9e) }, uSkyColor: { value: new Color(0x88b8d6) }, uHorizonGlow: { value: new Color(0xf4c086) }, uFogColor: { value: new Color(0xdea97d) }, uFogDensity: { value: 0.00015 } },
    vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float uTime,uFogDensity;uniform vec3 uSunDir,uSunColor,uDeepColor,uShallowColor,uSkyColor,uHorizonGlow,uFogColor;varying vec3 vW;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<4;i++){v+=a*n2(p);p=r*p*2.04;a*=.5;}return v;}
      void main(){vec2 p=vW.xz*.045,w=vec2(fbm(p+vec2(uTime*.08,-uTime*.05)),fbm(p+vec2(5.2-uTime*.06,1.3+uTime*.07)));
        float h0=fbm(p*1.6+w*1.4+vec2(uTime*.12,0.)),hx=fbm((p+vec2(.18,0.))*1.6+w*1.4+vec2(uTime*.12,0.)),hz=fbm((p+vec2(0.,.18))*1.6+w*1.4+vec2(uTime*.12,0.));
        vec3 n=normalize(vec3((h0-hx)*1.35,1.,(h0-hz)*1.35)),vV=normalize(cameraPosition-vW),sun=normalize(uSunDir),rf=reflect(-vV,n);
        float fr=clamp(.12+pow(1.-max(0.,dot(vV,n)),3.6)*.78,0.,.92),rs=max(0.,dot(rf,sun));
        float cN=smoothstep(-2800.,-450.,vW.x)*(1.-smoothstep(260.,1200.,abs(vW.z+550.)));
        vec3 col=mix(mix(uDeepColor,uShallowColor,clamp(cN*.76+h0*.26,0.,1.)),mix(uSkyColor,uHorizonGlow,smoothstep(.45,.02,rf.y)*.66+pow(rs,2.8)*.38),fr);
        col=mix(col+uSunColor*(pow(rs,28.)*.28+pow(rs,180.)*.95*smoothstep(.35,.78,h0)),vec3(.88,.95,.96),smoothstep(.7,.88,h0)*.14);
        float d=length(vW-cameraPosition);
        gl_FragColor=vec4(mix(col,mix(uFogColor,uHorizonGlow,pow(max(0.,dot(normalize(vW-cameraPosition),sun)),4.)*.58),clamp(1.-exp(-pow(d*uFogDensity,1.3)),0.,.92)),1.);}`,
  });
}

export class SkyCloudsWaterSystem {
  constructor(scene, sunDir) {
    this.scene = scene; this.sunDir = sunDir.clone().normalize(); this.group = new Group(); scene.add(this.group);
    scene.environment = createSkyEnvironmentTexture('golden');
    this.hemiLight = new HemisphereLight(0xffe7c8, 0x3a5468, 1.3);
    this.sunLight = new DirectionalLight(0xffe2b0, 2.55); this.sunLight.position.copy(this.sunDir).multiplyScalar(3200);
    const fill = new DirectionalLight(0x88c8f5, 0.85); fill.position.set(1800, 880, 1400);
    scene.add(this.hemiLight, this.sunLight, fill);
    this.skyMat = createAtmosphereSkyMaterial(this.sunDir);
    this.group.add(new Mesh(new SphereGeometry(6800, 40, 24), this.skyMat));
    const wG = new PlaneGeometry(12000, 12000); wG.rotateX(-Math.PI / 2);
    this.waterMat = createWaterShaderMaterial(this.sunDir); this.group.add(new Mesh(wG, this.waterMat));
    const cTex = createVolumetricPuffTexture('cloud');
    for (const [cx, cy, cz, sz] of [[-1950, 420, -1450, 420], [-2650, 490, -980, 480], [-1150, 380, -1950, 380], [620, 360, -1180, 340], [1480, 350, 360, 390], [-520, 420, 980, 380], [-2050, 520, 440, 490], [320, 410, -2150, 410], [1620, 395, -680, 360], [-2880, 560, -2100, 520], [-740, 360, -680, 290], [1050, 340, -150, 310]]) {
      for (let i = 0; i < 4; i++) {
        const sp = new Sprite(new SpriteMaterial({ map: cTex, color: i === 3 ? 0xffdfc0 : 0xfff5e6, transparent: true, opacity: 0.74 - i * 0.06, depthWrite: false }));
        sp.position.set(cx + (i - 1.5) * sz * 0.34, cy + Math.sin(i * 1.8) * sz * 0.08, cz + Math.cos(i * 2.1) * sz * 0.24);
        sp.scale.set(sz * (1.15 - i * 0.1), sz * (0.48 - i * 0.04), 1); this.group.add(sp);
      }
    }
    scene.fog = new FogExp2(0xdea97d, 0.00015);
  }

  setTheme(theme) {
    const sq = theme === 'dusk-squall';
    this.scene.environment = createSkyEnvironmentTexture(theme);
    this.skyMat.uniforms.uZenith.value.setHex(sq ? 0x0c1b36 : 0x10366c);
    this.skyMat.uniforms.uMidSky.value.setHex(sq ? 0x2c4b6e : 0x2f7ab8);
    this.skyMat.uniforms.uHorizon.value.setHex(sq ? 0xd9865c : 0xf6c286);
    this.waterMat.uniforms.uDeepColor.value.setHex(sq ? 0x092438 : 0x0c425e);
    this.waterMat.uniforms.uShallowColor.value.setHex(sq ? 0x14596e : 0x1f8e9e);
    this.waterMat.uniforms.uFogColor.value.setHex(sq ? 0x867282 : 0xdea97d);
    this.waterMat.uniforms.uFogDensity.value = sq ? 0.00022 : 0.00015;
    this.scene.fog = new FogExp2(sq ? 0x867282 : 0xdea97d, sq ? 0.00022 : 0.00015);
    this.sunLight.intensity = sq ? 1.9 : 2.55; this.sunLight.color.setHex(sq ? 0xffb478 : 0xffe2b0); this.hemiLight.intensity = sq ? 0.98 : 1.3;
  }

  update(time) { this.skyMat.uniforms.uTime.value = time; this.waterMat.uniforms.uTime.value = time; }
}
