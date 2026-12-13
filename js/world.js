// The town: ground, roads, sidewalks, public buildings, park, pool, beach, sea, trees, sky.
import * as THREE from 'three';
import { Builder, mat, addCollider, query } from './build.js';
import { buildHouse, X } from './house.js';
import { buildPublic, buildings, noTrees } from './pub.js';
import { textTexture } from './tex.js';

export const SEA_X = 142.5;
export const POOL = { x0: -92, x1: -68, z0: -34, z1: -16 };
export const places = [];
export let poolWater = null;
export const houses = [];
export const lampSpots = [];
let scene;

function sign(text, bg, x, y, z, ry, w = 8, h = 2) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTexture(text, bg), transparent: true, roughness: .6 }));
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
}

// ---------- sky ----------
function sky() {
  const g = new THREE.SphereGeometry(450, 32, 16);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#3d8be0') }, mid: { value: new THREE.Color('#9fd3ff') }, bot: { value: new THREE.Color('#e8f4ff') } },
    vertexShader: 'varying vec3 vp; void main(){ vp = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top,mid,bot; varying vec3 vp; void main(){ float h = normalize(vp).y; vec3 c = h>0.? mix(mid,top,pow(h,.6)) : mix(mid,bot,min(1.,-h*4.)); gl_FragColor = vec4(c,1.); }',
  });
  const s = new THREE.Mesh(g, m); s.renderOrder = -1; scene.add(s);
  // clouds
  const B = new Builder();
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = 180 + (i * 37) % 120, cx = Math.cos(a) * r + 60, cz = Math.sin(a) * r, cy = 70 + (i * 13) % 30;
    for (let j = 0; j < 5; j++) B.sphere(8 + (j * 7 + i) % 6, 'paint|#ffffff', cx + j * 7 - 14, cy + (j % 2) * 3, cz + (j * 5 % 7) - 3, { sy: .45, shadow: false, seg: 8 });
  }
  const c = B.build(scene); c.children.forEach(m => { m.castShadow = m.receiveShadow = false; m.material = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: .92 }); });
  s.userData.clouds = c;
  return s;
}

// ---------- ground, roads, sidewalks ----------
function ground(B) {
  // grass with a hole where the pool is (shape y = -world z)
  const sh = new THREE.Shape([[-176, -120], [116, -120], [116, 120], [-176, 120]].map(([x, y]) => new THREE.Vector2(x, y)));
  sh.holes.push(new THREE.Path([[POOL.x0, -POOL.z1], [POOL.x0, -POOL.z0], [POOL.x1, -POOL.z0], [POOL.x1, -POOL.z1]].map(([x, y]) => new THREE.Vector2(x, y))));
  const gg = new THREE.ShapeGeometry(sh); gg.rotateX(-Math.PI / 2);
  const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 6, uv.getY(i) / 6);
  const g = new THREE.Mesh(gg, mat('grass|#ffffff')); g.receiveShadow = true;
  scene.add(g);
  // sand + sea
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(27.5, 240), mat('sand|#ffffff')); sand.rotation.x = -Math.PI / 2; sand.position.set(128.75, .01, 0); sand.receiveShadow = true;
  const su = sand.geometry.attributes.uv; for (let i = 0; i < su.count; i++) su.setXY(i, su.getX(i) * 27.5 / 6, su.getY(i) * 240 / 6);
  scene.add(sand);
  const seaFloor = new THREE.Mesh(new THREE.PlaneGeometry(300, 400), mat('sand|#c9b88a')); seaFloor.rotation.x = -Math.PI / 2; seaFloor.position.set(SEA_X + 150, -2.5, 0); scene.add(seaFloor);
  const wm = new THREE.MeshStandardMaterial({ color: '#2a9fd6', roughness: .08, metalness: .1, transparent: true, opacity: .82, normalMap: mat('water').normalMap, normalScale: new THREE.Vector2(.5, .5) });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(300, 400), wm); sea.rotation.x = -Math.PI / 2; sea.position.set(SEA_X + 150, -.25, 0);
  wm.normalMap = wm.normalMap.clone(); wm.normalMap.repeat.set(30, 40); wm.normalMap.needsUpdate = true;
  scene.add(sea);
  // slope from beach into sea
  const g2 = new THREE.PlaneGeometry(6, 240); g2.rotateX(-Math.PI / 2); g2.rotateZ(-.42); g2.translate(SEA_X + 2.6, -1.25, 0);
  B.add(g2, 'sand|#e8d39d');
  // distant hills hide the edge of the world
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2; if (Math.cos(a) > .55) continue;
    B.sphere(40 + (i * 17) % 25, 'grass|#5b8f45', -10 + Math.cos(a) * 230, -18, Math.sin(a) * 175, { sy: .7, seg: 10, shadow: false });
  }
  return sea;
}

