// Living scenery: per-world prop layers (instanced, scrolling parallax + shader sway), animated sky dome, ambient particles, critters.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { THEMES } from './themes.js';

const mul = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ZMIN = -18, ZMAX = 122;

// ---- merged low-poly prop geometry: attributes position, normal, color (baked), tint (1 = takes the instance colour) ----
function part(g, hex, tint, br = [0.82, 1.12]) {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
  const pos = n.attributes.position, cnt = pos.count, col = new Float32Array(cnt * 3), c = new THREE.Color(hex);
  n.computeBoundingBox(); const y0 = n.boundingBox.min.y, hy = Math.max(0.001, n.boundingBox.max.y - y0);
  for (let i = 0; i < cnt; i++) { const k = br[0] + (br[1] - br[0]) * ((pos.getY(i) - y0) / hy); col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; }
  n.setAttribute('color', new THREE.BufferAttribute(col, 3));
  n.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(cnt).fill(tint), 1));
  return n;
}
const M = (parts) => mergeGeometries(parts);
const cone = (r, h, seg, y = 0, rx = 0, rz = 0, x = 0, z = 0) => { const g = new THREE.ConeGeometry(r, h, seg); g.translate(0, h / 2, 0); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); return g; };
const cyl = (r0, r1, h, seg, y = 0, x = 0, z = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(x, y + h / 2, z); return g; };
const ico = (r, sx, sy, sz, x, y, z, d = 0) => { const g = new THREE.IcosahedronGeometry(r, d); g.scale(sx, sy, sz); g.translate(x, y, z); return g; };
function jitter(g, amt, seed) { const r = mul(seed), p = g.attributes.position, m = new Map(); for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; if (!m.has(k)) m.set(k, [(r() - 0.5) * amt, (r() - 0.5) * amt, (r() - 0.5) * amt]); const d = m.get(k); p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]); } g.computeVertexNormals(); return g; }
const GEO = {
  grass: () => M([part(cone(0.07, 0.62, 4, 0, 0.1, 0.06), 0xffffff, 1), part(cone(0.06, 0.82, 4, 0, -0.12, -0.1, 0.06, 0.02), 0xffffff, 1), part(cone(0.06, 0.5, 4, 0, 0.05, 0.28, -0.05, 0.04), 0xffffff, 1)]),
  flower: () => M([part(cyl(0.03, 0.04, 0.62, 4), 0x4f9c3c, 0), part(ico(0.23, 1, 0.55, 1, 0, 0.66, 0), 0xffffff, 1), part(ico(0.09, 1, 0.8, 1, 0, 0.72, 0), 0xffc61a, 0)]),
  bush: () => M([part(ico(1, 1.2, 0.85, 1, 0, 0.5, 0), 0xffffff, 1), part(ico(0.7, 1, 0.8, 1, 0.7, 0.4, 0.3), 0xffffff, 1)]),
  tree: () => M([part(cyl(0.45, 0.3, 2.6, 6), 0x8a5a33, 0), part(jitter(ico(2.2, 1, 1.05, 1, 0, 3.7, 0), 0.25, 3), 0xffffff, 1, [0.8, 1.15]), part(ico(1.4, 1, 1, 1, 0.6, 5.2, 0.3), 0xffffff, 1)]),
  pine: () => M([part(cyl(0.4, 0.3, 1.6, 6), 0x6a4528, 0), part(cone(2.1, 2.8, 7, 1.2), 0xffffff, 1), part(cone(1.65, 2.5, 7, 2.9), 0xffffff, 1), part(cone(1.15, 2.3, 7, 4.5), 0xffffff, 1)]),
  snowpine: () => M([part(cyl(0.4, 0.3, 1.6, 6), 0x6a4528, 0), part(cone(2.1, 2.8, 7, 1.2), 0xffffff, 1), part(cone(1.65, 2.5, 7, 2.9), 0xffffff, 1), part(cone(1.15, 2.3, 7, 4.5), 0xffffff, 1), part(cone(1.4, 1.1, 7, 3.0), 0xf4faff, 0, [1, 1]), part(cone(1.05, 1.0, 7, 4.6), 0xf4faff, 0, [1, 1]), part(cone(0.6, 0.9, 7, 6.0), 0xf4faff, 0, [1, 1])]),
  cactus: () => M([part(new THREE.CapsuleGeometry(0.45, 2.0, 4, 8).translate(0, 1.5, 0), 0xffffff, 1), part(new THREE.CapsuleGeometry(0.22, 0.8, 3, 6).rotateZ(1.2).translate(-0.75, 1.9, 0), 0xffffff, 1), part(new THREE.CapsuleGeometry(0.22, 0.6, 3, 6).rotateZ(-1.2).translate(0.7, 1.4, 0), 0xffffff, 1), part(ico(0.1, 1, 1, 1, 0, 3.0, 0), 0xff7aa8, 0)]),
  mesa: () => M([part(cyl(5.2, 4.6, 5, 8), 0xffffff, 1, [0.78, 0.9]), part(cyl(4.6, 4.2, 4, 8, 5), 0xf0e0d0, 1, [0.9, 1.0]), part(cyl(4.2, 3.4, 5, 8, 9), 0xe8d0c0, 1, [0.82, 1.0]), part(cyl(3.5, 3.4, 0.5, 8, 14), 0xc8e0a0, 0, [1, 1])]),
  rock: () => M([part(jitter(ico(1, 1.2, 0.8, 1, 0, 0.5, 0), 0.35, 8), 0xffffff, 1, [0.78, 1.1]), part(jitter(ico(0.5, 1, 0.9, 1, 0.9, 0.25, 0.4), 0.2, 9), 0xffffff, 1)]),
  crystal: () => M([part(cone(0.42, 2.4, 5, 0, 0.05, 0.1), 0xffffff, 1, [0.7, 1.25]), part(cone(0.32, 1.7, 5, 0, -0.25, -0.4, 0.5, 0.2), 0xffffff, 1, [0.7, 1.25]), part(cone(0.3, 1.4, 5, 0, 0.35, 0.5, -0.5, -0.1), 0xffffff, 1, [0.7, 1.25])]),
  mushroom: () => M([part(cyl(0.2, 0.28, 0.9, 7), 0xf3e6c8, 0), part(new THREE.SphereGeometry(0.8, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, 0.85, 0), 0xffffff, 1, [0.85, 1.1]), part(ico(0.1, 1, 0.4, 1, 0.3, 1.38, 0.2), 0xffffff, 0), part(ico(0.08, 1, 0.4, 1, -0.35, 1.3, -0.1), 0xffffff, 0)]),
  stalagmite: () => M([part(cone(0.8, 4.2, 5, 0, 0, 0), 0xffffff, 1, [0.6, 1.2]), part(cone(0.5, 2.4, 5, 0, 0.1, 0.2, 0.9, 0.2), 0xffffff, 1, [0.6, 1.2])]),
  mountain: () => M([part(jitter(cone(15, 24, 7, -1), 1.5, 21), 0xffffff, 1, [0.7, 1.15])]),
  peak: () => M([part(jitter(cone(15, 26, 6, -1), 1.5, 22), 0xffffff, 1, [0.78, 1.1]), part(cone(5.2, 8.5, 6, 15.6), 0xffffff, 0, [1, 1])]),
  volcano: () => M([part(jitter(cyl(15, 4, 17, 8, -1), 1.2, 23), 0xffffff, 1, [0.7, 1.1]), part(cyl(4.4, 3.8, 0.8, 8, 15.6), 0xff6a1a, 0, [1.4, 1.5])]),
  snowmound: () => M([part(ico(1.3, 1.4, 0.55, 1.2, 0, 0.25, 0, 1), 0xffffff, 1, [0.9, 1.05])]),
  pillar: () => M([part(cyl(1.0, 0.85, 7, 6), 0xffffff, 1, [0.85, 1.1]), part(cyl(1.25, 1.25, 0.5, 6), 0xffffff, 1), part(cyl(1.25, 1.25, 0.5, 6, 7), 0xffffff, 1), part(ico(0.5, 1, 1, 1, 0, 8.0, 0), 0xffd23a, 0, [1.1, 1.3])]),
  lavapool: () => M([part(new THREE.CircleGeometry(1.4, 9).rotateX(-Math.PI / 2).translate(0, 0.12, 0), 0xffffff, 1, [1, 1])]),
};
const SWAYLESS = new Set(['mountain', 'peak', 'volcano', 'mesa', 'rock', 'lavapool', 'snowmound']);

