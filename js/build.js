// Static geometry builder: collects many small parts, gives them world-scale
// texture coordinates, and merges them into one mesh per material (fast on phones).
// Also owns the collision boxes the player and cars bump into.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { T } from './tex.js';

// ---------- materials ----------
const SPEC = {
  grass: { map: 'grass', s: 6, r: 1 },
  asphalt: { map: 'asphalt', s: 8, r: .95 },
  sidewalk: { map: 'sidewalk', s: 3, r: .9 },
  sand: { map: 'sand', s: 6, r: 1 },
  brick: { map: 'brick', s: 2.4, r: .9 },
  siding: { map: 'siding', s: 2.2, r: .8 },
  plaster: { map: 'plaster', s: 3, r: .9 },
  roof: { map: 'roof', s: 2.2, r: .85 },
  wood: { map: 'wood', s: 1.6, r: .7 },
  tile: { map: 'tile', s: 1.2, r: .3 },
  carpet: { map: 'carpet', s: 1, r: 1 },
  fabric: { map: 'fabric', s: .8, r: 1 },
  paint: { r: .8 },
  plastic: { r: .45 },
  metal: { r: .35, m: .8 },
  chrome: { r: .15, m: 1 },
  glass: { r: .05, m: .1, opacity: .35 },
  win: { r: .08, m: .7 },
  glow: { r: .5, emissive: true },
  water: { r: .05, m: .1, opacity: .75 },
};
const mats = new Map();
export function mat(key) {
  if (mats.has(key)) return mats.get(key);
  const [name, color = '#ffffff'] = key.split('|');
  const s = SPEC[name] || SPEC.paint;
  const m = new THREE.MeshStandardMaterial({
    color, roughness: s.r ?? .8, metalness: s.m ?? 0,
    map: s.map ? T[s.map] : null,
    transparent: !!s.opacity, opacity: s.opacity ?? 1,
    depthWrite: !s.opacity,
  });
  if (s.emissive) { m.emissive = new THREE.Color(color); m.emissiveIntensity = .9; }
  if (name === 'water') { m.normalMap = T.waterN; m.normalScale.set(.4, .4); }
  m.userData.uvScale = s.s || 1;
  mats.set(key, m);
  return m;
}

// ---------- collision world ----------
const CELL = 4;
const grid = new Map();
let stamp = 0;
export const colliders = [];
const ck = (i, j) => i * 100003 + j;
export function addCollider(b) {
  b.id = colliders.length; b.s = 0; colliders.push(b);
  for (let i = Math.floor(b.x0 / CELL); i <= Math.floor(b.x1 / CELL); i++)
    for (let j = Math.floor(b.z0 / CELL); j <= Math.floor(b.z1 / CELL); j++) {
      const k = ck(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b);
    }
  return b;
}
export function query(x0, x1, z0, z1) {
  stamp++; const out = [];
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
    for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const a = grid.get(ck(i, j)); if (!a) continue;
      for (const b of a) if (b.s !== stamp && !b.off) { b.s = stamp; out.push(b); }
    }
  return out;
}

// ---------- world-space UVs ----------
function worldUV(g, scale) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else if (ax >= az) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv.setXY(i, u / scale, v / scale);
  }
}