const ROADS = [ // [x0,x1,z0,z1]
  [-119.5, 142, -4.5, 4.5], [-119.5, 114.5, -54.5, -45.5], [-119.5, 114.5, 45.5, 54.5],
  [-119.5, -110.5, -54.5, 54.5], [105.5, 114.5, -54.5, 54.5], [-4.5, 4.5, -45.5, 45.5],
];
function cut(a, b, holes) {
  let segs = [[a, b]];
  for (const [h0, h1] of holes) segs = segs.flatMap(([p, q]) => (h1 <= p || h0 >= q) ? [[p, q]] : [[p, h0], [h1, q]].filter(([u, v]) => v - u > .1));
  return segs;
}
export const onRoad = (x, z, pad = 0) => ROADS.some(r => x > r[0] - pad && x < r[1] + pad && z > r[2] - pad && z < r[3] + pad);
function roads(B) {
  for (const [x0, x1, z0, z1] of ROADS) {
    B.box(x1 - x0, .04, z1 - z0, 'asphalt|#ffffff', (x0 + x1) / 2, 0, (z0 + z1) / 2, { col: false, shadow: false });
    // sidewalks with curbs on both long sides, cut where another road crosses
    const alongX = x1 - x0 > z1 - z0;
    for (const s of [-1, 1]) {
      if (alongX) {
        const z = s < 0 ? z0 - 1.5 : z1 + 1.5;
        for (const [a, b] of cut(x0 - 3, x1 + 3, ROADS.filter(r => z > r[2] && z < r[3]).map(r => [r[0], r[1]])))
          B.box(b - a, .14, 3, 'sidewalk|#ffffff', (a + b) / 2, 0, z, { kind: 'curb' });
      } else {
        const x = s < 0 ? x0 - 1.5 : x1 + 1.5;
        for (const [a, b] of cut(z0 - 3, z1 + 3, ROADS.filter(r => x > r[0] && x < r[1]).map(r => [r[2], r[3]])))
          B.box(3, .14, b - a, 'sidewalk|#ffffff', x, 0, (a + b) / 2, { kind: 'curb' });
      }
    }
    // centre line (dashed) and edge lines
    if (alongX) {
      for (let x = x0 + 2; x < x1 - 2; x += 6) if (![-115, 0, 110].some(c => Math.abs(x - c) < 7)) B.box(3, .01, .18, 'paint|#f5c400', x, .04, (z0 + z1) / 2, { col: false, shadow: false });
      for (const s of [z0 + .4, z1 - .4]) B.box(x1 - x0, .01, .14, 'paint|#ffffff', (x0 + x1) / 2, .04, s, { col: false, shadow: false });
    } else {
      for (let z = z0 + 2; z < z1 - 2; z += 6) if (Math.abs(z) > 6 && Math.abs(Math.abs(z) - 50) > 6) B.box(.18, .01, 3, 'paint|#f5c400', (x0 + x1) / 2, .04, z, { col: false, shadow: false });
    }
  }
  // crosswalks at the crossings
  for (const [cx, cz] of [[0, 0], [0, -50], [0, 50], [-115, 0], [110, 0], [-115, 50], [-115, -50], [110, 50], [110, -50]])
    for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) B.box(.6, .01, 2.4, 'paint|#ffffff', cx + i * 1.1, .045, cz + s * 7, { col: false, shadow: false });
}

// ---------- street lights, benches, bins ----------
function lamp(B, x, z, ry = 0) {
  B.cyl(.09, .12, 5.2, 'metal|#3a3d44', x, 0, z, { col: true });
  const L = new X(B, x, z, ry);
  L.box(.08, .08, 1.2, 'metal|#3a3d44', 0, 5.1, .55, { col: false });
  L.box(.4, .16, .6, 'metal|#3a3d44', 0, 4.95, 1.1, { col: false });
  L.box(.3, .04, .5, 'glow|#fff6d8', 0, 4.93, 1.1, { col: false });
  const [lx, lz] = L.pt(0, 1.1); lampSpots.push({ x: lx, z: lz, y: 4.9 });
}
function bench(B, x, z, ry = 0) {
  const L = new X(B, x, z, ry);
  L.box(1.8, .06, .45, 'wood|#a0703f', 0, .45, 0); L.box(1.8, .4, .06, 'wood|#a0703f', 0, .55, -.22, { col: false });
  for (const s of [-.8, .8]) L.box(.06, .45, .45, 'metal|#333', s, 0, 0, { col: false });
}

