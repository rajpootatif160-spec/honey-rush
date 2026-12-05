// Three.js renderer for Honey Rush: bright low-poly meadow, instanced swarms, gates, boss, juicy effects.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { L, HALF, gateLabel, isTrap, gateX, gateOp, sawPos, NONE, MAX_UNITS, ELEM_NAMES } from './sim.js';

export const ELEM_HEX = [0xffc61a, 0xff5a2a, 0x8ff0ff, 0x56e05a];
const ENEMY_HEX = [0xa77cff, 0xff6a4a, 0x55b8ff, 0x6fe06a];
const ELEM_CSS = ['#ffc61a', '#ff5a2a', '#3fc8ff', '#56e05a'];

export const PALETTES = [
  { name: 'Clover Fields', sky: ['#7cc8ff', '#dff4ff'], fog: 0xcdeaff, g1: 0x7fd35c, g2: 0x63bd47, lane: '#f8e3a6', rail: 0xe5a63a, flowers: [0xff7eb6, 0xffffff, 0xffd84a, 0xb98cff], leaf: [0x4fae4a, 0x3f9a3f, 0x69c25a] },
  { name: 'Sunflower Hills', sky: ['#69b6ff', '#fff2cf'], fog: 0xfff0d0, g1: 0x9ad457, g2: 0x7fbd43, lane: '#fbe6a3', rail: 0xd98f2a, flowers: [0xffcf2e, 0xffb020, 0xffffff, 0xff8a3d], leaf: [0x6aa83a, 0x5a9a30, 0x84bf48] },
  { name: 'Lavender Lanes', sky: ['#9aa8ff', '#f3e8ff'], fog: 0xeadfff, g1: 0x8ccf6a, g2: 0x74b858, lane: '#f6e6c2', rail: 0xc98ad8, flowers: [0xa88bff, 0xc6a4ff, 0x8f6bf0, 0xffffff], leaf: [0x5ea35a, 0x4d9150, 0x77b86a] },
  { name: 'Rose Garden', sky: ['#ff9ec4', '#fff0f5'], fog: 0xffe6ef, g1: 0x83cf63, g2: 0x67b94c, lane: '#fae4c8', rail: 0xe86d8f, flowers: [0xff4f7b, 0xff8fab, 0xffffff, 0xffc2d4], leaf: [0x4fa851, 0x3e9446, 0x67bb5f] },
  { name: 'Maple Woods', sky: ['#ffb36b', '#fff0d8'], fog: 0xffe5c8, g1: 0xc8b84e, g2: 0xa99b3e, lane: '#f6dfae', rail: 0xc8642c, flowers: [0xff7a2e, 0xffc23d, 0xe0452a, 0xfff1c4], leaf: [0xe8742c, 0xd2522a, 0xf2a33a] },
  { name: 'Lily Lake', sky: ['#5fd0e8', '#e3fbff'], fog: 0xd3f5fb, g1: 0x6fd08a, g2: 0x56bb73, lane: '#f3e8c4', rail: 0x3fb3c4, flowers: [0xffffff, 0xff9ed2, 0x8fe3ff, 0xffe27a], leaf: [0x3faa6a, 0x34975e, 0x5ac07e] },
  { name: 'Royal Orchard', sky: ['#ff8f6b', '#ffe3a8'], fog: 0xffd9b0, g1: 0x9dcf55, g2: 0x84b843, lane: '#fbe0a0', rail: 0xf0b429, flowers: [0xffd23f, 0xff6f91, 0xffffff, 0xff9f43], leaf: [0x5aa83f, 0xe3a23a, 0x72bd4c] },
];

const tmpC = new THREE.Color();
function colorize(geo, fn) {
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i); const c = fn(p); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const C = (hex) => new THREE.Color(hex);
const clean = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k); return n; };
const merge = (arr) => mergeGeometries(arr.map(clean));

function beeGeo() {
  const W = C(0xffffff), D = C(0x2a1a10), Wg = C(0xfff3d6);
  const body = new THREE.SphereGeometry(0.26, 14, 10); body.scale(0.92, 0.86, 1.22);
  colorize(body, (p) => (p.z < 0.14 && Math.sin((p.z + 0.4) * 24) > 0.25 ? D : W));
  const sting = new THREE.ConeGeometry(0.055, 0.16, 6); sting.rotateX(-Math.PI / 2); sting.translate(0, 0, -0.38); colorize(sting, () => D);
  const eyes = [0.1, -0.1].map((x) => { const e = new THREE.SphereGeometry(0.065, 8, 6); e.translate(x, 0.07, 0.25); return colorize(e, () => D); });
  const cheek = new THREE.SphereGeometry(0.2, 10, 8); cheek.scale(0.95, 0.85, 0.6); cheek.translate(0, -0.01, 0.17); colorize(cheek, () => Wg);
  return merge([body, cheek, sting, ...eyes]);
}
function wingGeo(scale = 1) {
  const ws = [1, -1].map((s) => { const w = new THREE.CircleGeometry(0.2 * scale, 12); w.scale(0.62, 1, 1); w.rotateX(-Math.PI / 2); w.rotateY(s * 0.5); w.translate(s * 0.17 * scale, 0.2 * scale, -0.04 * scale); return w; });
  return merge(ws);
}
function hornetGeo() {
  const W = C(0xffffff), D = C(0x1d1430), E = C(0xff3355), G = C(0x3a2a55);
  const abd = new THREE.SphereGeometry(0.3, 12, 9); abd.scale(0.78, 0.72, 1.35); abd.translate(0, 0, -0.34);
  colorize(abd, (p) => (Math.sin((p.z + 1) * 19) > 0.3 ? D : W));
  const tho = new THREE.SphereGeometry(0.19, 10, 8); tho.translate(0, 0.02, 0.08); colorize(tho, () => G);
  const head = new THREE.SphereGeometry(0.17, 10, 8); head.translate(0, 0.03, 0.32); colorize(head, () => W);
  const eyes = [0.09, -0.09].map((x) => { const e = new THREE.SphereGeometry(0.075, 8, 6); e.scale(1, 1.2, 0.9); e.translate(x, 0.08, 0.42); return colorize(e, () => E); });
  const sting = new THREE.ConeGeometry(0.07, 0.24, 6); sting.rotateX(-Math.PI / 2); sting.translate(0, -0.02, -0.8); colorize(sting, () => D);
  const ants = [0.06, -0.06].map((x) => { const a = new THREE.CylinderGeometry(0.015, 0.015, 0.28, 4); a.rotateX(-0.6); a.translate(x, 0.24, 0.47); return colorize(a, () => D); });
  return merge([abd, tho, head, sting, ...eyes, ...ants]);
}

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