const tmpM = new THREE.Matrix4();
export class Builder {
  constructor() { this.b = new Map(); }
  add(geo, key, { world = true, shadow = true } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (world && g.attributes.uv) worldUV(g, mat(key).userData.uvScale);
    const k = key + (shadow ? '' : '~ns');
    if (!this.b.has(k)) this.b.set(k, []);
    this.b.get(k).push(g);
    return g;
  }
  // box with its BOTTOM at y. ry rotates around Y. col: make it solid.
  box(w, h, d, key, x, y, z, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(0, h / 2, 0);
    if (o.ry) g.rotateY(o.ry);
    g.translate(x, y, z);
    this.add(g, key, o);
    if (o.col !== false) {
      const swap = o.ry && Math.abs(Math.sin(o.ry)) > .7;
      const hw = (swap ? d : w) / 2, hd = (swap ? w : d) / 2;
      addCollider({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, y0: y, y1: y + h, kind: o.kind });
    }
    return g;
  }
  cyl(rt, rb, h, key, x, y, z, o = {}) {
    const g = new THREE.CylinderGeometry(rt, rb, h, o.seg || 12);
    g.translate(0, h / 2, 0);
    if (o.rx) g.rotateX(o.rx);
    if (o.rz) g.rotateZ(o.rz);
    g.translate(x, y, z);
    this.add(g, key, { world: false, ...o });
    if (o.col) { const r = Math.max(rt, rb); addCollider({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0: y, y1: y + h }); }
    return g;
  }
  sphere(r, key, x, y, z, o = {}) {
    const g = new THREE.SphereGeometry(r, o.seg || 12, (o.seg || 12) * .7 | 0);
    if (o.sy) g.scale(1, o.sy, 1);
    g.translate(x, y, z);
    return this.add(g, key, { world: false, ...o });
  }
  geo(g, key, matrix, o = {}) { if (matrix) g.applyMatrix4(matrix); return this.add(g, key, o); }
  build(parent) {
    const group = new THREE.Group();
    for (const [k, list] of this.b) {
      const [key, ns] = k.split('~');
      const merged = mergeGeometries(list.map(g => { const c = g.clone(); for (const a of Object.keys(c.attributes)) if (!['position', 'normal', 'uv'].includes(a)) c.deleteAttribute(a); return c; }));
      if (!merged) continue;
      merged.computeBoundingSphere();
      const m = new THREE.Mesh(merged, mat(key));
      m.castShadow = !ns && !mat(key).transparent; m.receiveShadow = true;
      if (mat(key).transparent) m.renderOrder = 2;
      group.add(m);
    }
    this.b.clear();
    (this.extra || []).forEach(m => group.add(m)); this.extra = [];
    if (parent) parent.add(group);
    return group;
  }
}

// Wall along X or Z with rectangular openings (doors/windows).
// axis 'x': runs from a to b along x at fixed z=c. axis 'z': along z at fixed x=c.
// openings: [{at: center along wall, w, y0, y1, glass}]
export function wall(B, axis, a, b, c, y, h, t, key, openings = [], keyIn, outSign = 1) {
  const len = b - a;
  const ops = openings.map(o => ({ ...o, s: o.at - o.w / 2 - a, e: o.at + o.w / 2 - a })).sort((p, q) => p.s - q.s);
  const seg = (s, e, y0, y1) => {
    if (e - s < .01 || y1 - y0 < .01) return;
    const mid = a + (s + e) / 2, L = e - s;
    if (keyIn) {
      // two-sided: outside material on one face, inside on the other
      const off = t / 4 * outSign;
      if (axis === 'x') { B.box(L, y1 - y0, t / 2, key, mid, y + y0, c + off, { kind: 'wall' }); B.box(L, y1 - y0, t / 2, keyIn, mid, y + y0, c - off, { col: false }); }
      else { B.box(t / 2, y1 - y0, L, key, c + off, y + y0, mid, { kind: 'wall' }); B.box(t / 2, y1 - y0, L, keyIn, c - off, y + y0, mid, { col: false }); }
    } else {
      if (axis === 'x') B.box(L, y1 - y0, t, key, mid, y + y0, c, { kind: 'wall' });
      else B.box(t, y1 - y0, L, key, c, y + y0, mid, { kind: 'wall' });
    }
  };
  let cur = 0;
  for (const o of ops) {
    seg(cur, o.s, 0, h);
    seg(o.s, o.e, 0, o.y0);
    seg(o.s, o.e, o.y1, h);
    if (o.glass) {
      const mid = a + (o.s + o.e) / 2, L = o.e - o.s;
      if (axis === 'x') { B.box(L, o.y1 - o.y0, .05, 'glass|#bfe3ff', mid, y + o.y0, c, { kind: 'glass' }); B.box(L + .16, .1, t + .12, 'paint|#ffffff', mid, y + o.y0 - .1, c, { col: false }); B.box(.06, o.y1 - o.y0, t + .04, 'paint|#ffffff', mid, y + o.y0, c, { col: false }); }
      else { B.box(.05, o.y1 - o.y0, L, 'glass|#bfe3ff', c, y + o.y0, mid, { kind: 'glass' }); B.box(t + .12, .1, L + .16, 'paint|#ffffff', c, y + o.y0 - .1, mid, { col: false }); B.box(t + .04, o.y1 - o.y0, .06, 'paint|#ffffff', c, y + o.y0, mid, { col: false }); }
    }
    cur = o.e;
  }
  seg(cur, len, 0, h);
}