const SKY_V = 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
const SKY_F = `varying vec3 vDir; uniform vec3 uTop,uMid,uHor,uCloud,uOrbCol,uOrbDir; uniform float uTime,uStars,uCloudAmt,uOrbSize;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p*=2.03; a*=.5; } return s; }
void main(){
  vec3 d=normalize(vDir); float y=clamp(d.y*3.4,0.,1.6);
  vec3 col=mix(uHor,uMid,smoothstep(0.,.5,y)); col=mix(col,uTop,smoothstep(.4,1.3,y));
  col*=0.965+0.035*sin(uTime*.18+d.x*3.);
  float az=atan(d.x,d.z);
  float c=fbm(vec2(az*3.2+uTime*.03,y*3.0)+vec2(0.,uTime*.004)); c=smoothstep(.48,.78,c)*uCloudAmt*smoothstep(.03,.3,y)*(1.-smoothstep(1.1,1.5,y));
  col=mix(col,uCloud,c*.85);
  vec2 sp=vec2(az*46.,y*34.); vec2 id=floor(sp); float r=h21(id); vec2 f=fract(sp)-.5;
  col+=vec3(smoothstep(.14,.0,length(f))*step(.9,r)*(.55+.45*sin(uTime*2.2+r*40.)))*uStars*smoothstep(.02,.35,y);
  float od=dot(d,normalize(uOrbDir)); col+=uOrbCol*(smoothstep(1.-uOrbSize*14.,1.,od)*.32+smoothstep(1.-uOrbSize,1.-uOrbSize*.6,od));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`;