const labelCache = new Map();
function labelTex(text, stroke, size = 150) {
  const k = text + stroke + size;
  if (labelCache.has(k)) return labelCache.get(k);
  const t = canvasTex(512, 256, (c, w, h) => {
    c.font = `${size}px "Lilita One", "Nunito", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = size * 0.16; c.strokeStyle = stroke;
    c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowOffsetY = 8; c.shadowBlur = 6;
    c.strokeText(text, w / 2, h / 2 + 6); c.shadowColor = 'transparent';
    const g = c.createLinearGradient(0, h * 0.2, 0, h * 0.8); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#fff1c9');
    c.fillStyle = g; c.fillText(text, w / 2, h / 2 + 6);
  });
  labelCache.set(k, t);
  return t;
}
function badgeTex(text, bg = '#3b1f6b', fg = '#ffffff', w = 384, h = 160) {
  return canvasTex(w, h, (c) => {
    rrect(c, 8, 8, w - 16, h - 16, 44); c.fillStyle = bg; c.fill();
    c.lineWidth = 8; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke();
    c.font = `${Math.round(h * 0.56)}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = fg; c.fillText(text, w / 2, h / 2 + 4);
  });
}

export class World {
  constructor(container) {
    this.el = container;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(r.domElement);
    r.domElement.id = 'gl';
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, 0.5, 0.1, 320);
    this.camBase = new THREE.Vector3(0, 16.5, -12.5); this.camLook = new THREE.Vector3(0, 0, 19.5);
    this.shakeA = 0; this.t = 0;
    this.lights();
    this.buildStatic();
    this.buildSwarm();
    this.buildFx();
    this.levelObjs = [];
    this.palette = -1;
    this.resize();
  }

  lights() {
    const hemi = (this.hemi = new THREE.HemisphereLight(0xffffff, 0x7aa860, 1.15)); this.scene.add(hemi);
    const sun = (this.sun = new THREE.DirectionalLight(0xfff1d6, 2.3));
    sun.position.set(-14, 26, -4); sun.target.position.set(0, 0, 26);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 42; sc.bottom = -42; sc.near = 1; sc.far = 90;
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
    this.scene.add(sun, sun.target);
  }

  buildStatic() {
    const s = this.scene;
    // ground with gentle hills outside the lane
    const gg = new THREE.PlaneGeometry(220, 240, 90, 90); gg.rotateX(-Math.PI / 2);
    const pos = gg.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i) + 40, ax = Math.abs(x);
      const hill = ax > 9 ? (Math.sin(x * 0.11) * Math.cos(z * 0.07) * 2.2 + Math.sin(z * 0.05 + x * 0.03) * 1.6 + 1.2) * Math.min(1, (ax - 9) / 10) : 0;
      pos.setY(i, hill - 0.02);
    }
    gg.computeVertexNormals();
    this.groundGeo = gg;
    this.ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
    this.ground.position.z = 40; this.ground.receiveShadow = true; s.add(this.ground);
    // lane
    this.laneMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 0.6, L + 14), this.laneMat);
    lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.02, L / 2 + 3); lane.receiveShadow = true; s.add(lane);
    this.railMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 });
    for (const sx of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, L + 13, 6, 12), this.railMat);
      rail.rotation.x = Math.PI / 2; rail.position.set(sx * (HALF + 0.55), 0.26, L / 2 + 3); rail.castShadow = true; rail.receiveShadow = true; s.add(rail);
    }
    // decor (recoloured per world)
    const rnd = mulberry(77);
    const flowerHead = new THREE.IcosahedronGeometry(0.22, 0); flowerHead.scale(1, 0.55, 1);
    const stem = new THREE.CylinderGeometry(0.03, 0.04, 0.6, 4); stem.translate(0, 0.3, 0);
    const NF = 420;
    this.flowers = new THREE.InstancedMesh(flowerHead, new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true }), NF);
    this.stems = new THREE.InstancedMesh(stem, new THREE.MeshStandardMaterial({ color: 0x4f9c3c, roughness: 0.9 }), NF);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    this.flowerPos = [];
    for (let i = 0; i < NF; i++) {
      const side = i % 2 ? 1 : -1, x = side * (6.6 + Math.pow(rnd(), 1.6) * 26), z = -8 + rnd() * 100;
      const y = this.heightAt(x, z), k = 0.7 + rnd() * 0.8;
      v.set(x, y + 0.6 * k, z); sc.set(k, k, k); m.compose(v, q, sc); this.flowers.setMatrixAt(i, m);
      v.set(x, y, z); m.compose(v, q, sc); this.stems.setMatrixAt(i, m);
      this.flowerPos.push(rnd());
    }
    this.flowers.castShadow = true; s.add(this.flowers, this.stems);
    const bush = new THREE.IcosahedronGeometry(1, 0);
    const NB = 70;
    this.bushes = new THREE.InstancedMesh(bush, new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), NB);
    this.bushRnd = [];
    for (let i = 0; i < NB; i++) {
      const side = i % 2 ? 1 : -1, x = side * (7.4 + rnd() * 18), z = -6 + rnd() * 96, k = 0.6 + rnd() * 1.1;
      v.set(x, this.heightAt(x, z) + k * 0.45, z); sc.set(k * 1.2, k * 0.85, k); q.setFromEuler(new THREE.Euler(0, rnd() * 6, 0)); m.compose(v, q, sc); this.bushes.setMatrixAt(i, m);
      this.bushRnd.push(rnd());
    }
    this.bushes.castShadow = true; this.bushes.receiveShadow = true; s.add(this.bushes);
    // trees
    const canopy = new THREE.IcosahedronGeometry(2.2, 0), trunk = new THREE.CylinderGeometry(0.3, 0.45, 2.6, 6); trunk.translate(0, 1.3, 0);
    const NT = 46;
    this.canopies = new THREE.InstancedMesh(canopy, new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), NT);
    this.trunks = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.9, flatShading: true }), NT);
    this.treeRnd = [];
    for (let i = 0; i < NT; i++) {
      const side = i % 2 ? 1 : -1, x = side * (14 + rnd() * 34), z = 4 + rnd() * 110, k = 0.8 + rnd() * 0.9, y = this.heightAt(x, z);
      q.setFromEuler(new THREE.Euler(0, rnd() * 6, 0));
      v.set(x, y, z); sc.set(k, k, k); m.compose(v, q, sc); this.trunks.setMatrixAt(i, m);
      v.set(x, y + 3.6 * k, z); sc.set(k, k * 1.1, k); m.compose(v, q, sc); this.canopies.setMatrixAt(i, m);
      this.treeRnd.push(rnd());
    }
    this.canopies.castShadow = true; this.trunks.castShadow = true; s.add(this.canopies, this.trunks);
    // soft clouds
    this.clouds = new THREE.Group();
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.25 });
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group();
      for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + rnd() * 2, 0), cm); b.position.set(j * 2.6 - 4, rnd() * 1.2, rnd() * 1.5); b.scale.y = 0.6; g.add(b); }
      g.position.set((rnd() - 0.5) * 120, 24 + rnd() * 14, 70 + rnd() * 60); g.userData.v = 0.4 + rnd() * 0.6;
      this.clouds.add(g);
    }
    s.add(this.clouds);
    // the player's hive (a straw skep on a cart)
    const hive = (this.hive = new THREE.Group());
    const straw = new THREE.MeshStandardMaterial({ color: 0xe9b04c, roughness: 0.7, flatShading: true });
    const straw2 = new THREE.MeshStandardMaterial({ color: 0xd99a35, roughness: 0.7, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const rr = 1.05 * Math.sqrt(Math.max(0.05, 1 - Math.pow(i / 6.2, 2)));
      const t = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.2, 8, 22), i % 2 ? straw2 : straw);
      t.rotation.x = Math.PI / 2; t.position.y = 0.42 + i * 0.3; t.castShadow = true; hive.add(t);
    }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), straw); knob.position.y = 2.25; knob.castShadow = true; hive.add(knob);
    const door = new THREE.Mesh(new THREE.CircleGeometry(0.34, 16, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x3a2210 }));
    door.position.set(0, 0.32, 1.1); hive.add(door);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x9a6236, roughness: 0.85, flatShading: true }));
    base.position.y = 0.15; base.castShadow = true; base.receiveShadow = true; hive.add(base);
    const honey = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffb21a, roughness: 0.15, metalness: 0.1, emissive: 0xff8800, emissiveIntensity: 0.25 }));
    honey.scale.set(1, 1.3, 1); honey.position.set(0.55, 1.1, 0.85); hive.add(honey);
    hive.position.set(0, 0, -0.6); hive.scale.setScalar(0.95);
    s.add(hive);
    this.hiveFlash = 0;
    // aim guide
    const dot = new THREE.CircleGeometry(0.12, 10); dot.rotateX(-Math.PI / 2);
    this.guide = new THREE.InstancedMesh(dot, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), 26);
    s.add(this.guide);
  }

  heightAt(x, z) {
    const ax = Math.abs(x);
    if (ax <= 9) return 0;
    return (Math.sin(x * 0.11) * Math.cos(z * 0.07) * 2.2 + Math.sin(z * 0.05 + x * 0.03) * 1.6 + 1.2) * Math.min(1, (ax - 9) / 10);
  }

  setPalette(i) {
    if (this.palette === i) return;
    this.palette = i;
    const P = PALETTES[i % PALETTES.length];
    this.scene.background = canvasTex(4, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, P.sky[0]); g.addColorStop(0.75, P.sky[1]); g.addColorStop(1, P.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    this.scene.fog = new THREE.Fog(P.fog, 55, 135);
    const pos = this.groundGeo.attributes.position, col = new Float32Array(pos.count * 3), a = C(P.g1), b = C(P.g2), rnd = mulberry(5);
    for (let i = 0; i < pos.count; i++) { tmpC.copy(a).lerp(b, rnd() * 0.8 + Math.max(0, Math.min(0.3, pos.getY(i) * 0.06))); col.set([tmpC.r, tmpC.g, tmpC.b], i * 3); }
    this.groundGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.laneMat.map = canvasTex(256, 1024, (c, w, h) => {
      c.fillStyle = P.lane; c.fillRect(0, 0, w, h);
      const R = 18, dx = R * Math.sqrt(3), rr = mulberry(3);
      for (let y = -R, row = 0; y < h + R; y += R * 1.5, row++) for (let x = row % 2 ? dx / 2 : 0; x < w + dx; x += dx) {
        c.beginPath(); for (let k = 0; k < 6; k++) { const an = Math.PI / 6 + (k * Math.PI) / 3; c.lineTo(x + Math.cos(an) * (R - 1.5), y + Math.sin(an) * (R - 1.5)); } c.closePath();
        c.fillStyle = `rgba(255,255,255,${0.12 + rr() * 0.14})`; c.fill(); c.strokeStyle = 'rgba(160,110,40,.18)'; c.lineWidth = 2; c.stroke();
      }
      const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(120,80,20,.22)'); g.addColorStop(0.12, 'rgba(0,0,0,0)'); g.addColorStop(0.88, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(120,80,20,.22)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    this.laneMat.map.wrapT = THREE.RepeatWrapping; this.laneMat.map.repeat.set(1, 3); this.laneMat.needsUpdate = true;
    this.railMat.color.setHex(P.rail);
    const rnd2 = mulberry(9);
    for (let k = 0; k < this.flowers.count; k++) this.flowers.setColorAt(k, C(P.flowers[Math.floor(this.flowerPos[k] * P.flowers.length)]));
    for (let k = 0; k < this.bushes.count; k++) this.bushes.setColorAt(k, C(P.leaf[Math.floor(this.bushRnd[k] * P.leaf.length)]));
    for (let k = 0; k < this.canopies.count; k++) this.canopies.setColorAt(k, C(P.leaf[Math.floor(this.treeRnd[k] * P.leaf.length)]).offsetHSL(0, 0, (rnd2() - 0.5) * 0.06));
    this.flowers.instanceColor.needsUpdate = this.bushes.instanceColor.needsUpdate = this.canopies.instanceColor.needsUpdate = true;
  }

  buildSwarm() {
    const s = this.scene;
    const beeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.0, emissive: 0x332200, emissiveIntensity: 0.25 });
    this.bees = new THREE.InstancedMesh(beeGeo(), beeMat, MAX_UNITS);
    this.bees.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.bees.setColorAt(0, C(0xffffff)); this.bees.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.bees.castShadow = true; this.bees.frustumCulled = false; this.bees.count = 0;
    const wingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false });
    this.wings = new THREE.InstancedMesh(wingGeo(), wingMat, MAX_UNITS); this.wings.frustumCulled = false; this.wings.count = 0; this.wings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const hMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, flatShading: true });
    this.hornets = new THREE.InstancedMesh(hornetGeo(), hMat, 600);
    this.hornets.setColorAt(0, C(0xffffff)); this.hornets.castShadow = true; this.hornets.frustumCulled = false; this.hornets.count = 0;
    this.hornets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.hWings = new THREE.InstancedMesh(wingGeo(1.5), wingMat, 600); this.hWings.frustumCulled = false; this.hWings.count = 0;
    s.add(this.bees, this.wings, this.hornets, this.hWings);
    // Royal Bee crowns
    this.crowns = [];
    const gold = new THREE.MeshStandardMaterial({ color: 0xffd23a, metalness: 0.6, roughness: 0.25, emissive: 0xaa6600, emissiveIntensity: 0.3 });
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.22, 10, 1, true), gold); g.add(ring);
      for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 5), gold); const a = (k / 5) * Math.PI * 2; sp.position.set(Math.cos(a) * 0.38, 0.22, Math.sin(a) * 0.38); g.add(sp); }
      const glow = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.position.y = -0.9; g.add(glow);
      g.visible = false; s.add(g); this.crowns.push(g);
    }
  }

  buildFx() {
    const s = this.scene;
    const N = (this.pN = 900);
    this.parts = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 0), new THREE.MeshStandardMaterial({ roughness: 0.5, flatShading: true, emissive: 0x222222 }), N);
    this.parts.setColorAt(0, C(0xffffff)); this.parts.frustumCulled = false; this.parts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.pd = new Float32Array(N * 9); // x y z vx vy vz life maxlife size
    this.pHead = 0; this.parts.count = N;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < N; i++) this.parts.setMatrixAt(i, zero);
    s.add(this.parts);
    this.rings = [];
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.08; m.visible = false; s.add(m); this.rings.push({ m, t: 1, dur: 1, r0: 1, r1: 3 });
    }
    // boss slam telegraph
    const tg = (this.tele = new THREE.Group());
    this.teleRing = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), new THREE.MeshBasicMaterial({ color: 0xff2e4d, transparent: true, opacity: 0.9, depthWrite: false }));
    this.teleFill = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: 0xff2e4d, transparent: true, opacity: 0.28, depthWrite: false }));
    for (const m of [this.teleRing, this.teleFill]) { m.rotation.x = -Math.PI / 2; tg.add(m); }
    tg.position.y = 0.07; tg.visible = false; s.add(tg);
  }

  burst(x, y, z, hex, n = 8, speed = 4, size = 1, life = 0.6, up = 3) {
    const d = this.pd, col = tmpC.setHex(hex);
    for (let k = 0; k < n; k++) {
      const i = this.pHead; this.pHead = (this.pHead + 1) % this.pN;
      const a = Math.random() * Math.PI * 2, sp = speed * (0.4 + Math.random() * 0.8);
      d.set([x, y, z, Math.cos(a) * sp, up * (0.5 + Math.random()), Math.sin(a) * sp, life * (0.7 + Math.random() * 0.6), life, size * (0.6 + Math.random() * 0.8)], i * 9);
      this.parts.setColorAt(i, col);
    }
    this.parts.instanceColor.needsUpdate = true;
  }
  ring(x, z, hex, r0, r1, dur = 0.5, opacity = 0.9) {
    const r = this.rings.find((q) => q.t >= q.dur) || this.rings[0];
    r.m.material.color.setHex(hex); r.m.position.x = -x; r.m.position.z = z; r.t = 0; r.dur = dur; r.r0 = r0; r.r1 = r1; r.op = opacity; r.m.visible = true;
  }
  shake(a) { this.shakeA = Math.max(this.shakeA, a); }

  clearLevel() {
    for (const o of this.levelObjs) { this.scene.remove(o); o.traverse?.((m) => { if (m.geometry && !m.userData.shared) m.geometry.dispose(); }); }
    this.levelObjs = []; this.gateObjs = []; this.wallObjs = []; this.sawObjs = []; this.nestObj = null; this.bossObj = null;
    this.tele.visible = false;
  }

  load(level, sim) {
    this.clearLevel();
    this.setPalette(level.world);
    const add = (o) => { this.scene.add(o); this.levelObjs.push(o); return o; };
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd45a, metalness: 0.45, roughness: 0.3 });
    const postGeo = new THREE.CylinderGeometry(0.13, 0.15, 2.3, 10), capGeo = new THREE.SphereGeometry(0.2, 12, 10);
    const shine = canvasTex(64, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,.35)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(0, 0, w, 6); c.fillRect(0, h - 5, w, 5); });
    for (const g of sim.gates) {
      const grp = new THREE.Group();
      for (const sx of [-1, 1]) {
        const p = new THREE.Mesh(postGeo, goldMat); p.position.set(sx * g.w / 2, 1.15, 0); p.castShadow = true; grp.add(p);
        const c = new THREE.Mesh(capGeo, goldMat); c.position.set(sx * g.w / 2, 2.36, 0); grp.add(c);
      }
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(g.w - 0.26, 1.9), new THREE.MeshBasicMaterial({ map: shine, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      panel.position.y = 1.15; panel.rotation.y = Math.PI; grp.add(panel);
      const lw = Math.min(g.w - 0.2, 3.4);
      const label = new THREE.Mesh(new THREE.PlaneGeometry(lw, lw / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }));
      label.position.set(0, 1.2, -0.04); label.rotation.y = Math.PI; grp.add(label);
      let bar = null;
      if (g.flip) { bar = new THREE.Mesh(new THREE.PlaneGeometry(g.w - 0.5, 0.14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })); bar.position.set(0, 0.36, -0.05); bar.rotation.y = Math.PI; grp.add(bar); }
      grp.rotation.x = 0.32;
      grp.position.set(-g.x, 0, g.z);
      add(grp);
      this.gateObjs.push({ g, grp, panel, label, bar, key: '', pulse: 0, gone: false });
    }
    for (const w of sim.walls) {
      const grp = new THREE.Group();
      const tex = canvasTex(256, 128, (c, W, H) => {
        c.fillStyle = '#f2b43a'; c.fillRect(0, 0, W, H);
        const R = 15, dx = R * Math.sqrt(3);
        for (let y = 0, row = 0; y < H + R; y += R * 1.5, row++) for (let x = row % 2 ? dx / 2 : 0; x < W + dx; x += dx) {
          c.beginPath(); for (let k = 0; k < 6; k++) { const an = Math.PI / 6 + (k * Math.PI) / 3; c.lineTo(x + Math.cos(an) * (R - 2), y + Math.sin(an) * (R - 2)); } c.closePath();
          const g2 = c.createRadialGradient(x - 3, y - 4, 1, x, y, R); g2.addColorStop(0, '#ffe08a'); g2.addColorStop(1, '#e09a22'); c.fillStyle = g2; c.fill(); c.strokeStyle = '#b8731a'; c.lineWidth = 2.5; c.stroke();
        }
      });
      tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(w.w / 3, 1);
      const box = new THREE.Mesh(new THREE.BoxGeometry(w.w, 1.6, 0.9), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, emissive: 0x442200, emissiveIntensity: 0.15 }));
      box.position.y = 0.8; box.castShadow = true; box.receiveShadow = true; grp.add(box);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex(String(w.hp), '#b8601a'), depthTest: false }));
      spr.scale.set(1.9, 0.8, 1); spr.position.y = 2.3; spr.renderOrder = 5; grp.add(spr);
      grp.position.set(-w.x, 0, w.z);
      add(grp);
      this.wallObjs.push({ w, grp, box, spr, shown: w.hp, gone: false, kick: 0 });
    }
    for (const sw of sim.saws) {
      const grp = new THREE.Group();
      const wood = new THREE.MeshStandardMaterial({ color: 0x7a4a2a, roughness: 0.7, flatShading: true });
      const thorn = new THREE.MeshStandardMaterial({ color: 0xc23a4a, roughness: 0.4, flatShading: true });
      const wheel = new THREE.Group();
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(sw.r * 0.78, 0.16, 8, 20), wood));
      wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 10).rotateX(Math.PI / 2), wood));
      for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.08, sw.r * 1.5, 0.08), wood); sp.rotation.z = (k * Math.PI) / 4; wheel.add(sp); }
      for (let k = 0; k < 12; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 5), thorn); const a = (k / 12) * Math.PI * 2; c.position.set(Math.cos(a) * sw.r * 0.98, Math.sin(a) * sw.r * 0.98, 0); c.rotation.z = a - Math.PI / 2; wheel.add(c); }
      wheel.traverse((m) => { if (m.isMesh) m.castShadow = true; });
      wheel.position.y = sw.r + 0.05; grp.add(wheel);
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(sw.r * 0.9, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.15, depthWrite: false }));
      shadow.position.y = 0.05; grp.add(shadow);
      add(grp);
      this.sawObjs.push({ sw, grp, wheel });
    }
    if (sim.nest) {
      const grp = new THREE.Group();
      const prof = [];
      for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push(new THREE.Vector2(Math.max(0.05, Math.sin(Math.PI * Math.pow(t, 0.85)) * 2.4 * (1 - t * 0.25)), t * 5.2)); }
      const ng = new THREE.LatheGeometry(prof, 16);
      colorize(ng, (p) => (Math.sin(p.y * 5) > 0.55 ? C(0x5a4a78) : C(0x8d7db0)));
      const nest = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }));
      nest.position.y = 0.6; nest.castShadow = true; nest.receiveShadow = true; grp.add(nest);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), new THREE.MeshBasicMaterial({ color: 0x1a1028 }));
      hole.position.set(0, 2.2, -2.15); hole.rotation.y = Math.PI; grp.add(hole);
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.9, 9), new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.9, flatShading: true }));
      stump.position.y = 0.45; stump.castShadow = true; grp.add(stump);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex(String(Math.ceil(sim.nest.hp))), depthTest: false }));
      spr.scale.set(3.2, 1.35, 1); spr.position.y = 7.1; spr.renderOrder = 6; grp.add(spr);
      grp.position.set(0, 0, L + 1.2);
      add(grp);
      this.nestObj = { grp, nest, spr, shown: Math.ceil(sim.nest.hp), kick: 0 };
    }
    if (sim.boss) this.bossObj = this.makeBoss(sim.boss, add, level.n === 35);
    this.lastAim = sim.aimX;
  }

  makeBoss(B, add, empress) {
    const grp = new THREE.Group(), body = new THREE.Group();
    const tint = B.e ? ENEMY_HEX[B.e] : 0x9b6cff;
    const mats = [];
    const M = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.4, flatShading: true, ...o }); mats.push(m); return m; };
    const abdG = new THREE.SphereGeometry(1, 16, 12); abdG.scale(0.95, 0.9, 1.45);
    colorize(abdG, (p) => (Math.sin((p.z + 2) * 4.2) > 0.2 ? C(0x24163a) : C(0xffffff)));
    const abd = new THREE.Mesh(abdG, M({ vertexColors: true, color: tint })); abd.position.set(0, 1.9, -1.1); abd.rotation.x = -0.35; body.add(abd);
    const tho = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), M({ color: 0x3b2a5c })); tho.position.set(0, 2.3, 0.4); body.add(tho);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), M({ color: tint })); head.position.set(0, 2.8, 1.25); body.add(head);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), M({ color: 0xff2650, roughness: 0.1, emissive: 0xaa0022, emissiveIntensity: 0.6 })); eye.scale.set(1, 1.25, 0.8); eye.position.set(sx * 0.36, 2.95, 1.75); body.add(eye);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.1, 4, 8), M({ color: 0x2a1c44 })); arm.position.set(sx * 0.9, 1.7, 0.9); arm.rotation.set(0.9, 0, sx * 0.5); body.add(arm);
      for (let k = 0; k < 2; k++) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 1.4, 4, 8), M({ color: 0x2a1c44 })); leg.position.set(sx * 0.8, 0.8, 0.2 - k * 0.8); leg.rotation.set(0, 0, sx * 0.55); body.add(leg); }
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.1, 5), M({ color: 0x1d1430 })); ant.position.set(sx * 0.3, 3.6, 1.6); ant.rotation.set(0.7, 0, sx * -0.3); body.add(ant);
    }
    const gold = M({ color: 0xffcf3a, metalness: 0.7, roughness: 0.25, emissive: 0x884400, emissiveIntensity: 0.3 });
    const crown = new THREE.Group();
    crown.add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.48, 0.32, 12, 1, true), gold));
    const nSp = empress ? 7 : 5;
    for (let k = 0; k < nSp; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 6), gold); const a = (k / nSp) * Math.PI * 2; sp.position.set(Math.cos(a) * 0.5, 0.34, Math.sin(a) * 0.5); crown.add(sp); }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), M({ color: 0x5ef0ff, emissive: 0x2299aa, emissiveIntensity: 0.6, roughness: 0.1 })); gem.position.set(0, 0.12, 0.55); crown.add(gem);
    crown.position.set(0, 3.55, 1.15); crown.rotation.x = -0.25; body.add(crown);
    const wm = new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const wings = [];
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(1.5, 18).scale(0.55, 1, 1), wm); w.position.set(sx * 0.9, 3.1, -0.2); w.rotation.set(-1.0, sx * 0.4, sx * 0.9); body.add(w); wings.push(w); }
    body.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    body.rotation.y = Math.PI; // face the player
    grp.add(body);
    const sc = empress ? 1.75 : 1.5; grp.scale.setScalar(sc);
    add(grp);
    return { grp, body, wings, mats, flash: 0, y: 0 };
  }

  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // keep the full lane in view on narrow phones and wide desktops alike
    const ar = w / h;
    this.camera.fov = ar < 0.5 ? 50 + (0.5 - ar) * 40 : ar > 0.75 ? 44 : 48;
    this.camera.updateProjectionMatrix();
  }

  toScreen(x, y, z) {
    const v = new THREE.Vector3(-x, y, z).project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * this.el.clientWidth, y: (-v.y * 0.5 + 0.5) * this.el.clientHeight, vis: v.z < 1 };
  }

  // ---- per-frame sync ----
  update(sim, dt, holding) {
    this.t += dt;
    const t = this.t;
    // camera
    const cam = this.camera;
    this.shakeA *= Math.exp(-dt * 7);
    const sh = this.shakeA;
    cam.position.set(this.camBase.x + (Math.random() - 0.5) * sh, this.camBase.y + (Math.random() - 0.5) * sh * 0.6, this.camBase.z);
    cam.lookAt(this.camLook.x + (Math.random() - 0.5) * sh * 0.3, this.camLook.y, this.camLook.z);
    for (const c of this.clouds.children) { c.position.x += c.userData.v * dt; if (c.position.x > 70) c.position.x = -70; }
    if (!sim) { this.renderer.render(this.scene, cam); return; }

    // hive follows aim
    this.lastAim += (sim.aimX - this.lastAim) * Math.min(1, dt * 18);
    const hv = this.hive;
    hv.position.x = -this.lastAim;
    const rec = Math.max(0, (sim.fireT / sim.fireEvery)) ;
    const squash = sim.firing && !sim.result ? 0.94 + 0.06 * rec : 1;
    hv.scale.set(0.95 * (2 - squash), 0.95 * squash, 0.95 * (2 - squash));
    hv.rotation.z = (sim.aimX - this.lastAim) * -0.15;
    this.hiveFlash *= Math.exp(-dt * 6);
    // aim guide
    const gm = new THREE.Matrix4();
    for (let i = 0; i < this.guide.count; i++) {
      const z = 2.2 + i * 1.45, k = holding ? 1 : 0.6, fade = 1 - i / this.guide.count;
      gm.makeScale(k * fade + 0.25, 1, k * fade + 0.25); gm.setPosition(-sim.aimX, 0.06, z + ((t * 6) % 1.45));
      this.guide.setMatrixAt(i, gm);
    }
    this.guide.instanceMatrix.needsUpdate = true;
    this.guide.material.opacity = holding ? 0.6 : 0.32;

    // bees
    const U = sim.units, bm = this.bees.instanceMatrix.array, wm = this.wings.instanceMatrix.array, bc = this.bees.instanceColor.array;
    let n = 0, cr = 0;
    for (let i = 0; i < U.length && n < MAX_UNITS; i++) {
      const u = U[i];
      if (u.champ) {
        if (cr < this.crowns.length) { const c = this.crowns[cr++]; c.visible = true; c.position.set(-u.x, 2.25 + Math.sin(t * 6) * 0.1, u.z); c.rotation.y = t * 2; }
      }
      const s = u.champ ? 3.4 : 1, y = (u.champ ? 1.1 : 0.55) + Math.sin(t * 13 + u.id * 1.7) * 0.07 * s;
      const o = n * 16;
      bm[o] = s; bm[o + 1] = 0; bm[o + 2] = 0; bm[o + 3] = 0; bm[o + 4] = 0; bm[o + 5] = s; bm[o + 6] = 0; bm[o + 7] = 0; bm[o + 8] = 0; bm[o + 9] = 0; bm[o + 10] = s; bm[o + 11] = 0; bm[o + 12] = -u.x; bm[o + 13] = y; bm[o + 14] = u.z; bm[o + 15] = 1;
      const fl = 0.35 + Math.abs(Math.sin(t * 38 + u.id)) * 0.75;
      wm[o] = s * fl; wm[o + 1] = 0; wm[o + 2] = 0; wm[o + 3] = 0; wm[o + 4] = 0; wm[o + 5] = s; wm[o + 6] = 0; wm[o + 7] = 0; wm[o + 8] = 0; wm[o + 9] = 0; wm[o + 10] = s; wm[o + 11] = 0; wm[o + 12] = -u.x; wm[o + 13] = y; wm[o + 14] = u.z; wm[o + 15] = 1;
      tmpC.setHex(u.champ ? 0xffe066 : ELEM_HEX[u.e]);
      bc[n * 3] = tmpC.r; bc[n * 3 + 1] = tmpC.g; bc[n * 3 + 2] = tmpC.b;
      n++;
    }
    for (let k = cr; k < this.crowns.length; k++) this.crowns[k].visible = false;
    this.bees.count = this.wings.count = n;
    this.bees.instanceMatrix.needsUpdate = this.wings.instanceMatrix.needsUpdate = this.bees.instanceColor.needsUpdate = true;

    // hornets
    const E = sim.enemies, hm = this.hornets.instanceMatrix.array, hw = this.hWings.instanceMatrix.array, hc = this.hornets.instanceColor.array;
    let m = 0;
    for (let i = 0; i < E.length && m < 600; i++) {
      const e = E[i], s = e.big ? 2.1 : 1.05, y = (e.big ? 1.3 : 0.9) + Math.sin(t * 7 + e.ph) * 0.12;
      const o = m * 16, a = Math.sin(e.ph) * 0.25, ca = Math.cos(a) * s, sa = Math.sin(a) * s;
      // facing -z (towards the hive) with a little bank
      hm[o] = -ca; hm[o + 1] = 0; hm[o + 2] = sa; hm[o + 3] = 0; hm[o + 4] = 0; hm[o + 5] = s; hm[o + 6] = 0; hm[o + 7] = 0; hm[o + 8] = -sa; hm[o + 9] = 0; hm[o + 10] = -ca; hm[o + 11] = 0; hm[o + 12] = -e.x; hm[o + 13] = y; hm[o + 14] = e.z; hm[o + 15] = 1;
      const fl = 0.3 + Math.abs(Math.sin(t * 30 + e.ph * 3)) * 0.8;
      hw[o] = -ca * fl; hw[o + 1] = 0; hw[o + 2] = sa * fl; hw[o + 3] = 0; hw[o + 4] = 0; hw[o + 5] = s; hw[o + 6] = 0; hw[o + 7] = 0; hw[o + 8] = -sa; hw[o + 9] = 0; hw[o + 10] = -ca; hw[o + 11] = 0; hw[o + 12] = -e.x; hw[o + 13] = y + 0.1; hw[o + 14] = e.z; hw[o + 15] = 1;
      tmpC.setHex(ENEMY_HEX[e.e]);
      if (e.hp < e.maxhp) tmpC.lerp(C(0xffffff), 0.35);
      hc[m * 3] = tmpC.r; hc[m * 3 + 1] = tmpC.g; hc[m * 3 + 2] = tmpC.b;
      m++;
    }
    this.hornets.count = this.hWings.count = m;
    this.hornets.instanceMatrix.needsUpdate = this.hWings.instanceMatrix.needsUpdate = this.hornets.instanceColor.needsUpdate = true;

    // gates
    for (const go of this.gateObjs) {
      const g = go.g;
      if (g.broken && !go.gone) { go.gone = true; this.burst(g.x, 1.2, g.z, 0xff4058, 24, 6, 1.4, 0.8); go.dieT = 0; }
      if (go.gone) { go.dieT += dt; const k = Math.max(0, 1 - go.dieT / 0.35); go.grp.scale.setScalar(k * k * (1 + go.dieT)); if (k <= 0) go.grp.visible = false; continue; }
      const gx = gateX(g, sim.t), op = gateOp(g, sim.t);
      go.grp.position.x = -gx;
      const lab = g.op === 'sub' ? `−${g.left}` : gateLabel(op);
      const trap = isTrap(op), el = op.op === 'elem';
      const key = lab + (trap ? 't' : el ? 'e' + op.e : 'g');
      if (key !== go.key) {
        go.key = key;
        const color = el ? ELEM_HEX[op.e] : trap ? 0xff2d55 : 0x1593ff;
        go.panel.material.color.setHex(color);
        go.label.material.map = labelTex(lab, el ? ELEM_CSS[op.e].replace('#', '#') : trap ? '#9b1027' : '#0b5aa8', el ? 104 : 150);
        if (el) go.label.material.map = labelTex(lab, ['#7a4a00', '#8a1d00', '#0a5f8a', '#1f7a1f'][op.e], 104);
        go.label.material.needsUpdate = true;
        if (go.pulse === 0 && g.flip) go.pulse = 0.25;
      }
      if (go.bar) { const per = g.flip.period, ph = ((sim.t + (g.flip.offset || 0)) % per) / per; go.bar.scale.x = Math.max(0.02, 1 - ph); go.bar.material.color.setHex(trap ? 0xffd0d6 : 0xd8fff0); }
      go.pulse = Math.max(0, go.pulse - dt);
      const pk = go.pulse > 0 ? 1 + Math.sin((go.pulse / 0.25) * Math.PI) * 0.1 : 1;
      go.grp.scale.set(pk, pk, pk);
      go.panel.material.opacity = 0.72 + (go.pulse > 0 ? 0.2 : 0);
    }
    // walls
    for (const wo of this.wallObjs) {
      const w = wo.w;
      if (wo.gone) continue;
      if (w.hp <= 0) {
        wo.gone = true;
        for (let k = 0; k < 6; k++) this.burst(w.x + (Math.random() - 0.5) * w.w, 0.9, w.z, 0xf2b43a, 10, 7, 2.2, 0.9, 5);
        this.shake(0.6); wo.dieT = 0;
        const grp = wo.grp; const t0 = performance.now();
        const anim = () => { const k = Math.min(1, (performance.now() - t0) / 260); grp.scale.set(1 + k * 0.3, Math.max(0.001, 1 - k), 1 + k * 0.3); if (k < 1) requestAnimationFrame(anim); else grp.visible = false; };
        anim();
        continue;
      }
      const shown = Math.ceil(w.hp);
      if (shown !== wo.shown && (this.t - (wo.lt || 0) > 0.08)) { wo.shown = shown; wo.lt = this.t; wo.spr.material.map?.dispose(); wo.spr.material.map = badgeTex(String(shown), '#b8601a'); wo.spr.material.needsUpdate = true; wo.kick = 0.15; }
      wo.kick = Math.max(0, wo.kick - dt);
      wo.box.position.z = Math.sin(wo.kick * 60) * wo.kick * 0.6;
    }
    // saws
    for (const so of this.sawObjs) { const p = sawPos(so.sw, sim.t); so.grp.position.set(-p.x, 0, p.z); so.wheel.rotation.z = sim.t * 9; }
    // nest
    if (this.nestObj && sim.nest) {
      const no = this.nestObj, shown = Math.ceil(sim.nest.hp);
      if (shown !== no.shown && this.t - (no.lt || 0) > 0.07) { no.shown = shown; no.lt = this.t; no.spr.material.map?.dispose(); no.spr.material.map = badgeTex(String(shown)); no.spr.material.needsUpdate = true; }
      no.kick = Math.max(0, no.kick - dt * 3);
      const k = 1 + no.kick * 0.12;
      no.nest.scale.set(k, 1 - no.kick * 0.08, k);
      if (sim.nest.hp <= 0 && no.grp.visible && !no.dying) {
        no.dying = true;
        for (let i = 0; i < 8; i++) this.burst((Math.random() - 0.5) * 3, 1 + Math.random() * 5, L + 1.2, i % 2 ? 0x8d7db0 : 0xffd24a, 14, 9, 2.4, 1.2, 7);
        this.ring(0, L + 1.2, 0xffe27a, 1, 10, 0.9);
        this.shake(1.2);
        const t0 = performance.now(), grp = no.grp;
        const anim = () => { const q = Math.min(1, (performance.now() - t0) / 700); const e = q * q; grp.scale.set(1 + e * 0.4, Math.max(0.001, 1 - e), 1 + e * 0.4); grp.position.y = -e * 1.5; if (q < 1) requestAnimationFrame(anim); else grp.visible = false; };
        anim();
      }
    }
    // boss
    const B = sim.boss, bo = this.bossObj;
    if (B && bo) {
      bo.grp.position.x = -B.x; bo.grp.position.z = B.z;
      let ty = 0;
      if (B.slam) { const p = 1 - B.slam.t / B.slam.T; ty = Math.sin(Math.min(1, p * 1.15) * Math.PI * 0.5) * 2.2; }
      bo.y += (ty - bo.y) * Math.min(1, dt * (ty < bo.y ? 30 : 8));
      bo.body.position.y = bo.y + Math.sin(t * 3) * 0.12;
      bo.body.rotation.z = Math.sin(t * 1.7) * 0.05;
      for (let k = 0; k < 2; k++) bo.wings[k].rotation.z = (k ? -1 : 1) * (0.9 + Math.sin(t * 26) * 0.35);
      bo.flash = Math.max(0, bo.flash - dt * 4);
      for (const mt of bo.mats) if (mt.userData.e0 === undefined) { mt.userData.e0 = mt.emissive.getHex(); mt.userData.ei = mt.emissiveIntensity; }
      for (const mt of bo.mats) { if (bo.flash > 0) { mt.emissive.setHex(0xffffff); mt.emissiveIntensity = bo.flash * 0.35; } else { mt.emissive.setHex(mt.userData.e0); mt.emissiveIntensity = mt.userData.ei; } }
      if (B.slam) {
        const p = 1 - B.slam.t / B.slam.T;
        this.tele.visible = true; this.tele.position.set(-B.slam.x, 0.07, B.slam.z);
        this.teleRing.scale.setScalar(B.radius); this.teleFill.scale.setScalar(Math.max(0.01, B.radius * p));
        this.teleRing.material.opacity = 0.55 + Math.sin(t * 30) * 0.35;
      } else this.tele.visible = false;
      if (B.hp <= 0 && !bo.dying) {
        bo.dying = true; this.tele.visible = false;
        for (let i = 0; i < 10; i++) this.burst(-B.x * 0 + B.x + (Math.random() - 0.5) * 3, 1 + Math.random() * 3.5, B.z, i % 2 ? 0xffd24a : 0x9b6cff, 16, 10, 2.6, 1.3, 8);
        this.ring(B.x, B.z, 0xffe27a, 1, 12, 1);
        this.shake(1.6);
        const t0 = performance.now(), grp = bo.grp;
        const anim = () => { const q = Math.min(1, (performance.now() - t0) / 800); grp.rotation.z = q * 1.2; grp.position.y = -q * q * 4; grp.scale.multiplyScalar(0.985); if (q < 1) requestAnimationFrame(anim); else grp.visible = false; };
        anim();
      }
    }
    // particles
    const d = this.pd, pm = this.parts.instanceMatrix.array;
    for (let i = 0; i < this.pN; i++) {
      const o = i * 9;
      if (d[o + 6] <= 0) { if (pm[i * 16] !== 0) { pm[i * 16] = pm[i * 16 + 5] = pm[i * 16 + 10] = 0; } continue; }
      d[o + 6] -= dt; d[o + 4] -= 14 * dt;
      d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
      if (d[o + 1] < 0.08) { d[o + 1] = 0.08; d[o + 4] *= -0.35; d[o + 3] *= 0.7; d[o + 5] *= 0.7; }
      const k = Math.max(0, d[o + 6] / d[o + 7]), s = d[o + 8] * (k < 0.3 ? k / 0.3 : 1);
      const q = i * 16;
      pm[q] = s; pm[q + 1] = 0; pm[q + 2] = 0; pm[q + 4] = 0; pm[q + 5] = s; pm[q + 6] = 0; pm[q + 8] = 0; pm[q + 9] = 0; pm[q + 10] = s; pm[q + 12] = -d[o]; pm[q + 13] = d[o + 1]; pm[q + 14] = d[o + 2]; pm[q + 15] = 1;
    }
    this.parts.instanceMatrix.needsUpdate = true;
    for (const r of this.rings) {
      if (r.t >= r.dur) { r.m.visible = false; continue; }
      r.t += dt; const k = Math.min(1, r.t / r.dur), e = 1 - Math.pow(1 - k, 3);
      r.m.scale.setScalar(r.r0 + (r.r1 - r.r0) * e); r.m.material.opacity = (1 - k) * r.op;
    }
    this.renderer.render(this.scene, cam);
  }

  // effects from sim events
  fx(sim, events, hooks) {
    for (const e of events) {
      switch (e.type) {
        case 'gate': { const go = this.gateObjs[e.g]; if (go && go.pulse <= 0.05) go.pulse = 0.25; break; }
        case 'trap': this.burst(e.x, 0.6, e.z, 0xff4058, 3, 2.5, 0.8, 0.4); break;
        case 'kill': this.burst(e.x, e.big ? 1.2 : 0.9, e.z, e.m > 1 ? ELEM_HEX[sim.units.length ? 0 : 0] : ENEMY_HEX[e.e], e.big ? 18 : 5, e.big ? 6 : 3.4, e.big ? 1.6 : 0.9, 0.55); if (e.big) this.shake(0.25); break;
        case 'hit': if (Math.random() < 0.3) this.burst(e.x, 0.9, e.z, 0xffffff, 2, 2, 0.6, 0.3); break;
        case 'saw': this.burst(e.x, 0.6, e.z, 0xffc61a, 4, 3, 0.8, 0.45); break;
        case 'wallHit': if (Math.random() < 0.35) this.burst(e.x, 1.0, e.z - 0.5, 0xf2b43a, 2, 2.6, 0.9, 0.5); break;
        case 'nestHit': if (this.nestObj) { this.nestObj.kick = Math.min(1, this.nestObj.kick + (e.champ ? 1 : 0.12)); if (Math.random() < 0.35 || e.champ) this.burst(e.x, 1.5 + Math.random() * 3, L - 1, 0xffd24a, e.champ ? 30 : 3, e.champ ? 8 : 3, e.champ ? 2 : 0.9, 0.6); } if (e.champ) { this.shake(1); this.ring(e.x, L - 1, 0xffe27a, 1, 7, 0.6); } break;
        case 'bossHit': if (this.bossObj) { this.bossObj.flash = Math.min(e.champ ? 1 : 0.6, this.bossObj.flash + (e.champ ? 1 : 0.05)); if (Math.random() < 0.35 || e.champ) this.burst(e.x, 1.6 + Math.random() * 2, e.z, e.m > 1 ? 0xfff27a : 0xffd24a, e.champ ? 30 : 3, e.champ ? 9 : 3, e.champ ? 2 : 1, 0.6); if (e.champ) { this.shake(1.1); this.ring(e.x, e.z, 0xffe27a, 1, 7, 0.6); } } break;
        case 'slam': this.ring(e.x, e.z, 0xffffff, 0.5, (sim.boss?.radius || 3) * 1.6, 0.6); this.ring(e.x, e.z, 0xff9a3c, 0.5, (sim.boss?.radius || 3) * 1.1, 0.45); for (let k = 0; k < 4; k++) this.burst(e.x + (Math.random() - 0.5) * 3, 0.3, e.z + (Math.random() - 0.5) * 3, 0xc9a36a, 8, 7, 1.6, 0.8, 4); this.shake(1.4); break;
        case 'champ': this.ring(e.x, e.z + 1, 0xffe27a, 0.5, 4, 0.5); this.burst(e.x, 1.5, e.z + 0.5, 0xffe066, 24, 6, 1.4, 0.7, 5); this.shake(0.4); break;
        case 'hiveHit': this.hiveFlash = 1; this.burst(e.x, 1.2, 0.6, 0xff4058, 10, 4, 1, 0.6); this.shake(0.45); break;
        case 'wallBreak': case 'gateBreak': break;
      }
      hooks && hooks(e);
    }
  }
}

function mulberry(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export { ELEM_CSS, NONE, ELEM_NAMES };
