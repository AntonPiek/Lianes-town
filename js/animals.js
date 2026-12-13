// Dogs and cats: they wander, wag, purr, follow you when adopted.
import * as THREE from 'three';

export const DOG_COLORS = [['Golden', '#d9a066', '#b07a3c'], ['Choc', '#6b3e26', '#4a2a18'], ['Snowy', '#f4f1ea', '#d8cfc0'], ['Shadow', '#2a2a2a', '#111111'], ['Biscuit', '#e8c89a', '#8b5a2b']];
export const CAT_COLORS = [['Ginger', '#ff9f43', '#d97a20'], ['Smokey', '#8d8d8d', '#5f5f5f'], ['Midnight', '#202020', '#101010'], ['Snowball', '#f6f6f6', '#dddddd'], ['Patches', '#f2e2c8', '#c98b48']];
const NAMES = { dog: ['Buddy', 'Bella', 'Max', 'Luna', 'Rocky', 'Daisy', 'Teddy', 'Coco'], cat: ['Whiskers', 'Mittens', 'Oreo', 'Simba', 'Kitty', 'Pumpkin', 'Misty', 'Tiger'] };

const std = c => new THREE.MeshStandardMaterial({ color: c, roughness: .85 });
const black = std('#111111'), pinkM = std('#ff8fb1'), whiteM = std('#ffffff');
function mesh(g, m, x, y, z, p) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }

export function makeAnimal(kind, colorIdx = 0, size = 1) {
  const pal = (kind === 'dog' ? DOG_COLORS : CAT_COLORS)[colorIdx % 5];
  const fur = std(pal[1]), dark = std(pal[2]);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const cat = kind === 'cat';
  const L = cat ? .26 : .34, R = cat ? .11 : .15, legH = cat ? .2 : .28;
  const torso = mesh(new THREE.CapsuleGeometry(R, L, 4, 10), fur, 0, legH + R, 0, body); torso.rotation.x = Math.PI / 2;
  const head = new THREE.Group(); head.position.set(0, legH + R * 2 + (cat ? .02 : .05), L / 2 + R * .8); body.add(head);
  mesh(new THREE.SphereGeometry(cat ? .11 : .14, 14, 10), fur, 0, 0, 0, head);
  mesh(new THREE.BoxGeometry(cat ? .08 : .1, cat ? .06 : .08, cat ? .06 : .14), cat ? fur : dark, 0, -.04, cat ? .09 : .14, head);
  mesh(new THREE.SphereGeometry(.025, 8, 6), cat ? pinkM : black, 0, cat ? -.02 : -.01, cat ? .13 : .22, head);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.022, 8, 6), black, s * .05, .03, cat ? .095 : .12, head);
  const ears = [];
  for (const s of [-1, 1]) {
    if (cat) { const e = mesh(new THREE.ConeGeometry(.04, .09, 4), dark, s * .065, .1, 0, head); e.rotation.z = -s * .2; ears.push(e); }
    else { const e = mesh(new THREE.BoxGeometry(.05, .13, .08), dark, s * .12, .02, -.01, head); e.rotation.z = s * .35; ears.push(e); }
  }
  const legs = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const p = new THREE.Group(); p.position.set(x * R * .6, legH, z * L * .45); body.add(p);
    mesh(new THREE.CylinderGeometry(cat ? .03 : .045, cat ? .028 : .04, legH, 8), fur, 0, -legH / 2, 0, p);
    mesh(new THREE.SphereGeometry(cat ? .035 : .05, 8, 6), cat ? fur : dark, 0, -legH + .02, .02, p);
    legs.push(p);
  }
  const tail = new THREE.Group(); tail.position.set(0, legH + R * 1.4, -L / 2 - R * .7); body.add(tail);
  const tl = cat ? .32 : .2;
  mesh(new THREE.CylinderGeometry(cat ? .025 : .035, cat ? .02 : .025, tl, 8), cat ? fur : dark, 0, tl / 2, 0, tail);
  tail.rotation.x = cat ? -.3 : -.9;
  if (!cat) { const col = mesh(new THREE.TorusGeometry(.12, .025, 6, 14), std(['#e53950', '#38b6e8', '#ffd23f', '#1a9e4b', '#ff4f9a'][colorIdx % 5]), 0, -.08, -.02, head); col.rotation.x = Math.PI / 2; }
  g.scale.setScalar(size);
  return { kind, colorIdx, g, body, head, legs, tail, ears, size, cat, name: '', t: Math.random() * 10, state: 'idle', mood: 0 };
}