// ---------- trees (instanced = fast) ----------
const trees = [], palms = [];
function treeAt(x, z, kind = 'tree') {
  if (onRoad(x, z, 4.5)) return;
  if (kind === 'tree' && x > 115) return;
  if (x > POOL.x0 - 5 && x < POOL.x1 + 5 && z > POOL.z0 - 5 && z < POOL.z1 + 5) return;
  if (Math.hypot(x + 80, z - 26) < 9.5) return;
  if (places.some(p => Math.hypot(x - p.door.x, z - p.door.z) < 8)) return;
  if (houses.some(h => x > h.box.x0 - 10 && x < h.box.x1 + 10 && z > h.box.z0 - 10 && z < h.box.z1 + 10) || houses.some(h => Math.hypot(x - h.spawn.x, z - h.spawn.z) < 9)) return;
  if (buildings.some(b => x > b.box.x0 - 4 && x < b.box.x1 + 4 && z > b.box.z0 - 4 && z < b.box.z1 + 4) || noTrees.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) return;
  if (query(x - 1.5, x + 1.5, z - 1.5, z + 1.5).length) return;
  (kind === 'palm' ? palms : trees).push([x, z, .8 + ((x * 13 + z * 7) % 10 + 10) % 10 * .05]);
  addCollider({ x0: x - .3, x1: x + .3, z0: z - .3, z1: z + .3, y0: 0, y1: 4 });
}
function plantTrees() {
  const tm = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  const mk = (geo, material, list, fn) => { const im = new THREE.InstancedMesh(geo, material, list.length); list.forEach((t, i) => { fn(t, i); im.setMatrixAt(i, tm); }); im.castShadow = true; im.receiveShadow = true; scene.add(im); return im; };
  const trunk = new THREE.CylinderGeometry(.18, .28, 3, 7); trunk.translate(0, 1.5, 0);
  const leaves = [];
  [[0, 3.6, 0, 1.6], [.8, 3.1, .3, 1.1], [-.7, 3.2, -.2, 1.15], [.1, 4.4, -.3, 1.1], [-.2, 3.0, .8, 1]].forEach(([x, y, z, r]) => { const g = new THREE.IcosahedronGeometry(r, 1); g.translate(x, y, z); leaves.push(g); });
  const leafGeo = mergeSimple(leaves);
  const green = new THREE.MeshStandardMaterial({ color: '#4a9a3c', roughness: .9, flatShading: true });
  const pos = (t, i) => { sv.setScalar(t[2]); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.7); pv.set(t[0], 0, t[1]); tm.compose(pv, q, sv); };
  mk(trunk, mat('wood|#7a5033'), trees, pos);
  const lv = mk(leafGeo, green, trees, pos);
  const tint = new THREE.Color(); trees.forEach((t, i) => { tint.setHSL(.27 + (i % 7) * .012, .5, .32 + (i % 5) * .03); lv.setColorAt(i, tint); });
  // palms
  const pt = new THREE.CylinderGeometry(.16, .26, 6.5, 7); pt.translate(0, 3.25, 0); pt.rotateZ(.08);
  const fr = []; for (let i = 0; i < 7; i++) { const g = new THREE.BoxGeometry(.6, .06, 3.2); g.translate(0, 0, 1.6); g.rotateX(.35); g.rotateY(i / 7 * Math.PI * 2); g.translate(.5, 6.5, 0); fr.push(g); }
  const coco = new THREE.SphereGeometry(.4, 8, 6); coco.translate(.5, 6.3, 0); fr.push(coco);
  mk(pt, mat('wood|#b08850'), palms, pos);
  mk(mergeSimple(fr), new THREE.MeshStandardMaterial({ color: '#3fae4a', roughness: .8, flatShading: true, side: THREE.DoubleSide }), palms, pos);
}
function mergeSimple(list) {
  let n = 0; const ps = [], ns = [];
  for (let g of list) { g = g.index ? g.toNonIndexed() : g; ps.push(g.attributes.position.array); ns.push(g.attributes.normal.array); n += g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  ps.forEach((a, i) => { P.set(a, o); N.set(ns[i], o); o += a.length; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}

// ---------- public buildings ----------
// face: +1 = entrance on +z side, -1 = on -z side
function pub(B, o) {
  const { n, x, z, w, d, floors = 2, fh = 4, face = 1, wall = 'plaster|#ffffff', accent = '#ff4f9a' } = o;
  const h = floors * fh;
  B.box(w, h, d, wall, x, 0, z, { kind: 'building' });
  B.box(w + .3, .6, d + .3, 'paint|' + (o.trim || '#e9e4f2'), x, h, z, { col: false }); // parapet
  B.box(w - 2, .02, d - 2, 'asphalt|#8a8a8a', x, h + .01, z, { col: false });
  for (let i = 0; i < 2; i++) B.box(1.6, 1, 1.2, 'metal|#bfc4ca', x - w / 4 + i * w / 2, h, z - d / 4, { col: false }); // AC units on roof
  // window bands on every side
  const winRow = (len, fy, place) => { const n = Math.max(1, Math.floor(len / 3.2)); for (let i = 0; i < n; i++) place(-len / 2 + (i + .5) * len / n, fy); };
  for (let f = (o.store ? 1 : 0); f < floors; f++) {
    const y0 = f * fh + 1.1, wh = fh - 1.8;
    winRow(w - 2, y0, (u) => { for (const s of [1, -1]) { if (f === 0 && s === face && (Math.abs(u) < 2.2 || o.garage)) continue; B.box(2.2, wh, .06, 'win|#5f8fb5', x + u, y0, z + s * (d / 2 + .03), { col: false }); B.box(2.4, .12, .2, 'paint|#ffffff', x + u, y0 - .12, z + s * (d / 2 + .05), { col: false }); } });
    winRow(d - 2, y0, (u) => { for (const s of [1, -1]) { B.box(.06, wh, 2.2, 'win|#5f8fb5', x + s * (w / 2 + .03), y0, z + u, { col: false }); B.box(.2, .12, 2.4, 'paint|#ffffff', x + s * (w / 2 + .05), y0 - .12, z + u, { col: false }); } });
  }
  const fz = z + face * (d / 2 + .04);
  if (o.store) { // big shop window + awning
    B.box(w - 3, fh - 1.2, .08, 'glass|#bfe6ff', x, .3, fz, { col: false });
    for (let i = 0; i < 6; i++) B.box(w / 6 - .05, .15, 2.2, 'paint|' + (i % 2 ? '#ffffff' : accent), x - w / 2 + (i + .5) * w / 6, fh - .3, fz + face * 1.1, { col: false });
  }
  // entrance: glass doors + canopy
  B.box(2.4, 2.6, .1, 'glass|#cfefff', x, 0, fz + face * .02, { col: false });
  B.box(.1, 2.6, .14, 'metal|#ccc', x, 0, fz + face * .03, { col: false });
  B.box(4.4, .2, 2.4, 'paint|' + accent, x, 3, fz + face * 1.2, { col: false });
  B.box(3, .14, 3, 'sidewalk|#e0ddd6', x, 0, fz + face * 1.5, { col: false });
  const sw = Math.min(14, Math.max(7, w * .55));
  sign(n, accent, x, h + .3 + sw / 8, fz + face * .08, face > 0 ? 0 : Math.PI, sw, sw / 4);
  const p = { ...o, door: { x, z: fz + face * 4 } };
  places.push(p); return p;
}

export function buildWorld(sc) {
  scene = sc;
  const B = new Builder();
  const skyMesh = sky();
  const sea = ground(B);
  roads(B);

  // ---- public buildings (you can walk into all of them) ----
  buildPublic(scene, places, sign);
  B.box(1.6, 6, .3, 'glow|#ff3b55', -40, 12.5, -16.75, { col: false }); B.box(6, 1.6, .3, 'glow|#ff3b55', -40, 14.7, -16.75, { col: false });
  B.cyl(.06, .06, 10, 'metal|#ccc', 8, 0, -16, { col: true }); B.box(.02, 1.2, 1.8, 'paint|#1d3e8a', 8, 8.6, -15.1, { col: false });
  // playground beside the daycare
  B.box(3, .3, 1.6, 'plastic|#ff4f9a', 40, 1.6, 26, { col: false }); B.box(.4, 1.6, .4, 'plastic|#38b6e8', 38.6, 0, 26); B.box(.4, 1.6, .4, 'plastic|#38b6e8', 41.4, 0, 26);
  const slide = new THREE.BoxGeometry(.9, .08, 3.4); slide.rotateX(-.55); slide.translate(40, 1, 28.2); B.add(slide, 'plastic|#ffd23f');
  B.box(3.4, .12, .12, 'metal|#666', 40, 2.4, 31, { col: false }); B.box(.1, 2.4, .1, 'metal|#666', 38.3, 0, 31); B.box(.1, 2.4, .1, 'metal|#666', 41.7, 0, 31);
  for (const sx of [39.3, 40.7]) { B.box(.03, 1.6, .03, 'metal|#999', sx - .2, .8, 31, { col: false }); B.box(.03, 1.6, .03, 'metal|#999', sx + .2, .8, 31, { col: false }); B.box(.5, .05, .25, 'plastic|#e53950', sx, .75, 31, { col: false }); }

  // ---- pool ----
  const P = POOL;
  // deck around the pool (a ring, so the water shows), pool walls and a blue tiled floor
  const cx = (P.x0 + P.x1) / 2, cz = (P.z0 + P.z1) / 2, pw0 = P.x1 - P.x0, pd0 = P.z1 - P.z0;
  B.box(pw0 + 6, .14, 3, 'tile|#eef6f8', cx, 0, P.z0 - 1.5, { col: false }); B.box(pw0 + 6, .14, 3, 'tile|#eef6f8', cx, 0, P.z1 + 1.5, { col: false });
  B.box(3, .14, pd0, 'tile|#eef6f8', P.x0 - 1.5, 0, cz, { col: false }); B.box(3, .14, pd0, 'tile|#eef6f8', P.x1 + 1.5, 0, cz, { col: false });
  B.box(pw0, .3, .3, 'tile|#ffffff', cx, -.16, P.z0 - .15, { col: false }); B.box(pw0, .3, .3, 'tile|#ffffff', cx, -.16, P.z1 + .15, { col: false });
  B.box(.3, .3, pd0, 'tile|#ffffff', P.x0 - .15, -.16, cz, { col: false }); B.box(.3, .3, pd0, 'tile|#ffffff', P.x1 + .15, -.16, cz, { col: false });
  for (const [w, d, x, z] of [[pw0, .05, cx, P.z0], [pw0, .05, cx, P.z1], [.05, pd0, P.x0, cz], [.05, pd0, P.x1, cz]]) B.box(w, 1.75, d, 'tile|#4cc3ee', x, -1.62, z, { col: false });
  B.box(pw0, .02, pd0, 'tile|#3fb4e8', cx, -1.62, cz, { col: false });
  const pw = new THREE.Mesh(new THREE.PlaneGeometry(pw0, pd0), new THREE.MeshStandardMaterial({ color: '#1fa8e6', roughness: .04, metalness: .1, transparent: true, opacity: .72, normalMap: mat('water').normalMap }));
  pw.rotation.x = -Math.PI / 2; pw.position.set(cx, .05, cz); pw.renderOrder = 3; scene.add(pw); poolWater = pw;
  for (let i = 1; i < 10; i++) {
    const lx = P.x0 + i * (P.x1 - P.x0) / 10;
    for (let k = 0; k < 18; k++) B.sphere(.08, 'plastic|' + (k % 2 ? '#e53950' : '#ffffff'), lx, .12, P.z0 + .5 + k * (P.z1 - P.z0 - 1) / 17, { seg: 6, shadow: false });
    B.box(.25, .01, P.z1 - P.z0 - .4, 'paint|#1d3e8a', lx - (P.x1 - P.x0) / 20, -1.58, (P.z0 + P.z1) / 2, { col: false, shadow: false });
  }
  for (let i = 0; i < 10; i++) { const lx = P.x0 + (i + .5) * (P.x1 - P.x0) / 10; B.box(.6, .7, .6, 'plastic|#ffffff', lx, 0, P.z1 + .6); }
  B.box(1, 2.2, 1, 'paint|#ffffff', P.x0 - 1.6, 0, (P.z0 + P.z1) / 2); B.box(1, .1, 1, 'plastic|#e53950', P.x0 - 1.6, 2.2, (P.z0 + P.z1) / 2, { col: false });
  for (const zz of [P.z0 - 3, P.z1 + 3]) for (let xx = P.x0 - 3; xx <= P.x1 + 3; xx += .5) if (Math.abs(xx - (P.x0 + P.x1) / 2) > 1.2 || zz < P.z0) B.box(.05, 1.2, .05, 'metal|#9aa', xx, 0, zz, { col: false });
  addCollider({ x0: P.x0 - 3, x1: P.x1 + 3, z0: P.z0 - 3.05, z1: P.z0 - 2.95, y0: 0, y1: 1.2 });
  addCollider({ x0: P.x0 - 3, x1: (P.x0 + P.x1) / 2 - 1.2, z0: P.z1 + 2.95, z1: P.z1 + 3.05, y0: 0, y1: 1.2 }); addCollider({ x0: (P.x0 + P.x1) / 2 + 1.2, x1: P.x1 + 3, z0: P.z1 + 2.95, z1: P.z1 + 3.05, y0: 0, y1: 1.2 });
  sign('Pool · 10 lanes', '#0ea5e9', -80, 3.2, P.z1 + 3.1, 0, 7, 1.75);
  places.push({ n: 'Pool', door: { x: -80, z: -10 } });

  // ---- park with fountain ----
  B.cyl(3.2, 3.4, .6, 'brick|#d8d0c4', -80, 0, 26, { col: true, seg: 24 });
  const fw = new THREE.Mesh(new THREE.CircleGeometry(2.9, 24), new THREE.MeshStandardMaterial({ color: '#5fd0f5', roughness: .05, transparent: true, opacity: .8 })); fw.rotation.x = -Math.PI / 2; fw.position.set(-80, .55, 26); scene.add(fw);
  B.cyl(.3, .5, 2.2, 'brick|#e8e0d4', -80, .5, 26); B.cyl(1.2, .4, .3, 'brick|#e8e0d4', -80, 2.4, 26);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; bench(B, -80 + Math.cos(a) * 7, 26 + Math.sin(a) * 7, -a - Math.PI / 2); }
  B.box(1.6, .03, 16, 'sidewalk|#d9d5cc', -80, 0, 26 + 0, { col: false, shadow: false }); B.box(16, .03, 1.6, 'sidewalk|#d9d5cc', -80, 0, 26, { col: false, shadow: false });
  places.push({ n: 'Park', door: { x: -80, z: 16 } });

  // ---- beach ----
  B.box(16, .3, 3, 'wood|#a0703f', 148, .1, -1.5, { kind: 'floor' }); // pier
  for (let i = 0; i < 6; i++) for (const s of [-1.3, 1.3]) B.cyl(.15, .15, 2.9, 'wood|#7a5033', 142 + i * 3, -2.6, -1.5 + s);
  // lifeguard tower
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(.15, 3, .15, 'paint|#ffffff', 131 + a, 0, 15 + b);
  B.box(2.6, .15, 2.6, 'wood|#c08850', 131, 3, 15, { kind: 'floor' }); B.box(2.4, 1.8, 2.4, 'paint|#e53950', 131, 3.15, 15, { col: false }); B.box(2.8, .1, 2.8, 'paint|#ffffff', 131, 4.95, 15, { col: false });
  const ladder = new THREE.BoxGeometry(.8, .05, 3.6); ladder.rotateX(-.95); ladder.translate(131, 1.5, 17.6); B.add(ladder, 'wood|#c08850');
  sign('Beach', '#f59e0b', 131, 5.9, 15, -Math.PI / 2, 4, 1);
  places.push({ n: 'Beach', door: { x: 134, z: 8 } });
  // umbrellas and towels
  [[128, -20, '#ff4f9a'], [133, -8, '#38b6e8'], [128, 28, '#ffd23f'], [134, 40, '#1a9e4b'], [129, -32, '#7a4cff']].forEach(([x, z, c], i) => {
    B.cyl(.04, .04, 2.4, 'metal|#eee', x, 0, z); B.cyl(0, 1.5, .6, 'fabric|' + c, x, 2.1, z, { seg: 10 });
    B.box(1, .02, 1.9, 'fabric|' + ['#ffffff', '#ff9ec9', '#a0e7e5'][i % 3], x + 1.3, .02, z, { col: false });
  });

  // ---- houses ----
  const HC = ['#ffd1dc', '#cde8f6', '#fff0c9', '#d7f0d2', '#e6dcff', '#ffe0c2', '#f5f5f5', '#d9eef0', '#ffe4ec'];
  const ROOF = ['#a33a32', '#4a4f5c', '#6b4f3a', '#2f5d7c', '#7a3d5c'];
  const DOOR = ['#1d3e8a', '#b71c1c', '#1a6e45', '#ffffff', '#ff4f9a', '#6b3e26'];
  const names = ['Rose Cottage', 'Blue Bell House', 'Sunny Nook', 'Mint Villa', 'Lilac Lodge', 'Peach Place', 'Snow White House', 'Sea Breeze', 'Candy Corner'];
  for (let i = 0; i < 9; i++) {
    houses.push(buildHouse(scene, { name: names[i], x: -100 + i * 25, z: -72, rot: 0, floors: 1 + (i % 2), ext: (i % 3 === 2 ? 'brick|' : 'siding|') + HC[i], roof: ROOF[i % 5], door: DOOR[i % 6], sofa: ['#6c8fbf', '#c0607a', '#5f9e6a', '#8a6fbf'][i % 4], bed: ['#ff9ec9', '#9fd3ff', '#ffd23f', '#b5ead7'][i % 4] }));
    houses.push(buildHouse(scene, { name: `Maple Lane ${i + 1}`, x: -100 + i * 25, z: 72, rot: Math.PI, floors: 1 + ((i + 1) % 2), ext: (i % 3 === 0 ? 'brick|' : 'siding|') + HC[(i + 4) % 9], roof: ROOF[(i + 2) % 5], door: DOOR[(i + 3) % 6], sofa: ['#d9a066', '#6c8fbf', '#7a4cff'][i % 3], bed: ['#a0e7e5', '#ffb3d9'][i % 2] }));
  }
  houses.push(buildHouse(scene, { name: 'Grand Mansion', x: -140, z: -28, rot: Math.PI / 2, W: 18, D: 16, floors: 4, ext: 'brick|#f3ede4', roof: '#3b3f4a', door: '#2a1b3d', wall: '#fff8ee', sofa: '#8a6fbf', bed: '#ffd23f' }));
  houses.push(buildHouse(scene, { name: 'Rose Mansion', x: -140, z: 28, rot: Math.PI / 2, W: 18, D: 16, floors: 4, ext: 'siding|#fde6ee', roof: '#7a3d5c', door: '#ffffff', sofa: '#ff9ec9', bed: '#ff9ec9' }));
  [-78, -48, 48, 78].forEach((z, i) => houses.push(buildHouse(scene, { name: `Beach House ${i + 1}`, x: 127, z, rot: -Math.PI / 2, yard: 3.6, floors: 2, ext: 'siding|' + ['#ffffff', '#e0f4ff', '#fff6e0', '#e8fff0'][i], roof: ['#2f5d7c', '#38b6e8', '#f59e0b', '#1a9e4b'][i], door: '#38b6e8', sofa: '#38b6e8', bed: '#a0e7e5' })));

  // ---- street lights and benches ----
  for (let x = -103; x <= 100; x += 20) for (const [xx, zz, r] of [[x, -6.9, Math.PI], [x + 10, 6.9, 0], [x, -44, 0], [x + 10, 44, Math.PI]]) if (Math.abs(xx) > 8 && !onRoad(xx, zz, 1.2)) lamp(B, xx, zz, r);
  for (const x of [122, 134]) { lamp(B, x, -6.9, Math.PI); lamp(B, x, 6.9, 0); }
  for (let z = -36; z <= 40; z += 18) if (Math.abs(z) > 8) { lamp(B, -108.4, z, -Math.PI / 2); lamp(B, 103.6, z, Math.PI / 2); }
  for (const x of [-62, 12, 44, 92]) { bench(B, x, -6.6, 0); bench(B, x + 4, 6.6, Math.PI); }

  // ---- trees ----
  for (let x = -150; x < 118; x += 7) for (let z = -112; z <= 112; z += 7) {
    const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, r = h - Math.floor(h);
    if (r < .62) continue;
    treeAt(x + r * 3, z + (r * 7 % 1) * 3);
  }
  for (let z = -110; z <= 110; z += 12) if (Math.abs(z) > 8) treeAt(139 + (z % 3), z + 2, 'palm');
  for (const [x, z] of [[-92, 16], [-68, 36], [-92, 36], [-68, 16], [10, 20], [-6, 20]]) treeAt(x, z);
  plantTrees();

  B.build(scene);
  return { sea, skyMesh };
}
