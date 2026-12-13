// Things in houses and buildings you can use: TVs, fridges, cupboards, stoves, books, beds, baths, sinks, washers, brooms.
import * as THREE from 'three';

export const things = [];

// walk up an X chain to world coordinates; returns { x, y, z, r, root }
export function wpos(L, x = 0, y = 0, z = 0) {
  let a = x, b = z, yy = y, r = 0, p = L;
  while (p && p.pt) { [a, b] = p.pt(a, b); yy += p.oy || 0; r += p.r || 0; p = p.p; }
  return { x: a, y: yy, z: b, r, root: p };
}
function attach(root, obj) { root.extra = (root.extra || []).concat(obj); }

// a little cartoon show for the TVs
let showTex;
function tvTexture() {
  if (showTex) return showTex;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  // two frames side by side; we scroll between them
  for (let f = 0; f < 2; f++) {
    const ox = f * 256;
    const sky = g.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, f ? '#ff9e6b' : '#7fd0ff'); sky.addColorStop(1, '#ffffff');
    g.fillStyle = sky; g.fillRect(ox, 0, 256, 256);
    g.fillStyle = '#5fbf4a'; g.fillRect(ox, 180, 256, 76);
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(ox + (f ? 200 : 60), 60, 28, 0, 7); g.fill();
    g.fillStyle = f ? '#ff4f9a' : '#7a4cff'; g.beginPath(); g.ellipse(ox + 128, 150 - f * 20, 40, 34, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(ox + 128 + s * 14, 140 - f * 20, 10, 0, 7); g.fill(); }
    g.fillStyle = '#222'; for (const s of [-1, 1]) { g.beginPath(); g.arc(ox + 128 + s * 14, 142 - f * 20, 5, 0, 7); g.fill(); }
  }
  showTex = new THREE.CanvasTexture(c); showTex.colorSpace = THREE.SRGBColorSpace; showTex.repeat.set(.5, 1); return showTex;
}
const doorMat = { fridge: new THREE.MeshStandardMaterial({ color: '#e4e7eb', metalness: .6, roughness: .3 }) };
const inside = new THREE.MeshStandardMaterial({ color: '#f4fbff', emissive: '#dff4ff', emissiveIntensity: .5 });

// kind: what it is; (lx, lz): where you stand, in the furniture's own frame
export function reg(L, kind, lx, lz, opts = {}) {
  const at = wpos(L, lx, 0, lz), base = wpos(L, 0, 0, 0);
  const th = { kind, x: at.x, y: at.y, z: at.z, face: base.r + Math.PI, state: false, t: 0, ...opts };
  if (kind === 'tv') {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.46, .76), new THREE.MeshBasicMaterial({ map: tvTexture(), toneMapped: false }));
    const p = wpos(L, 0, 1.13, .065); m.position.set(p.x, p.y, p.z); m.rotation.y = p.r; m.visible = false; attach(base.root, m); th.mesh = m;
  }
  if (kind === 'fridge' || kind === 'wardrobe') {
    // a door that swings open on a hinge, with a lit inside behind it
    const w = kind === 'fridge' ? .78 : .8, h = kind === 'fridge' ? 1.86 : 2.06, list = kind === 'fridge' ? [[.39, 1]] : [[-.8, -1], [.8, 1]];
    th.doors = list.map(([hx, s]) => {
      const piv = new THREE.Group(), p = wpos(L, hx, .02, kind === 'fridge' ? .36 : .31); piv.position.set(p.x, p.y, p.z); piv.rotation.y = p.r;
      const d = new THREE.Mesh(new THREE.BoxGeometry(w, h, .04), kind === 'fridge' ? doorMat.fridge : new THREE.MeshStandardMaterial({ color: opts.color || '#f1ece4', roughness: .7 }));
      d.position.set(-s * w / 2, h / 2, .02); d.castShadow = true; piv.add(d); piv.userData.s = s; attach(base.root, piv); return piv;
    });
    const q = wpos(L, 0, kind === 'fridge' ? .2 : .1, kind === 'fridge' ? .33 : .28), back = new THREE.Mesh(new THREE.PlaneGeometry(kind === 'fridge' ? .7 : 1.5, kind === 'fridge' ? 1.6 : 1.9), inside);
    back.position.set(q.x, q.y + (kind === 'fridge' ? .8 : .95), q.z); back.rotation.y = q.r; back.visible = false; attach(base.root, back); th.back = back;
    if (kind === 'wardrobe') { // clothes on hangers inside
      for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.16, .7, .04), new THREE.MeshStandardMaterial({ color: ['#e53950', '#38b6e8', '#ffd23f', '#1a9e4b', '#ff9ec9', '#7a4cff', '#ffffff'][i] })); const r = wpos(L, -.6 + i * .2, 1.1, .3); c.position.set(r.x, r.y + .35, r.z); c.rotation.y = r.r; c.visible = false; attach(base.root, c); (th.clothes = th.clothes || []).push(c); }
    }
  }
  if (kind === 'broom') {
    const g = new THREE.Group(), p = wpos(L, 0, 0, 0); g.position.set(p.x, p.y, p.z); g.rotation.y = p.r;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.3), new THREE.MeshStandardMaterial({ color: '#c08850' })); stick.position.y = .85;
    const head = new THREE.Mesh(new THREE.BoxGeometry(.3, .18, .08), new THREE.MeshStandardMaterial({ color: '#e8c060', roughness: 1 })); head.position.y = .12;
    g.add(stick, head); g.rotation.z = .12; attach(base.root, g); th.mesh = g;
  }
  things.push(th); return th;
}

export const LABEL = {
  tv: th => th.state ? 'Turn the TV off' : 'Turn the TV on',
  fridge: th => th.state ? 'Close the fridge' : 'Open the fridge',
  wardrobe: th => th.state ? 'Close the cupboard' : 'Open the cupboard',
  cook: () => 'Cook something', dishes: () => 'Wash the dishes', books: () => 'Read a book', bed: () => 'Sleep till morning',
  bath: () => 'Take a bubble bath', wash: () => 'Wash your hands', laundry: () => 'Do the laundry', broom: () => 'Sweep the floor',
};

export function nearThing(p) {
  let best = null, bd = 1.35;
  for (const th of things) { if (Math.abs(th.y - p.y) > .9) continue; const d = Math.hypot(th.x - p.x, th.z - p.z); if (d < bd) { bd = d; best = th; } }
  return best;
}

export function setOpen(th, open) {
  th.state = open; th.goal = open ? 1 : 0;
  if (th.back) th.back.visible = true;
  if (th.clothes) th.clothes.forEach(c => c.visible = true);
  if (th.mesh && th.kind === 'tv') th.mesh.visible = open;
}

export function updateThings(dt, t) {
  for (const th of things) {
    if (th.doors) {
      th.t += ((th.goal || 0) - th.t) * Math.min(1, dt * 6);
      for (const d of th.doors) { if (d.userData.base == null) d.userData.base = d.rotation.y; d.rotation.y = d.userData.base + d.userData.s * th.t * 1.9; }
      if (th.t < .02 && !th.goal) { if (th.back) th.back.visible = false; if (th.clothes) th.clothes.forEach(c => c.visible = false); }
    }
  }
  if (showTex) showTex.offset.x = Math.floor(t * 1.5) % 2 * .5;
}