export function randomName(kind, i) { return NAMES[kind][i % NAMES[kind].length]; }

// move toward (tx, tz) at speed; returns true when close
function stepTo(a, tx, tz, sp, dt) {
  const dx = tx - a.g.position.x, dz = tz - a.g.position.z, d = Math.hypot(dx, dz);
  if (d < .05) return true;
  const m = Math.min(d, sp * dt);
  a.g.position.x += dx / d * m; a.g.position.z += dz / d * m;
  const want = Math.atan2(dx, dz); let df = (want - a.g.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  a.g.rotation.y += df * Math.min(1, dt * 8);
  return d < .3;
}

// area: {x0,x1,z0,z1,y}; owner: {x,y,z} or null
export function updateAnimal(a, dt, owner, area, near) {
  a.t += dt;
  let moving = false;
  const sp = a.cat ? 1.4 : 1.9;
  if (a.mood > 0) { a.mood -= dt; a.state = 'happy'; }
  else if (owner) {
    const d = Math.hypot(owner.x - a.g.position.x, owner.z - a.g.position.z);
    if (d > 12) { a.g.position.set(owner.x - 1, owner.y, owner.z - 1); }
    if (d > 1.8) { stepTo(a, owner.x, owner.z, Math.min(7, sp + d * 1.2), dt); moving = true; a.state = 'walk'; }
    else a.state = 'sit';
    a.g.position.y += (owner.y - a.g.position.y) * Math.min(1, dt * 6);
  } else if (area) {
    if (near && Math.hypot(near.x - a.g.position.x, near.z - a.g.position.z) < 3) {
      // look at the person nearby
      const want = Math.atan2(near.x - a.g.position.x, near.z - a.g.position.z); let df = (want - a.g.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      a.g.rotation.y += df * Math.min(1, dt * 4); a.state = 'sit';
    } else {
      if (!a.goal || a.wait <= 0 && stepTo(a, a.goal.x, a.goal.z, 0, 0)) { a.goal = { x: area.x0 + Math.random() * (area.x1 - area.x0), z: area.z0 + Math.random() * (area.z1 - area.z0) }; a.wait = 0; }
      if (a.wait > 0) { a.wait -= dt; a.state = a.cat ? 'sit' : 'idle'; }
      else if (stepTo(a, a.goal.x, a.goal.z, sp * .6, dt)) { a.wait = 2 + Math.random() * 5; a.goal = null; }
      else { moving = true; a.state = 'walk'; }
    }
    a.g.position.y = area.y;
  }
  // pose
  const s = Math.sin(a.t * (moving ? 12 : 0));
  a.legs.forEach((l, i) => l.rotation.x = moving ? (i % 3 === 0 ? s : -s) * .6 : 0);
  const sit = a.state === 'sit';
  a.body.rotation.x = sit ? -.35 : 0; a.body.position.y = sit ? -.05 : 0;
  if (sit) { a.legs[2].rotation.x = a.legs[3].rotation.x = -1.2; }
  const wag = a.state === 'happy' ? 14 : moving ? 6 : 2;
  a.tail.rotation.z = Math.sin(a.t * wag) * (a.cat ? .3 : .7);
  a.head.rotation.x = a.state === 'happy' ? Math.sin(a.t * 6) * .15 : 0;
  if (a.state === 'happy') a.g.position.y += Math.abs(Math.sin(a.t * 8)) * (a.cat ? 0 : .08);
}

// floating hearts
let heartTex;
export function hearts(scene, pos) {
  if (!heartTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#ff4f9a'; g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(-10, 28, 14, -4, 32, 18); g.bezierCurveTo(50, -4, 74, 28, 32, 56); g.fill();
    heartTex = new THREE.CanvasTexture(c); heartTex.colorSpace = THREE.SRGBColorSpace;
  }
  const list = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthTest: false }));
    s.scale.setScalar(.3); s.position.set(pos.x + (Math.random() - .5) * .5, pos.y + .7 + i * .1, pos.z + (Math.random() - .5) * .5);
    s.userData.v = .6 + Math.random() * .5; s.userData.life = 1.6; scene.add(s); list.push(s);
  }
  return list;
}
export function updateHearts(scene, list, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i]; s.userData.life -= dt; s.position.y += s.userData.v * dt; s.material.opacity = Math.max(0, s.userData.life / 1.6);
    if (s.userData.life <= 0) { scene.remove(s); s.material.dispose(); list.splice(i, 1); }
  }
}