function patch(mat, uTime, sway, glow) {
  mat.userData.uSway = { value: sway }; mat.userData.uGlow = { value: glow };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime; sh.uniforms.uSway = mat.userData.uSway; sh.uniforms.uGlow = mat.userData.uGlow;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float tint; uniform float uTime; uniform float uSway; varying float vTint;')
      .replace('#include <color_vertex>', 'vColor = vec4(1.0);\n#ifdef USE_COLOR\nvColor.rgb *= color.rgb;\n#endif\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = mix(vColor.rgb, vColor.rgb * instanceColor.rgb, tint);\n#endif\nvTint = tint;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      float hh = max(position.y, 0.0); float ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.45;
      transformed.x += sin(uTime * 1.7 + ph) * hh * uSway; transformed.z += cos(uTime * 1.3 + ph * 1.1) * hh * uSway * 0.6;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow; varying float vTint;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * uGlow * (0.35 + 0.65 * vTint);');
  };
  return mat;
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Scenery {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.theme = -1;
    this.uTime = { value: 0 }; this.scroll = 0; this.t = 0;
    const cap = {}; for (const T of THEMES) for (const p of T.props) cap[p.k] = Math.max(cap[p.k] || 0, p.n);
    this.kinds = {};
    for (const k of Object.keys(cap)) {
      const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true }), this.uTime, 0, 0);
      if (k === 'lavapool') { mat.roughness = 0.4; mat.emissive = new THREE.Color(0xff5a10); mat.emissiveIntensity = 1.1; }
      const im = new THREE.InstancedMesh(GEO[k](), mat, cap[k]); im.count = 0; im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setColorAt(0, new THREE.Color(1, 1, 1));
      scene.add(im); this.kinds[k] = { im, mat, layers: [] };
    }
    this.buildSky(); this.buildMotes(); this.buildCritters(); this.buildClouds();
  }

  buildSky() {
    const u = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() }, uOrbCol: { value: new THREE.Color() }, uOrbDir: { value: new THREE.Vector3(0, 0.1, 1) }, uTime: this.uTime, uStars: { value: 0 }, uCloudAmt: { value: 0.5 }, uOrbSize: { value: 0.005 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(250, 24, 14), new THREE.ShaderMaterial({ uniforms: u, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }));
    this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.scene.add(this.sky); this.skyU = u;
    this.skyTarget = { top: new THREE.Color(), mid: new THREE.Color(), hor: new THREE.Color(), cloud: new THREE.Color(), orb: new THREE.Color(), stars: 0, cloudAmt: 0.5, orbSize: 0.005 };
  }
  buildClouds() {
    this.clouds = new THREE.Group(); const r = mul(11);
    this.cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.25, fog: true });
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group();
      for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + r() * 2, 0), this.cloudMat); b.position.set(j * 2.6 - 4, r() * 1.2, r() * 1.5); b.scale.y = 0.6; g.add(b); }
      g.position.set((r() - 0.5) * 140, 26 + r() * 12, 70 + r() * 60); g.userData.v = 0.35 + r() * 0.6; this.clouds.add(g);
    }
    this.scene.add(this.clouds);
  }
  buildMotes() {
    const mk = (add) => {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: add ? 0.85 : 0.9, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
      const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), mat, 140); im.count = 0; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.renderOrder = 4; this.scene.add(im); return im;
    };
    this.moteN = mk(false); this.moteA = mk(true); this.motes = null;
  }
  setMotes(cfg) {
    const r = mul(31), n = cfg.n, im = cfg.add ? this.moteA : this.moteN;
    this.moteN.count = this.moteA.count = 0; this.mote = { cfg, im, n, d: [] };
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      this.mote.d.push({ x: (r() - 0.5) * 70, y: r() * cfg.ymax, z: -10 + r() * 82, ph: r() * 6.28, sz: 0.6 + r() * 0.8, v: 0.6 + r() * 0.8, rot: r() * 6, rs: (r() - 0.5) * 3 });
      col.setHex(cfg.colors[i % cfg.colors.length]); im.setColorAt(i, col);
    }
    im.instanceColor.needsUpdate = true; im.count = n;
  }
  buildCritters() {
    const bodyGeo = M([part(new THREE.CapsuleGeometry(0.07, 0.3, 3, 6).rotateX(Math.PI / 2), 0xffffff, 1, [0.7, 1])]);
    const wing = new THREE.BufferGeometry(); // bowtie: left and right wing, scaled in x to flap
    const v = [0, 0, 0.18, -1, 0.05, 0.5, -1.0, 0.1, -0.15, 0, 0, 0.18, -1.0, 0.1, -0.15, -0.85, 0, -0.5, 0, 0, 0.18, 1, 0.05, 0.5, 1.0, 0.1, -0.15, 0, 0, 0.18, 1.0, 0.1, -0.15, 0.85, 0, -0.5];
    wing.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); wing.computeVertexNormals();
    const wm = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
    this.cBody = new THREE.InstancedMesh(bodyGeo, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), this.uTime, 0, 0), 12);
    this.cWing = new THREE.InstancedMesh(wing, wm, 12);
    for (const im of [this.cBody, this.cWing]) { im.count = 0; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setColorAt(0, new THREE.Color(1, 1, 1)); this.scene.add(im); }
    this.crit = null;
  }
  setCritters(cfg) {
    const r = mul(57), n = cfg.n; this.crit = { cfg, n, d: [] };
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      this.crit.d.push({ cx: (r() < 0.5 ? -1 : 1) * (4 + r() * 14), cz: 6 + r() * 50, cy: 1.5 + r() * 3, rx: 2 + r() * 4, rz: 3 + r() * 5, sp: 0.5 + r() * 0.5, ph: r() * 6.28, fr: 7 + r() * 3, sz: 0.8 + r() * 0.5, alt: 9 + r() * 7, dir: r() < 0.5 ? -1 : 1 });
      col.setHex(cfg.colors[i % cfg.colors.length]); this.cWing.setColorAt(i, col); this.cBody.setColorAt(i, col.clone().multiplyScalar(0.35));
    }
    this.cWing.instanceColor.needsUpdate = this.cBody.instanceColor.needsUpdate = true;
    this.cBody.count = this.cWing.count = n;
  }

  apply(i) {
    if (this.theme === i) return;
    this.theme = i; const T = THEMES[i % THEMES.length], w = this.world;
    // props
    for (const k of Object.values(this.kinds)) { k.im.count = 0; k.layers = []; }
    const r = mul(1000 + i * 17), tmp = new THREE.Color();
    const used = {};
    for (const L of T.props) {
      const k = this.kinds[L.k], off = used[L.k] || 0; used[L.k] = off + L.n;
      const lay = { from: off, n: L.n, L, d: [], still: !!L.still };
      k.mat.userData.uSway.value = SWAYLESS.has(L.k) ? 0 : (L.sway ?? 0.05) * 1; k.mat.userData.uGlow.value = L.glow || 0;
      if (L.k === 'lavapool') k.mat.emissiveIntensity = 1.1;
      k.im.castShadow = !!L.shadow;
      const z0 = L.z ? L.z[0] : ZMIN, z1 = L.z ? L.z[1] : ZMAX;
      for (let j = 0; j < L.n; j++) {
        const side = j % 2 ? 1 : -1, ax = L.x[0] + Math.pow(r(), 1.5) * (L.x[1] - L.x[0]);
        const d = { x: side * ax, z: z0 + r() * (z1 - z0), s: L.s[0] + r() * (L.s[1] - L.s[0]), rot: r() * 6.28, sy: 0.85 + r() * 0.35, spd: L.spd ?? (1 / (1 + ax * 0.045)) };
        lay.d.push(d);
        tmp.setHex(L.tint[Math.floor(r() * L.tint.length)]); tmp.offsetHSL(0, 0, (r() - 0.5) * 0.06); k.im.setColorAt(off + j, tmp);
      }
      k.im.instanceColor.needsUpdate = true; k.im.count = off + L.n; k.layers.push(lay);
      lay.dirty = true;
    }
    // sky
    const t = this.skyTarget; t.top.set(T.sky[0]); t.mid.set(T.sky[1]); t.hor.set(T.sky[2]); t.cloud.set(T.cloudCol); t.orb.set(T.orb.col); t.stars = T.stars; t.cloudAmt = T.cloudAmt; t.orbSize = T.orb.size;
    this.skyU.uOrbDir.value.set(-T.orb.dir[0], T.orb.dir[1], T.orb.dir[2]);
    if (!this.skyInit) { this.skyInit = true; this.snapSky(); }
    // clouds
    const cl = T.cloud; this.cloudMat.color.setHex(cl.color); this.cloudMat.emissive.setHex(cl.color); this.cloudMat.emissiveIntensity = cl.em;
    this.clouds.children.forEach((g, j) => { g.visible = j < cl.n; g.position.y = cl.y[0] + (j * 7.3 % (cl.y[1] - cl.y[0])); });
    this.setMotes(T.motes); this.setCritters(T.critters);
    this.critKind = T.critters.kind;
  }
  snapSky() { const u = this.skyU, t = this.skyTarget; u.uTop.value.copy(t.top); u.uMid.value.copy(t.mid); u.uHor.value.copy(t.hor); u.uCloud.value.copy(t.cloud); u.uOrbCol.value.copy(t.orb); u.uStars.value = t.stars; u.uCloudAmt.value = t.cloudAmt; u.uOrbSize.value = t.orbSize; }

  update(dt, cam, speed = 2.0) {
    this.t += dt; this.uTime.value = this.t; this.scroll += dt * speed;
    const T = THEMES[Math.max(0, this.theme) % THEMES.length], w = this.world, t = this.t;
    // sky: ease towards the target palette; dome follows the camera
    const u = this.skyU, tg = this.skyTarget, k = 1 - Math.exp(-dt * 2.5);
    u.uTop.value.lerp(tg.top, k); u.uMid.value.lerp(tg.mid, k); u.uHor.value.lerp(tg.hor, k); u.uCloud.value.lerp(tg.cloud, k); u.uOrbCol.value.lerp(tg.orb, k);
    u.uStars.value += (tg.stars - u.uStars.value) * k; u.uCloudAmt.value += (tg.cloudAmt - u.uCloudAmt.value) * k; u.uOrbSize.value += (tg.orbSize - u.uOrbSize.value) * k;
    this.sky.position.copy(cam.position);
    for (const c of this.clouds.children) { c.position.x += c.userData.v * dt; if (c.position.x > 80) c.position.x = -80; }
    // props
    for (const kn of Object.values(this.kinds)) {
      const arr = kn.im.instanceMatrix.array;
      for (const lay of kn.layers) {
        if (lay.still && !lay.dirty) continue;
        const zr = ZMAX - ZMIN, sc = this.scroll;
        for (let j = 0; j < lay.n; j++) {
          const d = lay.d[j]; let z = d.z, s = d.s;
          if (!lay.still) { z = ZMIN + (((d.z - ZMIN - sc * d.spd) % zr) + zr) % zr; s *= smooth(ZMAX, ZMAX - 12, z) * smooth(ZMIN, ZMIN + 6, z) + 0.0001; }
          const y = w.heightAt(d.x, z) + (lay.L.k === 'lavapool' ? 0 : -0.05), c = Math.cos(d.rot), sn = Math.sin(d.rot), sy = s * d.sy;
          const o = (lay.from + j) * 16;
          arr[o] = c * s; arr[o + 1] = 0; arr[o + 2] = -sn * s; arr[o + 3] = 0; arr[o + 4] = 0; arr[o + 5] = sy; arr[o + 6] = 0; arr[o + 7] = 0; arr[o + 8] = sn * s; arr[o + 9] = 0; arr[o + 10] = c * s; arr[o + 11] = 0; arr[o + 12] = -d.x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1;
        }
        lay.dirty = false;
      }
      kn.im.instanceMatrix.needsUpdate = true;
    }
    if (T.lava) this.kinds.lavapool.mat.emissiveIntensity = 0.9 + Math.sin(t * 1.6) * 0.3;
    // motes
    if (this.mote) {
      const { cfg, im, d, n } = this.mote, a = im.instanceMatrix.array;
      for (let i = 0; i < n; i++) {
        const p = d[i]; let sx = 1, sy = 1, sz = 1, sc = p.sz;
        switch (cfg.kind) {
          case 'pollen': p.x += Math.sin(t * 0.4 + p.ph) * 0.4 * dt; p.y += (Math.sin(t * 0.7 + p.ph) * 0.3 + 0.12) * dt; p.z += (Math.cos(t * 0.3 + p.ph) * 0.4 - 0.5) * dt; sc = 0.14 * p.sz * (0.7 + 0.3 * Math.sin(t * 2 + p.ph)); break;
          case 'leaves': p.y -= (0.9 + p.v * 0.5) * dt; p.x += (Math.sin(t * 0.8 + p.ph) * 1.4 + 0.5) * dt; p.z -= 0.5 * dt; p.rot += p.rs * dt; sc = 0.3 * p.sz; sx = 1.4; sy = 0.12; sz = 0.9; break;
          case 'sand': p.x += (5 + p.v * 3) * dt; p.y += Math.sin(t + p.ph) * 0.3 * dt; p.z -= 0.6 * dt; sc = 0.14 * p.sz; sx = 7; sy = 0.4; sz = 0.5; if (p.y < 0.2) p.y = 0.2 + Math.random(); break;
          case 'snow': p.y -= (0.9 + p.v * 0.8) * dt; p.x += Math.sin(t * 0.6 + p.ph) * 0.7 * dt; p.z -= 0.3 * dt; sc = 0.15 * p.sz; break;
          case 'embers': p.y += (1.1 + p.v) * dt; p.x += Math.sin(t * 1.2 + p.ph) * 0.8 * dt; p.z -= 0.2 * dt; sc = 0.16 * p.sz * (1 - p.y / cfg.ymax * 0.7); break;
          case 'fireflies': p.x += Math.sin(t * 0.5 + p.ph) * 0.9 * dt; p.y += Math.cos(t * 0.7 + p.ph * 2) * 0.5 * dt; p.z += Math.sin(t * 0.4 + p.ph * 3) * 0.7 * dt; sc = 0.17 * p.sz * Math.max(0.05, Math.sin(t * 1.8 + p.ph * 5) * 0.5 + 0.5); break;
          default: p.y += (0.35 + p.v * 0.3) * dt; p.x += Math.sin(t * 0.5 + p.ph) * 0.5 * dt; sc = 0.2 * p.sz * (0.6 + 0.4 * Math.sin(t * 1.5 + p.ph));
        }
        if (p.y > cfg.ymax) p.y = 0.2; if (p.y < 0) p.y = cfg.ymax; if (p.x > 36) p.x = -36; if (p.x < -36) p.x = 36; if (p.z < -10) p.z = 72; if (p.z > 72) p.z = -10;
        const c = Math.cos(p.rot), s = Math.sin(p.rot), o = i * 16;
        a[o] = c * sc * sx; a[o + 1] = 0; a[o + 2] = -s * sc * sx; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = sc * sy; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = s * sc * sz; a[o + 9] = 0; a[o + 10] = c * sc * sz; a[o + 11] = 0; a[o + 12] = p.x; a[o + 13] = p.y; a[o + 14] = p.z; a[o + 15] = 1;
      }
      im.instanceMatrix.needsUpdate = true;
    }
    // critters
    if (this.crit) {
      const { cfg, d, n } = this.crit, bm = this.cBody.instanceMatrix.array, wm = this.cWing.instanceMatrix.array, kind = cfg.kind;
      for (let i = 0; i < n; i++) {
        const p = d[i], a = t * p.sp * 0.5 + p.ph; let x, y, z, vx, vz, flap, span;
        if (kind === 'butterfly') {
          x = p.cx + Math.sin(a) * p.rx + Math.sin(a * 2.3) * 0.8; z = p.cz + Math.cos(a * 0.8) * p.rz; y = p.cy + Math.sin(a * 3) * 0.6 + 0.5;
          vx = Math.cos(a) * p.rx + Math.cos(a * 2.3) * 1.8; vz = -Math.sin(a * 0.8) * p.rz * 0.8; flap = 0.2 + 0.8 * Math.abs(Math.sin(t * p.fr * 0.55 + p.ph)); span = 0.55 * p.sz;
        } else if (kind === 'bat') {
          x = p.cx * 1.6 + Math.sin(a * 1.7) * p.rx * 2; z = p.cz + Math.cos(a * 1.1) * p.rz * 2; y = 5 + p.cy + Math.sin(a * 2.6) * 1.2;
          vx = Math.cos(a * 1.7) * p.rx * 3.4; vz = -Math.sin(a * 1.1) * p.rz * 2.2; flap = 0.15 + 0.85 * Math.abs(Math.sin(t * p.fr * 1.2 + p.ph)); span = 0.75 * p.sz;
        } else {
          const u = ((t * (3 + p.sp * 3) * p.dir + p.ph * 20) % 120 + 120) % 120 - 60; x = u; z = p.cz + 14 + Math.sin(a) * 6; y = p.alt + Math.sin(a * 2) * 1.2;
          vx = p.dir * 6; vz = Math.cos(a) * 3; flap = cfg.hawk ? 0.4 + 0.2 * Math.sin(t * 2 + p.ph) : 0.25 + 0.75 * Math.abs(Math.sin(t * p.fr * 0.6 + p.ph)); span = (cfg.hawk ? 1.6 : 0.9) * p.sz;
        }
        const th = Math.atan2(vx, vz), c = Math.cos(th), s = Math.sin(th), o = i * 16, sb = span * 0.9 + 0.3;
        wm[o] = c * span * flap; wm[o + 1] = 0; wm[o + 2] = -s * span * flap; wm[o + 3] = 0; wm[o + 4] = 0; wm[o + 5] = span; wm[o + 6] = 0; wm[o + 7] = 0; wm[o + 8] = s * span; wm[o + 9] = 0; wm[o + 10] = c * span; wm[o + 11] = 0; wm[o + 12] = x; wm[o + 13] = y; wm[o + 14] = z; wm[o + 15] = 1;
        bm[o] = c * sb; bm[o + 1] = 0; bm[o + 2] = -s * sb; bm[o + 3] = 0; bm[o + 4] = 0; bm[o + 5] = sb; bm[o + 6] = 0; bm[o + 7] = 0; bm[o + 8] = s * sb; bm[o + 9] = 0; bm[o + 10] = c * sb; bm[o + 11] = 0; bm[o + 12] = x; bm[o + 13] = y; bm[o + 14] = z; bm[o + 15] = 1;
      }
      this.cBody.instanceMatrix.needsUpdate = this.cWing.instanceMatrix.needsUpdate = true;
    }
  }
}
