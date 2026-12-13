// Public buildings you can walk into: hospital, police, fire station, school, daycare, shops, car showroom.
import * as THREE from 'three';
import { Builder, wall, addCollider, mat } from './build.js';
import { X, F, D, cutHole } from './house.js';
import { textTexture } from './tex.js';

const NC = { col: false };
export const buildings = [];
export const lifts = [];
export const showroom = [];
export const animalAreas = []; // where shelter dogs and cats live
export const noTrees = [];
export const staffSpots = []; // where town workers stand     // extra boxes where trees must not grow
let scene;

function plaque(text, bg, x, y, z, ry, w = 3, h = .75) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTexture(text, bg), transparent: true, roughness: .6 }));
  m.position.set(x, y, z); m.rotation.y = ry; return m;
}

// a portrait poster with a simple picture and a short line of text
const ptex = {};
function posterTexture(text, bg, icon) {
  const key = text + bg + icon; if (ptex[key]) return ptex[key];
  const c = document.createElement('canvas'); c.width = 256; c.height = 340; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 340); g.fillStyle = bg; g.fillRect(10, 10, 236, 320);
  g.fillStyle = '#ffffff'; g.save(); g.translate(128, 120);
  if (icon === 'heart') { g.beginPath(); g.moveTo(0, 60); g.bezierCurveTo(-90, 0, -40, -70, 0, -25); g.bezierCurveTo(40, -70, 90, 0, 0, 60); g.fill(); }
  else if (icon === 'cross') { g.fillRect(-20, -60, 40, 120); g.fillRect(-60, -20, 120, 40); }
  else if (icon === 'paw') { g.beginPath(); g.ellipse(0, 22, 42, 34, 0, 0, 7); g.fill(); for (const [x, y] of [[-48, -22], [-18, -50], [18, -50], [48, -22]]) { g.beginPath(); g.ellipse(x, y, 15, 19, 0, 0, 7); g.fill(); } }
  else if (icon === 'book') { g.fillRect(-60, -40, 56, 80); g.fillRect(4, -40, 56, 80); g.fillStyle = bg; for (let i = 0; i < 4; i++) { g.fillRect(-52, -28 + i * 16, 40, 5); g.fillRect(12, -28 + i * 16, 40, 5); } }
  else { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 28 : 66, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }
  g.restore();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = text.split(' '), lines = []; let cur = '';
  g.font = '600 34px Fredoka, sans-serif';
  for (const w of words) { const tr = cur ? cur + ' ' + w : w; if (g.measureText(tr).width > 210 && cur) { lines.push(cur); cur = w; } else cur = tr; }
  lines.push(cur);
  lines.forEach((l, i) => g.fillText(l, 128, 250 + (i - (lines.length - 1) / 2) * 38, 220));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return ptex[key] = t;
}
// put a flat picture on a wall: (x, y, z) in L's local frame, facing local +z turned by ry
function sign(L, mesh, x, y, z, ry = 0) {
  const [px, pz] = L.pt(x, z); mesh.position.set(px, L.oy + y, pz); mesh.rotation.y = L.r + ry;
  let p = L; while (p.p instanceof X) p = p.p; p.p.extra = (p.p.extra || []).concat(mesh);
}
function poster(L, text, bg, icon, x, y, z, ry, w = .75) {
  sign(L, new THREE.Mesh(new THREE.PlaneGeometry(w, w * 340 / 256), new THREE.MeshStandardMaterial({ map: posterTexture(text, bg, icon), roughness: .7 })), x, y, z, ry);
}

// things every public building gets: clock, exit sign, fire extinguisher, posters between the windows
function pubDecor(L, k, I, spec) {
  const { hw, hd, t, fh } = I, wi = t + .02, len = spec.D - 2 * t;
  D.clock(L.at(-hw + wi, 0, Math.PI / 2), Math.min(fh - .55, 3.4));
  if (k === 0 && !(spec.front && spec.front.some(o => Math.abs(o.at) < o.w / 2 + .4 && o.y1 > 3))) L.box(.7, .22, .05, 'glow|#1fd16b', 0, Math.min(fh - .45, 3.15), hd - wi, NC);
  E.extinguisher(L.at(-hw + wi, hd - 1.3, Math.PI / 2));
  const P = spec.posters || [];
  if (!P.length) return;
  const m = Math.floor((len - 2) / 3.4), c0 = -len / 2 + (len - (m - 1) * 3.4) / 2;
  const spots = m >= 2 ? [c0 + 1.7, c0 + (m - 2) * 3.4 + 1.7] : [-len / 4, len / 4];
  if (m >= 4) spots.splice(1, 0, c0 + Math.floor((m - 2) / 2) * 3.4 + 1.7);
  spots.forEach((z, i) => { const [text, bg, icon] = P[(i + k * spots.length) % P.length]; poster(L, text, bg, icon, -hw + wi + .01, 1.65, z, Math.PI / 2); });
}

// ---------- extra furniture (each faces local +z) ----------
const E = {
  hbed(B, c = '#a9d4ff') { B.box(1, .5, 2.1, 'metal|#e8eaee', 0, 0, 0); B.box(.95, .18, 2, 'fabric|#ffffff', 0, .5, 0, NC); B.box(.97, .08, 1.3, 'fabric|' + c, 0, .66, .3, NC); B.box(.6, .14, .35, 'fabric|#ffffff', 0, .68, -.75, NC); B.box(1, .7, .06, 'metal|#d0d4da', 0, .3, -1.04, NC); for (const s of [-1, 1]) B.box(.04, .25, 1, 'metal|#c0c4ca', s * .52, .62, .1, NC); },
  crib(B, c) { B.box(.7, .55, 1.1, 'wood|#ffffff', 0, 0, 0); B.box(.62, .1, 1, 'fabric|#ffffff', 0, .55, 0, NC); B.box(.62, .06, .6, 'fabric|' + c, 0, .64, .15, NC); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) B.box(.03, .45, .03, 'wood|#ffffff', s * .33, .55, -.5 + i * .2, NC); for (const s of [-1, 1]) B.box(.7, .04, .04, 'wood|#ffffff', 0, 1, s * .53, NC); B.sphere(.1, 'fabric|#ffe0c8', 0, .72, -.25); },
  curtain(B, len, c = '#bfe3d8') { B.box(len, 2.1, .04, 'fabric|' + c, 0, .1, 0, NC); B.box(len, .03, .05, 'metal|#999', 0, 2.25, 0, NC); },
  iv(B) { B.cyl(.02, .02, 1.8, 'metal|#cfd3d8', 0, 0, 0); B.box(.16, .24, .05, 'glass|#e6f7ff', .1, 1.5, 0, NC); B.cyl(.25, .25, .04, 'metal|#888', 0, 0, 0); },
  xray(B) { B.box(.8, .8, 2.2, 'metal|#e6e9ee', 0, 0, 0); B.box(.75, .06, 2.1, 'fabric|#9fd3ff', 0, .8, 0, NC); B.box(.3, 2.4, .3, 'metal|#c9ced6', -.9, 0, 0); B.box(1.2, .25, .35, 'metal|#c9ced6', -.4, 2.2, 0, NC); B.box(.5, .2, .5, 'metal|#59606b', 0, 2, 0, NC); },
  lightbox(B) { B.box(1.6, 1, .06, 'glow|#d6ecff', 0, 1.3, 0, NC); B.box(.4, .7, .01, 'paint|#2a3442', -.4, 1.45, .035, NC); B.box(.4, .7, .01, 'paint|#2a3442', .35, 1.45, .035, NC); },
  wheelchair(B) { B.box(.5, .08, .5, 'fabric|#2a2d33', 0, .5, 0, NC); B.box(.5, .5, .06, 'fabric|#2a2d33', 0, .55, -.25, NC); for (const s of [-1, 1]) B.cyl(.3, .3, .04, 'metal|#999', s * .3, .02, 0, { rz: Math.PI / 2 }); },
  chairs(B, n, c = '#38b6e8') { for (let i = 0; i < n; i++) { B.box(.5, .08, .5, 'plastic|' + c, -n * .28 + .28 + i * .56, .45, 0, NC); B.box(.5, .45, .06, 'plastic|' + c, -n * .28 + .28 + i * .56, .5, -.24, NC); } B.box(n * .56, .45, .5, 'metal|#9aa', 0, 0, 0, { invisible: true }); B.box(n * .56, .05, .06, 'metal|#888', 0, .2, 0, NC); },
  desk(B, c = '#ffffff') { B.box(1.6, .06, .8, 'wood|' + c, 0, .74, 0); B.box(1.5, .74, .06, 'wood|' + c, 0, 0, -.35, NC); for (const s of [-1, 1]) B.box(.06, .74, .78, 'wood|' + c, s * .77, 0, 0, NC); B.box(.55, .35, .04, 'plastic|#111', 0, .8, -.2, NC); B.box(.5, .3, .01, 'glow|#a9d4ff', 0, .83, -.175, NC); B.box(.45, .02, .15, 'plastic|#333', 0, .8, .1, NC); F.chair(B.at(0, .65, Math.PI)); },
  reception(B, len, c = '#ffffff') { B.box(len, 1.1, .7, 'wood|' + c, 0, 0, 0); B.box(len + .1, .06, .8, 'metal|#2b2b2f', 0, 1.1, 0, NC); B.box(.55, .35, .04, 'plastic|#111', -len / 4, 1.16, -.1, NC); B.box(.5, .3, .01, 'glow|#a9d4ff', -len / 4, 1.19, -.075, NC); },
  lockers(B, n, c = '#38b6e8') { for (let i = 0; i < n; i++) { B.box(.48, 1.9, .5, 'metal|' + c, -n * .25 + .25 + i * .5, 0, 0); B.box(.04, .2, .02, 'chrome|#ccc', -n * .25 + .4 + i * .5, 1, .26, NC); for (let k = 0; k < 3; k++) B.box(.3, .02, .02, 'metal|#555', -n * .25 + .25 + i * .5, 1.6 + k * .06, .26, NC); } },
  bars(B, len, h = 3) { for (let i = 0; i <= len / .25; i++) B.cyl(.025, .025, h, 'metal|#555', -len / 2 + i * .25, 0, 0); B.box(len, .08, .08, 'metal|#444', 0, h - .1, 0, NC); B.box(len, .08, .08, 'metal|#444', 0, 1, 0, NC); B.box(len, h, .1, 'metal|#000', 0, 0, 0, { invisible: true }); },
  sdesk(B, c) { B.box(.7, .05, .5, 'wood|#e8c89a', 0, .68, 0); B.box(.65, .68, .04, 'metal|' + c, 0, 0, -.2, NC); addInv(B, .7, .73, .5); B.box(.4, .04, .4, 'plastic|' + c, 0, .42, .5, NC); B.box(.4, .4, .04, 'plastic|' + c, 0, .46, .7, NC); for (const s of [-1, 1]) B.box(.03, .42, .03, 'metal|#777', s * .17, 0, .5, NC); },
  board(B, w = 3.2) { B.box(w + .1, 1.3, .06, 'metal|#b0b4ba', 0, 1, 0, NC); B.box(w, 1.2, .02, 'glow|#f6f8fa', 0, 1.05, .035, NC); B.box(.8, .02, .02, 'paint|#e53950', -.6, 1.6, .05, NC); B.box(1.2, .02, .02, 'paint|#1d3e8a', .3, 1.4, .05, NC); },
  shelf(B, len, d = .6, h = 1.8, cols = ['#e53950', '#ffd23f', '#38b6e8', '#1a9e4b', '#ff9ec9', '#ff7a3d', '#7a4cff', '#ffffff']) {
    B.box(len, h, .1, 'metal|#e2e5ea', 0, 0, 0); B.box(len, .1, d, 'metal|#d0d4da', 0, 0, 0, NC);
    for (let r = 0; r < 4; r++) { const y = .15 + r * (h - .2) / 4; B.box(len, .03, d, 'metal|#d0d4da', 0, y, 0, NC); for (const side of [-1, 1]) for (let i = 0; i < len / .3 - 1; i++) { const c = cols[(i * 7 + r * 3 + (side > 0 ? 1 : 0)) % cols.length]; const hh = .15 + ((i + r) % 3) * .06; B.box(.22, hh, d / 2 - .12, 'plastic|' + c, -len / 2 + .3 + i * .3, y + .03, side * d / 4, NC); } }
    addInv(B, len, h, d);
  },
  cooler(B, len) { B.box(len, 2.1, .8, 'metal|#e8eaee', 0, 0, 0); B.box(len - .1, 1.7, .04, 'glow|#e9fbff', 0, .2, .41, NC); for (let i = 0; i < len / .8; i++) B.box(.04, 1.7, .05, 'chrome|#ccc', -len / 2 + i * .8, .2, .43, NC); for (let r = 0; r < 3; r++) for (let i = 0; i < len / .25 - 1; i++) B.box(.14, .28, .14, 'plastic|' + ['#e53950', '#ffffff', '#1a9e4b', '#ffd23f', '#ff9ec9'][(i + r) % 5], -len / 2 + .2 + i * .25, .35 + r * .55, .3, NC); },
  checkout(B) { B.box(2, .9, .8, 'wood|#f1ece4', 0, 0, 0); B.box(1.6, .02, .5, 'plastic|#1b1b1b', -.1, .9, 0, NC); B.box(.4, .3, .35, 'plastic|#2a2d33', .75, .9, 0, NC); B.box(.36, .2, .02, 'glow|#9fe8a8', .75, 1.12, .17, NC); },
  table(B, w = 1.4, d = .9, c = '#ffffff') { B.box(w, .06, d, 'wood|' + c, 0, .74, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(.06, .74, .06, 'metal|#888', a * (w / 2 - .06), 0, b * (d / 2 - .06), NC); addInv(B, w, .8, d); },
  squish(B, n, w) { for (let i = 0; i < n; i++) { const c = ['#ff9ec9', '#ffd23f', '#a0e7e5', '#c9a8ff', '#ff7a3d', '#b5ead7', '#ffffff'][i % 7]; B.sphere(.12 + (i % 3) * .03, 'plastic|' + c, -w / 2 + .2 + (i % 6) * (w - .4) / 5, .86, -.3 + Math.floor(i / 6) * .3, { sy: .75, seg: 8 }); } },
  pole(B, h) { B.cyl(.06, .06, h, 'chrome|#ddd', 0, 0, 0, { col: true }); },
  podium(B) { B.cyl(2.6, 2.6, .18, 'chrome|#e6e8ec', 0, 0, 0, { seg: 32 }); },
  mat(B, w, d, c) { B.box(w, .04, d, 'carpet|' + c, 0, 0, 0, NC); },
  beanbag(B, c) { B.sphere(.45, 'fabric|' + c, 0, .3, 0, { sy: .6 }); },
  // everyday things for public buildings
  vending(B, c = '#e53950') { B.box(.9, 1.9, .75, 'metal|' + c, 0, 0, 0); B.box(.6, 1.3, .02, 'glass|#dff4ff', -.1, .45, .38, NC); for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) B.box(.1, .16, .1, 'plastic|' + ['#ffd23f', '#1a9e4b', '#38b6e8', '#ff9ec9', '#ffffff'][(r + i) % 5], -.32 + i * .15, .55 + r * .24, .3, NC); B.box(.16, .5, .02, 'plastic|#222', .33, .9, .38, NC); B.box(.5, .15, .02, 'plastic|#111', -.1, .15, .38, NC); },
  watercooler(B) { B.box(.35, .95, .35, 'plastic|#f4f4f4', 0, 0, 0); B.cyl(.15, .15, .4, 'glass|#7fc8ff', 0, .95, 0); B.box(.06, .04, .06, 'plastic|#38b6e8', -.06, .7, .18, NC); B.box(.06, .04, .06, 'plastic|#e53950', .06, .7, .18, NC); },
  bench(B, len = 1.8, c = '#8a5a35') { B.box(len, .06, .45, 'wood|' + c, 0, .42, 0); B.box(len, .4, .06, 'wood|' + c, 0, .5, -.2, NC); for (const s of [-1, 1]) B.box(.06, .42, .4, 'metal|#555', s * (len / 2 - .1), 0, 0, NC); },
  extinguisher(B) { B.cyl(.08, .08, .45, 'paint|#d81b1b', 0, .35, .1, NC); B.box(.06, .06, .12, 'plastic|#111', 0, .82, .1, NC); },
  bigplant(B) { B.cyl(.3, .24, .55, 'plastic|#f1ece4', 0, 0, 0, { col: true }); for (let i = 0; i < 5; i++) B.sphere(.32, 'paint|' + ['#3f8f3a', '#4ea64a', '#367a32'][i % 3], Math.cos(i * 1.3) * .2, .85 + i * .22, Math.sin(i * 1.3) * .2, { sy: 1.3 }); },
  coffeemachine(B) { B.box(.4, .5, .4, 'metal|#2b2b2f', 0, 0, 0, NC); B.box(.2, .06, .1, 'chrome|#ccc', 0, .15, .2, NC); B.cyl(.05, .04, .1, 'plastic|#ffffff', 0, .02, .18); },
  // operating room
  ortable(B) { B.cyl(.22, .3, .8, 'metal|#9aa3ad', 0, 0, 0, { col: true }); B.box(.65, .1, 2, 'metal|#d0d4da', 0, .8, 0); B.box(.62, .06, 1.95, 'fabric|#3fb59a', 0, .9, 0, NC); B.box(.4, .08, .3, 'fabric|#ffffff', 0, .96, -.8, NC); },
  surglamp(B, h) { B.cyl(.04, .04, .6, 'metal|#e8eaee', 0, h - .6, 0); for (const s of [-1, 1]) { B.box(.6, .05, .05, 'metal|#e8eaee', s * .3, h - .65, 0, NC); B.cyl(.38, .26, .14, 'metal|#f4f6f8', s * .55, h - 1.1, 0, NC); B.cyl(.3, .3, .02, 'glow|#ffffff', s * .55, h - 1.12, 0, NC); B.cyl(.03, .03, .45, 'metal|#e8eaee', s * .55, h - 1, 0, NC); } },
  monitor(B) { B.cyl(.25, .25, .05, 'metal|#555', 0, 0, 0); B.cyl(.03, .03, 1.2, 'metal|#999', 0, 0, 0, { col: true }); B.box(.55, .4, .08, 'plastic|#2b2b2f', 0, 1.2, 0, NC); B.box(.48, .32, .01, 'paint|#08130f', 0, 1.24, .045, NC); B.box(.4, .02, .01, 'glow|#3dff8a', 0, 1.38, .05, NC); B.box(.3, .02, .01, 'glow|#ffd23f', -.04, 1.32, .05, NC); B.box(.36, .02, .01, 'glow|#38b6e8', 0, 1.27, .05, NC); },
  tray(B) { B.box(.7, .04, .45, 'chrome|#dde', 0, .9, 0); B.cyl(.02, .02, .9, 'metal|#999', -.3, 0, 0); B.cyl(.02, .02, .9, 'metal|#999', .3, 0, 0); for (let i = 0; i < 6; i++) B.box(.03, .01, .18, 'chrome|#ffffff', -.25 + i * .1, .94, 0, NC); B.box(.2, .03, .15, 'fabric|#3fb59a', .2, .94, .1, NC); },
  anesthesia(B) { B.box(.6, 1, .5, 'metal|#d6dde6', 0, 0, 0); B.box(.5, .35, .05, 'plastic|#2b2b2f', 0, 1.05, -.1, NC); B.box(.42, .25, .01, 'glow|#a9d4ff', 0, 1.1, -.07, NC); for (const [x, c] of [[-.2, '#1a9e4b'], [0, '#ffffff'], [.2, '#38b6e8']]) B.cyl(.07, .07, .7, 'paint|' + c, x, .05, .32, NC); },
  scrubsink(B, len = 2) { B.box(len, .85, .6, 'chrome|#c9ced6', 0, 0, 0); for (let i = 0; i < len / .8; i++) { B.box(.5, .02, .35, 'metal|#9aa3ad', -len / 2 + .45 + i * .8, .86, 0, NC); B.cyl(.02, .02, .35, 'chrome|#eee', -len / 2 + .45 + i * .8, .86, -.22); } B.box(len, .4, .02, 'tile|#ffffff', 0, 1, -.29, NC); },
  // animal shelter
  cattree(B, c = '#d8b48a') { B.box(.7, .08, .7, 'carpet|' + c, 0, 0, 0); B.cyl(.08, .08, 1.5, 'fabric|#c9a77a', 0, 0, 0, { col: true }); B.box(.5, .06, .5, 'carpet|' + c, .1, .7, 0, NC); B.box(.55, .06, .55, 'carpet|' + c, -.05, 1.5, 0, NC); B.box(.4, .3, .4, 'carpet|' + c, -.05, 1.56, 0, NC); },
  petbed(B, c = '#38b6e8', r = .35) { B.cyl(r, r, .12, 'fabric|' + c, 0, 0, 0, NC); B.cyl(r - .08, r - .08, .03, 'fabric|#ffffff', 0, .12, 0, NC); },
  bowls(B) { B.cyl(.12, .09, .07, 'plastic|#e53950', -.15, 0, 0, NC); B.cyl(.12, .09, .07, 'plastic|#38b6e8', .15, 0, 0, NC); B.cyl(.09, .09, .02, 'paint|#8a5a35', -.15, .06, 0, NC); B.cyl(.09, .09, .02, 'glass|#7fc8ff', .15, .06, 0, NC); },
  litter(B) { B.box(.55, .15, .4, 'plastic|#1a9e4b', 0, 0, 0, NC); B.box(.5, .02, .35, 'sand|#e9dcc0', 0, .13, 0, NC); },
  doghouse(B, c = '#c94a3d') { B.box(1, .8, 1.1, 'wood|#d8b48a', 0, 0, 0); B.box(.4, .5, .02, 'paint|#1b1b1b', 0, .05, .56, NC); B.box(.65, .05, 1.2, 'paint|' + c, -.28, .95, 0, { rz: .6, col: false }); B.box(.65, .05, 1.2, 'paint|' + c, .28, .95, 0, { rz: -.6, col: false }); },
  foodbags(B) { for (let i = 0; i < 4; i++) B.box(.35, .55, .2, 'paint|' + ['#ffd23f', '#ff7a3d', '#38b6e8', '#ff9ec9'][i], -.6 + i * .4, 0, 0, NC); addInv(B, 1.6, .6, .25); },
  hoop(B) { for (const s of [-1, 1]) B.cyl(.03, .03, .9, 'paint|#ffffff', s * .45, 0, 0); B.box(.95, .05, .05, 'paint|#e53950', 0, .7, 0, NC); },
  ball(B, c = '#ffd23f') { B.sphere(.1, 'plastic|' + c, 0, .1, 0); },
  lift(B) { B.box(1.8, 2.6, .1, 'chrome|#c9ced6', 0, 0, 0, NC); B.box(.02, 2.5, .12, 'metal|#888', 0, 0, .01, NC); B.box(.2, .3, .06, 'glow|#ffd23f', 1.05, 1.2, 0, NC); },
};
function addInv(B, w, h, d) { B.box(w, h, d, 'paint|#000', 0, 0, 0, { invisible: true }); }

// ---------- the building shell with floors, stairs and a lift ----------
// spec: { n, x, z, rot, W, D, floors, fh, ext, inside, accent, front: [openings on ground floor front], content(L, k, info) }
export function building(sc, spec) {
  scene = sc;
  const { x, z, rot = 0, W, D, floors = 1, fh = 4 } = spec;
  const t = .25, hw = W / 2, hd = D / 2, levels = [], roofB = new Builder();
  const ext = spec.ext, inside = spec.inside || 'plaster|#f8f6f2';
  const n = Math.ceil(fh / .26), run = .3, L = n * run;
  const sx = hw - t - 2.05, SZ0 = -hd + t + .8, SZ1 = SZ0 + L;
  for (let k = 0; k < floors; k++) {
    const Bk = new Builder(), Lk = new X(Bk, x, z, rot), y = k * fh;
    const top = k === 0 ? .12 : y, fy = k === 0 ? 0 : y - .25, ft = k === 0 ? .12 : .25;
    // floor (with a hole for the stairs you came up)
    const holeX0 = k % 2 ? sx : sx + 1;
    const rect = [-hw + t, hw - t, -hd + t, hd - t];
    const parts = k === 0 ? [rect] : cutHole(rect, [holeX0, holeX0 + 1, SZ0, SZ1]);
    for (const [a, b, c, d] of parts) { Lk.box(b - a, ft, d - c, spec.floor || 'tile|#f4f1ec', (a + b) / 2, fy, (c + d) / 2, { kind: 'floor' }); if (k) Lk.box(b - a, .02, d - c, 'plaster|#ffffff', (a + b) / 2, fy - .02, (c + d) / 2, NC); }
    // outside walls with windows
    const win = len => { const o = [], m = Math.floor((len - 2) / 3.4); for (let i = 0; i < m; i++) o.push({ at: -len / 2 + (len - (m - 1) * 3.4) / 2 + i * 3.4, w: 2.2, y0: .9, y1: Math.min(fh - .6, 3), glass: 1 }); return o; };
    const wh = fh - (top - y);
    let front = win(W);
    if (k === 0) { const fo = spec.front || [{ at: 0, w: 2.6, y0: 0, y1: 2.9 }]; front = front.filter(o => !fo.some(f => Math.abs(o.at - f.at) < (o.w + f.w) / 2 + .3)).concat(fo); }
    wall(Lk, 'x', -hw, hw, hd - t / 2, top, wh, t, ext, front, inside, 1);
    wall(Lk, 'x', -hw, hw, -hd + t / 2, top, wh, t, ext, win(W).filter(o => o.at > -hw + 1.5 && o.at < sx - 3.5), inside, -1);
    wall(Lk, 'z', -hd + t, hd - t, -hw + t / 2, top, wh, t, ext, win(D - 2 * t), inside, -1);
    wall(Lk, 'z', -hd + t, hd - t, hw - t / 2, top, wh, t, ext, win(D - 2 * t).filter(o => o.at > SZ1 + 1.2), inside, 1);
    // stairs up from this floor
    if (k < floors - 1) {
      const laneX = (k % 2 ? sx + 1 : sx) + .5, up = k % 2 === 0, rise = (y + fh - top) / n;
      for (let i = 0; i < n; i++) {
        const zz = up ? SZ1 - (i + .5) * run : SZ0 + (i + .5) * run;
        Lk.box(.98, rise, run + .01, 'tile|#e6e1da', laneX, top + i * rise, zz, { kind: 'stair' });
        Lk.box(.98, top + i * rise - fy, run, 'plaster|#efe8dc', laneX, fy, zz, NC);
      }
    }
    if (k > 0) {
      const closed = (k - 1) % 2 === 0 ? SZ1 : SZ0, side = holeX0 === sx ? sx + 1 : sx;
      Lk.box(1, 1, .05, 'chrome|#aab', holeX0 + .5, top, closed); Lk.box(.05, 1, L, 'chrome|#aab', side, top, (SZ0 + SZ1) / 2);
    }
    // lift beside the stairs
    const lx = sx - 1.6, lz = -hd + t + .06;
    E.lift(Lk.at(lx, lz));
    const [wx, wz] = new X(null, x, z, rot).pt(lx, lz + 1.1);
    lifts.push({ b: spec.n, k, x: wx, z: wz, y: top });
    // floor name on the wall by the lift
    if (spec.floorNames) { const [px, pz] = new X(null, x, z, rot).pt(lx - 2.2, lz + .08); const pl = plaque(spec.floorNames[k], spec.accent, px, top + 2, pz, rot, 3.4, .85); Bk.extra = (Bk.extra || []).concat(pl); }
    // lights
    for (let i = -1; i <= 1; i += 2) for (let j = -1; j <= 1; j += 2) F.light(Lk.at(i * hw / 2, j * hd / 2), y + fh);
    spec.content && spec.content(new X(Bk, x, z, rot, top), k, { hw, hd, sx, SZ0, SZ1, top: 0, fh: fh - (top - y), t, y });
    if (!spec.noDecor) pubDecor(new X(Bk, x, z, rot, top), k, { hw, hd, t, fh: fh - (top - y) }, spec);
    for (const [role, lx, lz, kk = 0, face = 0, shop] of spec.staff || []) if (kk === k) { const [wx, wz] = new X(null, x, z, rot).pt(lx, lz); staffSpots.push({ role, x: wx, z: wz, y: top, face: rot + face, b: spec.n, shop }); }
    levels.push(Bk);
  }
  // flat roof with parapet
  const RL = new X(roofB, x, z, rot), H = floors * fh;
  RL.box(W, .3, D, 'asphalt|#8a8a8a', 0, H - .05, 0, NC);
  RL.box(W + .3, .9, .3, spec.trimKey || 'paint|#ffffff', 0, H, hd, NC); RL.box(W + .3, .9, .3, spec.trimKey || 'paint|#ffffff', 0, H, -hd, NC);
  RL.box(.3, .9, D, spec.trimKey || 'paint|#ffffff', hw, H, 0, NC); RL.box(.3, .9, D, spec.trimKey || 'paint|#ffffff', -hw, H, 0, NC);
  for (let i = 0; i < 2; i++) RL.box(1.6, 1, 1.2, 'metal|#bfc4ca', -hw / 2 + i * hw, H + .2, -hd / 2, NC);
  spec.roofExtra && spec.roofExtra(RL, H);

  const root = new THREE.Group(); scene.add(root);
  const detail = new THREE.Group(); root.add(detail);
  const lv = levels.map(b => b.build(detail));
  const roof = roofB.build(detail);
  // far-away stand-in
  const PB = new Builder(), PL = new X(PB, x, z, rot);
  PL.box(W, H, D, ext, 0, 0, 0, NC); PL.box(W + .3, .9, D + .3, spec.trimKey || 'paint|#ffffff', 0, H, 0, NC);
  const proxy = PB.build(root); proxy.visible = false;
  const X0 = new X(null, x, z, rot), [ax, az] = X0.pt(-hw, -hd), [bx, bz] = X0.pt(hw, hd);
  const [dx, dz] = X0.pt(0, hd + 4);
  const b = { name: spec.n, x, z, rot, floors, H: fh, levels: lv, roof, detail, proxy, box: { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) }, door: { x: dx, z: dz }, spec };
  if (spec.counter) { const [cx, cz] = X0.pt(...spec.counter); b.counter = { x: cx, z: cz }; }
  buildings.push(b);
  return b;
}

// ---------- the town's buildings with their insides ----------
export function buildPublic(sc, places, signFn) {
  scene = sc;
  const add = (spec) => { const b = building(sc, spec); const sw = Math.min(14, Math.max(7, spec.W * .55)); const [px, pz] = new X(null, spec.x, spec.z, spec.rot || 0).pt(0, spec.D / 2 + .1); const sm = signFn(spec.n, spec.accent, px, (spec.floors || 1) * (spec.fh || 4) + .5 + sw / 8, pz, spec.rot || 0, sw, sw / 4); b.roof.attach(sm); places.push({ n: spec.n, door: b.door, shop: spec.shop, counter: b.counter, building: b }); return b; };
  const canopy = (L, info, c) => { L.box(4.6, .2, 2.4, 'paint|' + c, 0, 3.1, info.hd + 1.2, NC); L.box(3.2, .12, 3, 'sidewalk|#e0ddd6', 0, 0, info.hd + 1.5, NC); };

  // HOSPITAL: 5 floors
  const hwH = 13;
  add({ n: 'Hospital', x: -40, z: -26, rot: 0, W: 26, D: 18, floors: 5, fh: 4, ext: 'plaster|#f7f7f7', accent: '#e53950', floor: 'tile|#eef3f6', staff: [['receptionist', -4, 1.7], ['doctor', 2.5, 0, 0, Math.PI / 2], ['midwife', -hwH + 4, -3.6, 1], ['nurse', 5, 2.2, 1], ['surgeon', -9.9, -3.6, 2, Math.PI], ['nurse', -6, 1.6, 2], ['doctor', -4, -3.4, 2, Math.PI], ['xray', -3, 4.9, 3, Math.PI], ['doctor', 2, -2, 4], ['nurse', 4, 2.2, 4]], posters: [['Wash your hands', '#38b6e8', 'cross'], ['Get well soon!', '#ff4f9a', 'heart'], ['Eat your veggies', '#1a9e4b', 'star'], ['Quiet please', '#7a4cff', 'star'], ['Drink water', '#0ea5e9', 'heart'], ['Smile!', '#f59e0b', 'star']],
    floorNames: ['Floor 1 · Lobby', 'Floor 2 · Babies', 'Floor 3 · Emergency and operations', 'Floor 4 · X-ray', 'Floor 5 · Patients'],
    roofExtra: (R, H) => { R.cyl(4, 4, .06, 'paint|#3a3d44', -3, H + .25, 0, { seg: 24 }); R.box(.6, .02, 4, 'paint|#ffffff', -4, H + .32, 0, NC); R.box(.6, .02, 4, 'paint|#ffffff', -2, H + .32, 0, NC); R.box(2, .02, .6, 'paint|#ffffff', -3, H + .32, 0, NC); },
    content(L, k, I) {
      const { hw, hd, top } = I;
      if (k === 0) {
        canopy(L, I, '#e53950');
        E.reception(L.at(-4, 2.5), 4); L.box(.6, .6, .1, 'glow|#ff3b55', -4, top + 2.2, -hd + .4, NC);
        for (let i = 0; i < 3; i++) E.chairs(L.at(-hw + 3.2, -3 + i * 2, 0), 5, '#38b6e8');
        F.plant(L.at(-hw + .8, hd - .8)); F.plant(L.at(4, hd - .8)); E.wheelchair(L.at(3, -2)); E.wheelchair(L.at(4, -2));
        F.tv(L.at(-hw + .6, -6.5, Math.PI / 2)); F.sofa(L.at(5, 3, Math.PI), '#9fd3ff');
        E.vending(L.at(-hw + .65, 4.6, Math.PI / 2)); E.watercooler(L.at(-hw + .5, 6, Math.PI / 2)); E.bigplant(L.at(2.2, hd - .8));
        E.mat(L.at(6.5, -4.5), 3, 2.2, '#ffe0ef'); F.toys(L.at(6, -4.5)); D.teddy(L.at(7.2, -4.2)); D.bin(L.at(-1.8, hd - .6));
      } else if (k === 1) {
        // delivery rooms with curtains, and a glass nursery full of cribs
        for (let i = 0; i < 3; i++) { E.hbed(L.at(-hw + 1.5 + i * 3, -hd + 1.6), ['#ffc6dd', '#bfe9ff', '#fff3b0'][i]); E.curtain(L.at(-hw + 3 + i * 3, -hd + 1.6, Math.PI / 2), 2.6, '#ffd6e8'); E.iv(L.at(-hw + .6 + i * 3, -hd + .8)); }
        L.box(10, 2.6, .08, 'glass|#cfefff', -3, top, 0, { kind: 'glass' }); L.box(.1, 2.6, 6, 'glass|#cfefff', 2, top, 3, { kind: 'glass' });
        for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) E.crib(L.at(-hw + 1.6 + c * 1.6, 1.4 + r * 2.1), ['#ff9ec9', '#9fd3ff', '#fff3b0', '#b5ead7'][(r + c) % 4]);
        F.armchair(L.at(.5, 4.5, -Math.PI / 2), '#ffd6a5'); F.rug(L.at(-3, 3.8), 9, 5, '#fff0f7');
        E.reception(L.at(5, 3), 3, '#ffe0ef');
      } else if (k === 2) {
        // two operating rooms behind green walls, a scrub sink between their doors
        const zf = -1.5, x0 = -hw + .25, xm = -7, x1 = -1, wk = 'tile|#d7efe6';
        wall(L, 'x', x0, x1, zf, top, I.fh - .05, .15, wk, [{ at: -10.6, w: 1.6, y0: 0, y1: 2.5 }, { at: -3.4, w: 1.6, y0: 0, y1: 2.5 }, { at: -8.4, w: 1.2, y0: 1, y1: 2.2, glass: 1 }, { at: -5.4, w: 1.2, y0: 1, y1: 2.2, glass: 1 }]);
        wall(L, 'z', -hd + .25, zf, xm, top, I.fh - .05, .15, wk, []);
        wall(L, 'z', -hd + .25, zf, x1, top, I.fh - .05, .15, wk, []);
        [-9.9, -4].forEach((cx, i) => {
          const cz = -5.2;
          L.box(5.6, .01, 7.1, 'tile|#cfe9df', cx, top + .005, cz + .05, NC);
          E.ortable(L.at(cx, cz)); E.surglamp(L.at(cx, cz), I.fh); E.monitor(L.at(cx + 1.3, cz - 1.3, -Math.PI / 4)); E.anesthesia(L.at(cx - 1.4, cz - 1.8));
          E.tray(L.at(cx + 1.2, cz + .8, -Math.PI / 2)); E.iv(L.at(cx - 1, cz + .9)); D.bin(L.at(cx + 2.2, cz + 2.6), '#ffd23f');
          L.box(1.2, 1.8, .4, 'metal|#e8eaee', cx - 1.8, top, -hd + .5); L.box(1.1, 1.5, .02, 'glass|#dff4ff', cx - 1.8, top + .2, -hd + .71, NC);
          poster(L, 'Operating Room ' + (i + 1), '#1a9e4b', 'cross', cx + (i ? .6 : -.7), 2.9, zf + .09, 0, .55);
        });
        E.scrubsink(L.at(-7, zf + .38), 1.6);
        // emergency beds along the back wall, a nurse station and a trolley bed
        for (let i = 0; i < 2; i++) { E.hbed(L.at(.2 + i * 3, -hd + 1.6), '#a9d4ff'); E.iv(L.at(-.6 + i * 3, -hd + .8)); E.monitor(L.at(1 + i * 3, -hd + .7)); }
        E.curtain(L.at(1.7, -hd + 1.6, Math.PI / 2), 2.6);
        E.reception(L.at(-6, 2.4), 4, '#d7efe6'); E.coffeemachine(new X(L, -4.6, 2.4, 0, 1.16));
        E.hbed(L.at(5, 3, Math.PI / 2), '#ffd6a5'); E.wheelchair(L.at(2, 2)); E.desk(L.at(4, 5.6)); E.chairs(L.at(-hw + 3, 6.5, Math.PI), 4, '#1a9e4b');
        E.monitor(L.at(6.8, 1.4, Math.PI)); E.watercooler(L.at(hw - 3, hd - .5, Math.PI));
        L.box(.08, 1.2, .08, 'wood|#c08850', -1.5, top + .8, 4.2, NC); L.box(.08, 1.2, .08, 'wood|#c08850', -1.1, top + .8, 4.2, NC); // crutches
      } else if (k === 3) {
        for (let i = 0; i < 2; i++) { E.xray(L.at(-hw + 3 + i * 6, -hd + 3)); L.box(.15, 2.4, 3.5, 'metal|#9aa3ad', -hw + 6 + i * 6, top, -hd + 2.5); E.lightbox(L.at(-hw + 3 + i * 6, -hd + .3)); }
        E.desk(L.at(-3, 4)); E.chairs(L.at(-hw + 3, 5, Math.PI), 4, '#7a4cff'); E.wheelchair(L.at(1, 4));
        E.vending(L.at(-hw + .65, 1.5, Math.PI / 2), '#38b6e8'); E.bigplant(L.at(4, hd - .8)); E.bench(L.at(1, hd - .6, Math.PI), 2.4, '#7a4cff');
      } else {
        for (let i = 0; i < 4; i++) { const px = -hw + 2 + i * 4; E.hbed(L.at(px, -hd + 1.6), ['#ffd6a5', '#b5ead7', '#c9a8ff', '#ffc6dd'][i]); E.iv(L.at(px - .9, -hd + .8)); L.box(.12, 2.8, 4, 'plaster|#f0f4f8', px + 2, top, -hd + 2.2); F.plant(L.at(px + 1.2, -hd + .6)); }
        F.sofa(L.at(-3, 4.5, Math.PI), '#9fd3ff'); F.tv(L.at(-3, 2, 0)); E.reception(L.at(4, 3), 3);
        E.watercooler(L.at(hw - 3, hd - .5, Math.PI)); E.bigplant(L.at(-hw + .8, hd - .8)); F.armchair(L.at(-6.5, 4.5, Math.PI), '#ffd6a5'); D.vase(new X(L, 4.8, 3, 0, 1.16));
      }
    } });

  // POLICE
  add({ n: 'Police', x: -42, z: 26, rot: Math.PI, W: 20, D: 14, floors: 2, fh: 4, ext: 'brick|#d6dbe6', accent: '#1d3e8a', floor: 'tile|#dfe4ec', floorNames: ['Front desk and jail', 'Police offices'], staff: [['police', 0, 1.2], ['police', -2.4, 2.2, 1, Math.PI]], posters: [['Stay safe', '#1d3e8a', 'star'], ['Buckle up!', '#e53950', 'star'], ['Be kind', '#1a9e4b', 'heart'], ['Wanted: cookie thief', '#f59e0b', 'star']],
    content(L, k, I) {
      const { hw, hd, top } = I;
      if (k === 0) {
        canopy(L, I, '#1d3e8a');
        E.reception(L.at(0, 2), 5, '#d9e2f2'); E.chairs(L.at(-6, 4.5, Math.PI), 4, '#1d3e8a');
        // three jail cells along the back-left
        for (let i = 0; i < 3; i++) { const cx = -hw + 1.6 + i * 2.6; E.bars(L.at(cx, -hd + 2.8), 2.6, 3); L.box(.12, 3, 2.6, 'plaster|#c9ced6', cx + 1.3, top, -hd + 1.5); L.box(.7, .4, 1.8, 'metal|#8a8f99', cx - .6, top, -hd + 1.3); }
        E.desk(L.at(3, -1, Math.PI)); E.desk(L.at(5.5, -1, Math.PI)); E.lockers(L.at(-hw + 1.4, 1.5, Math.PI / 2), 4, '#1d3e8a');
        E.watercooler(L.at(hw - 3, hd - .5, Math.PI)); E.bigplant(L.at(-hw + .8, hd - .8)); E.bench(L.at(4.5, 4.8, Math.PI), 2);
      } else {
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) E.desk(L.at(-6 + i * 3.6, -1 + j * 3, Math.PI));
        F.dining(L.at(2.5, 3)); E.board(L.at(2.5, hd - .4, Math.PI), 3); F.plant(L.at(-hw + .8, hd - .8));
        E.coffeemachine(new X(L, 3, 3.1, 0, .78)); E.vending(L.at(hw - 3.2, hd - .6, Math.PI), '#1d3e8a'); E.watercooler(L.at(5.2, hd - .5, Math.PI));
      }
    } });

  // FIRE STATION: big garage doors you can drive through
  add({ n: 'Fire Station', x: -15, z: 26, rot: Math.PI, W: 22, D: 14, floors: 2, fh: 4.4, ext: 'brick|#c94a3d', accent: '#b71c1c', floor: 'tile|#cfd3d8', front: [{ at: -6, w: 4.4, y0: 0, y1: 3.8 }, { at: 1.5, w: 4.4, y0: 0, y1: 3.8 }, { at: 6.5, w: 1.6, y0: 0, y1: 2.6 }], floorNames: ['Fire trucks', 'Firefighter home'], staff: [['firefighter', 4, -4.5], ['firefighter', 3, 1.6, 1]], posters: [['Stop drop and roll', '#b71c1c', 'star'], ['Fire safety first', '#ff7a3d', 'cross'], ['Heroes work here', '#1d3e8a', 'heart']],
    content(L, k, I) {
      const { hw, hd, top, fh } = I;
      if (k === 0) {
        for (const gx of [-6, 1.5]) L.box(4.6, .02, 12, 'paint|#ffd23f', gx, top + .005, -1, NC);
        E.lockers(L.at(-hw + .5, -2, Math.PI / 2), 6, '#b71c1c');
        for (let i = 0; i < 5; i++) { L.sphere(.22, 'plastic|#ffd23f', 6.5, top + 1.9, -3 + i * .7, { sy: .7 }); L.box(.5, .9, .2, 'fabric|#c8a165', 6.5, top + 1, -3 + i * .7, NC); }
        E.pole(L.at(5, 1), fh + .5); L.cyl(.8, .8, .05, 'paint|#ffd23f', 5, top + .01, 1);
      } else {
        for (let i = 0; i < 3; i++) F.bunk(L.at(-hw + 1 + i * 1.6, -hd + 1.4), '#e53950');
        F.counter(L.at(2, -hd + .6), 4); F.fridge(L.at(4.6, -hd + .6)); F.dining(L.at(1.5, 0)); F.sofa(L.at(-3, 4, Math.PI), '#b71c1c'); F.tv(L.at(-3, 1.6));
        D.plates(new X(L, 1.5, 0, 0, .78)); D.bowl(new X(L, 1.5, 0, 0, .78)); E.vending(L.at(hw - 3.2, hd - .6, Math.PI), '#b71c1c'); F.rug(L.at(-3, 2.8), 3, 2, '#e8c89a'); E.bigplant(L.at(-hw + .8, hd - .8)); F.lamp(L.at(-4.6, 4.3));
      }
    } });

  // HIGH SCHOOL: classrooms on 3 floors
  add({ n: 'High School', x: 26, z: -28, rot: 0, W: 32, D: 18, floors: 3, fh: 4, ext: 'brick|#e8a36a', accent: '#e07b00', floor: 'tile|#f3ece0', floorNames: ['Floor 1 · Grades 8 and 9', 'Floor 2 · Grades 10 and 11', 'Floor 3 · Grade 12 and Art'], staff: [0, 1, 2].flatMap(k => [['teacher', -8.3, -7.6, k], ['teacher', 4.7, -7.6, k]]), posters: [['Read every day', '#e07b00', 'book'], ['Be kind', '#ff4f9a', 'heart'], ['Science fair', '#38b6e8', 'star'], ['Maths is fun', '#7a4cff', 'star'], ['Go team!', '#1a9e4b', 'star'], ['Library', '#f59e0b', 'book']],
    content(L, k, I) {
      const { hw, hd, top } = I;
      if (k === 0) canopy(L, I, '#e07b00');
      // corridor along the front with lockers, two classrooms behind
      wall(L, 'x', -hw + .25, I.sx - 2.6, 3, top, I.fh - .05, .15, 'plaster|#fff7ea', [{ at: -hw / 2 - 2, w: 1.4, y0: 0, y1: 2.4 }, { at: 2, w: 1.4, y0: 0, y1: 2.4 }]);
      wall(L, 'z', -hd + .25, 3, -3.5, top, I.fh - .05, .15, 'plaster|#fff7ea', []);
      E.lockers(L.at(-6, hd - .5, Math.PI), 12, ['#e07b00', '#38b6e8', '#1a9e4b'][k]);
      for (const [cx, w] of [[-hw / 2 - 1.5, 10], [3.5, 9]]) {
        E.board(L.at(cx, -hd + .3), 3.4); E.desk(L.at(cx, -hd + 2.2), '#c79a6a');
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) E.sdesk(L.at(cx - 3 + c * 2, -hd + 4.4 + r * 1.6), ['#e53950', '#38b6e8', '#1a9e4b', '#ffd23f'][(r + c + k) % 4]);
        F.shelf(L.at(cx + w / 2 - 1, 2.4, Math.PI)); D.books(new X(L, cx, -hd + 2.2, 0, .8), 3); D.bin(L.at(cx - w / 2 + 1, -hd + .7));
        D.clock(L.at(cx + 2.4, -hd + .27), 2.9);
      }
      E.watercooler(L.at(-10.2, hd - .45, Math.PI)); E.bench(L.at(2.4, hd - .55, Math.PI), 2); E.vending(L.at(7, hd - .6, Math.PI), ['#e07b00', '#38b6e8', '#1a9e4b'][k]); E.bigplant(L.at(4.8, hd - .7));
    } });

  // DAYCARE
  add({ n: 'Daycare', x: 26, z: 26, rot: Math.PI, W: 16, D: 12, floors: 1, fh: 4.4, ext: 'plaster|#fff1a8', accent: '#f59e0b', floor: 'wood|#e8c89a', staff: [['daycare', 0, 0], ['daycare', -4, 3.5, 0, Math.PI]], posters: [['Sharing is caring', '#ff4f9a', 'heart'], ['ABC 123', '#38b6e8', 'star'], ['Nap time', '#7a4cff', 'star']],
    content(L, k, I) {
      const { hw, hd, top } = I; canopy(L, I, '#f59e0b');
      E.mat(L.at(-3, -1.5), 5, 4, '#a0e7e5'); E.mat(L.at(2, -2), 4, 3, '#ffd6e8');
      for (let i = 0; i < 4; i++) E.crib(L.at(-hw + 1, -hd + 1.2 + i * 1.3, Math.PI / 2), ['#ff9ec9', '#9fd3ff', '#fff3b0', '#b5ead7'][i]);
      for (const [tx, tz] of [[-2, 2.5], [2, 2.5]]) { L.box(1.2, .05, .8, 'plastic|#ffd23f', tx, top + .5, tz); for (const s of [-1, 1]) L.box(.35, .3, .35, 'plastic|#ff4f9a', tx + s * .8, top, tz); }
      F.toys(L.at(-3, -1.5)); F.toys(L.at(2, -2)); E.beanbag(L.at(4.5, 3), '#7a4cff'); E.beanbag(L.at(5.4, 3.2), '#ff4f9a');
      L.box(1, 1, 1, 'plastic|#38b6e8', 4, top, -4); L.box(.7, .08, 1.8, 'plastic|#ffd23f', 4, top + .45, -2.8, NC);
      F.shelf(L.at(-hw + .5, 1, Math.PI / 2)); F.plant(L.at(hw - .8, hd - .8));
      D.teddy(L.at(-2.4, -1)); D.teddy(L.at(2.5, -1.6), '#ff9ec9'); D.toybox(L.at(-6, 4.6, Math.PI)); E.ball(L.at(0, 0), '#e53950'); E.ball(L.at(1, 1.2), '#38b6e8'); D.basket(L.at(hw - 1, 1));
    } });

  // SHOPS
  const shopSpec = (n, x, z, rot, W, D, ext, accent, shop, fill, posters) => add({ n, x, z, rot, W, D, floors: 1, fh: 5, ext, accent, shop, posters, staff: [[{ grocery: 'cashier', squishy: 'squish', happy: 'happy' }[shop] || 'cashier', W / 2 - 3.2, D / 2 - 3.85, 0, 0, shop]], floor: 'tile|#f7f5f2', counter: [W / 2 - 3.2, D / 2 - 3],
    front: [{ at: 0, w: 2.6, y0: 0, y1: 3 }, { at: -W / 4 - .5, w: W / 2 - 3.5, y0: .4, y1: 3.6, glass: 1 }, { at: W / 4 + .5, w: W / 2 - 3.5, y0: .4, y1: 3.6, glass: 1 }],
    content(L, k, I) {
      const { hw, hd, top } = I;
      for (let i = 0; i < 6; i++) L.box(W / 6 - .05, .15, 2.2, 'paint|' + (i % 2 ? '#ffffff' : accent), -hw + (i + .5) * W / 6, 4.1, hd + 1.1, NC);
      L.box(3.2, .12, 3, 'sidewalk|#e0ddd6', 0, 0, hd + 1.5, NC);
      E.checkout(L.at(hw - 3.2, hd - 3, Math.PI)); E.bigplant(L.at(-2.2, hd - .8)); fill(L, I);
    } });
  shopSpec('Grocery Store', 57, -25, 0, 18, 14, 'plaster|#e9f7e6', '#1a9e4b', 'grocery', (L, I) => {
    for (let i = 0; i < 3; i++) E.shelf(L.at(-5 + i * 3.2, -1, Math.PI / 2), 6, .9, 1.7);
    E.cooler(L.at(-2, -I.hd + .7), 9); E.checkout(L.at(-I.hw + 3.5, I.hd - 3, Math.PI));
    for (let i = 0; i < 3; i++) L.box(1.2, .8, .8, 'wood|#c08850', -I.hw + 1.2, I.top, -2 + i * 1.6), L.sphere(.3, 'plastic|' + ['#e53950', '#ffd23f', '#1a9e4b'][i], -I.hw + 1.2, I.top + 1, -2 + i * 1.6);
    for (let i = 0; i < 4; i++) L.box(.5, .4, .7, 'metal|#cfd3d8', 1.5 + i * .55, I.top, I.hd - 1.2);
  }, [['Fresh fruit', '#1a9e4b', 'heart'], ['Sale!', '#e53950', 'star'], ['Bread baked today', '#f59e0b', 'star']]);
  shopSpec('Squishy Store', 57, 25, Math.PI, 14, 12, 'plaster|#ffe0ef', '#ff4f9a', 'squishy', (L, I) => {
    for (let i = 0; i < 3; i++) { E.table(L.at(-3.5 + i * 3, -.5), 2, 1, '#ffffff'); E.squish(L.at(-3.5 + i * 3, -.5), 12, 2); }
    E.shelf(L.at(0, -I.hd + .6), 10, .5, 2, ['#ff9ec9', '#a0e7e5', '#fff3b0', '#c9a8ff', '#ffffff']);
  }, [['New squishies!', '#ff4f9a', 'heart'], ['Squeeze me', '#7a4cff', 'star']]);
  shopSpec('Happy Life Store', 83, -25, 0, 16, 12, 'plaster|#efe6ff', '#7a4cff', 'happy', (L, I) => {
    for (let i = 0; i < 2; i++) E.shelf(L.at(-3 + i * 4, -1, Math.PI / 2), 5, .7, 1.6, ['#7a4cff', '#ff9ec9', '#ffd23f', '#38b6e8', '#ffffff']);
    E.shelf(L.at(0, -I.hd + .6), 12, .5, 2.2, ['#c9a8ff', '#ff4f9a', '#a0e7e5', '#ffd23f']);
    E.table(L.at(4, 0), 1.6, 1.6); E.squish(L.at(4, .3), 8, 1.4);
  }, [['Be happy', '#7a4cff', 'heart'], ['Gifts for everyone', '#ff4f9a', 'star']]);
  // CAR PLACE: a showroom with a wide door so you can drive the cars out
  add({ n: 'Car Place', x: 84, z: 27, rot: Math.PI, W: 22, D: 16, floors: 1, fh: 6, ext: 'plaster|#e3e7ec', accent: '#2a1b3d', shop: 'cars', floor: 'tile|#fafafa', counter: [7, -5], staff: [['sales', 7, -5.8, 0, 0, 'cars']], posters: [['New cars!', '#2a1b3d', 'star'], ['Drive safe', '#e53950', 'heart']],
    front: [{ at: -2, w: 7, y0: 0, y1: 4 }, { at: 6, w: 6, y0: .4, y1: 5, glass: 1 }, { at: -8.3, w: 3.4, y0: .4, y1: 5, glass: 1 }],
    content(L, k, I) {
      const { hw, hd } = I;
      L.box(7.4, .25, 2.4, 'paint|#2a1b3d', -2, 4.3, hd + 1.2, NC);
      for (const [px, pz] of [[-6, -3], [0, -3.5], [5, 2]]) { E.podium(L.at(px, pz)); const [wx, wz] = new X(null, 84, 27, Math.PI).pt(px, pz); showroom.push({ x: wx, z: wz }); }
      E.reception(L.at(7, -5), 3, '#2a1b3d'); F.sofa(L.at(-hw + 1, 4, Math.PI / 2), '#2a2d33'); F.plant(L.at(hw - .8, hd - .8));
      E.watercooler(L.at(9.5, -7.2)); E.coffeemachine(new X(L, 8, -5, 0, 1.16)); F.coffee(L.at(-hw + 2.3, 4)); E.bigplant(L.at(-hw + .8, hd - .8));
    } });

  // ANIMAL SHELTER: cats inside, dogs inside and in a fenced yard
  const SX = -142, SZ = -62, SR = Math.PI / 2, SW = new X(null, SX, SZ, SR);
  const area = (kind, n, x0, x1, z0, z1, y) => { const [ax, az] = SW.pt(x0, z0), [bx, bz] = SW.pt(x1, z1); animalAreas.push({ kind, n, y, x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) }); };
  add({ n: 'Animal Shelter', x: SX, z: SZ, rot: SR, W: 18, D: 12, floors: 1, fh: 4.2, ext: 'siding|#ffe2b8', accent: '#ff7a3d', floor: 'tile|#f3ece0', trimKey: 'paint|#ff7a3d', staff: [['carer', 5.2, 2.2], ['carer', 13, 0, 0, Math.PI / 2]],
    posters: [['Adopt a friend', '#ff7a3d', 'paw'], ['Pets need love', '#38b6e8', 'paw'], ['Be gentle', '#ff4f9a', 'heart']],
    content(L, k, I) {
      const { hw, hd, top } = I; canopy(L, I, '#ff7a3d');
      // cat room behind a low white fence with an opening
      wall(L, 'x', -hw + .25, -2, 1, top, 1, .1, 'wood|#ffffff', [{ at: -5, w: 1.3, y0: 0, y1: 1 }]);
      wall(L, 'z', -hd + .25, 1, -2, top, 1, .1, 'wood|#ffffff', []);
      E.mat(L.at(-5.4, -2.4), 6.6, 6.5, '#ffe0ef');
      E.cattree(L.at(-8, -5)); E.cattree(L.at(-3, -5), '#c9a8ff'); E.petbed(L.at(-6, -5.1), '#ff9ec9', .3); E.petbed(L.at(-4.6, -5.1), '#a0e7e5', .3);
      E.litter(L.at(-8.2, -.6)); E.bowls(L.at(-6.3, .4)); E.ball(L.at(-4, -2), '#ff4f9a'); E.ball(L.at(-6, -3), '#ffd23f');
      // dog room
      wall(L, 'x', -2, 3.8, 1, top, 1, .1, 'wood|#ffffff', [{ at: 1, w: 1.3, y0: 0, y1: 1 }]);
      wall(L, 'z', -hd + .25, 1, 3.8, top, 1, .1, 'wood|#ffffff', []);
      E.mat(L.at(.9, -2.4), 5.6, 6.5, '#d8f0ff');
      E.petbed(L.at(-.8, -5), '#38b6e8', .45); E.petbed(L.at(2.6, -5), '#1a9e4b', .45); E.bowls(L.at(.9, -5.3)); E.ball(L.at(.5, -1), '#e53950');
      // lobby
      E.reception(L.at(5.2, 3), 3, '#ffd6a5'); E.foodbags(L.at(hw - .45, -1.5, -Math.PI / 2)); E.bench(L.at(-5, 5.2, Math.PI), 2.2, '#ff7a3d');
      E.bigplant(L.at(-hw + .8, hd - .8)); E.watercooler(L.at(hw - .5, 1.2, -Math.PI / 2)); D.bin(L.at(-2.4, hd - .6));
      for (let i = 0; i < 4; i++) D.photo(new X(L, 4.2 + i * .35, 2.9, 0, 1.16), ['#ff9ec9', '#ffd23f', '#a0e7e5', '#c9a8ff'][i]);
      // fenced yard on the side, with a gate at the front
      const fy = -.12;
      wall(L, 'x', hw, 21, -6, fy, 1.1, .1, 'wood|#ffffff', []);
      wall(L, 'x', hw, 21, 6, fy, 1.1, .1, 'wood|#ffffff', [{ at: 15, w: 1.8, y0: 0, y1: 1.1 }]);
      wall(L, 'z', -6, 6, 21, fy, 1.1, .1, 'wood|#ffffff', []);
      E.doghouse(new X(L, 19.6, -4.4, -Math.PI / 2, fy)); E.doghouse(new X(L, 19.6, -1.6, -Math.PI / 2, fy), '#1d3e8a');
      E.hoop(new X(L, 14, -2, Math.PI / 2, fy)); E.hoop(new X(L, 16.5, -2, Math.PI / 2, fy));
      E.bowls(new X(L, 10, 4.6, 0, fy)); E.bench(new X(L, 11.5, -5.5, 0, fy), 1.8); E.ball(new X(L, 13, 2, 0, fy)); E.ball(new X(L, 17, 3.5, 0, fy), '#38b6e8');
      // path from the road
      L.box(2.4, .17, 13.6, 'sidewalk|#e0ddd6', 0, fy, hd + 3 + 6.8, NC);
      L.box(1.8, .17, 5, 'sidewalk|#e0ddd6', 15, fy, 8.5, NC); L.box(13.2, .17, 1.6, 'sidewalk|#e0ddd6', 8.4, fy, 11, NC);
      area('cat', 5, -8.2, -2.6, -5.2, .4, .12);
      area('dog', 2, -1.4, 3.2, -5.2, .4, .12);
      area('dog', 5, 9.8, 20.2, -5.2, 5.2, 0);
    } });
  { const [ax, az] = SW.pt(-10, -8), [bx, bz] = SW.pt(22, 23); noTrees.push({ x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) }); }

  // REAL ESTATE OFFICE: buy and sell houses
  add({ n: 'Real Estate', x: -14, z: -26, rot: 0, W: 14, D: 12, floors: 1, fh: 4.2, ext: 'plaster|#fff4e0', accent: '#e07b00', floor: 'wood|#d8b48a', shop: 'realestate', counter: [0, 1.2],
    staff: [['agent', 0, -.4, 0, 0, 'realestate'], ['agent', -4.2, -2.6, 0, Math.PI / 2, 'realestate']],
    posters: [['Homes for sale', '#e07b00', 'star'], ['Your dream house', '#38b6e8', 'heart'], ['Sold!', '#1a9e4b', 'star']],
    content(L, k, I) {
      const { hw, hd } = I; canopy(L, I, '#e07b00');
      E.desk(L.at(0, .5, Math.PI)); F.chair(L.at(-.4, 1.4, Math.PI)); F.chair(L.at(.4, 1.4, Math.PI));
      E.desk(L.at(-3.4, -2.6, -Math.PI / 2)); E.chairs(L.at(4, 4.6, Math.PI), 3, '#e07b00'); F.sofa(L.at(hw - 1.2, 1, -Math.PI / 2), '#e8c89a');
      F.coffee(L.at(hw - 2.6, 1, Math.PI / 2)); E.bigplant(L.at(-hw + .8, hd - .8)); E.watercooler(L.at(2.6, -hd + .5)); E.coffeemachine(new X(L, 1.6, -hd + .5, 0, 0));
      E.board(L.at(0, -hd + .3), 3.2); F.rug(L.at(0, 1.4), 3.4, 2.4, '#fff0d6');
      // little model house on the desk
      L.box(.4, .25, .3, 'paint|#ffd1dc', .5, .8, .5, NC); L.box(.46, .18, .34, 'paint|#a33a32', .5, 1.05, .5, NC);
    } });
  // HARDWARE STORE: tools, wood, paint and furniture to build your home
  add({ n: 'Hardware Store', x: -138, z: 0, rot: Math.PI / 2, W: 20, D: 14, floors: 1, fh: 5, ext: 'brick|#9aa3ad', accent: '#ff7a3d', floor: 'tile|#d6d2cc', shop: 'hardware', counter: [6, 3.2], trimKey: 'paint|#ff7a3d',
    staff: [['builder', 6, 2.35, 0, 0, 'hardware'], ['builder', -4, -1, 0, Math.PI / 2, 'hardware']],
    posters: [['Build your home', '#ff7a3d', 'star'], ['Tools for everyone', '#1d3e8a', 'star'], ['Safety first', '#ffd23f', 'cross']],
    content(L, k, I) {
      const { hw, hd } = I; canopy(L, I, '#ff7a3d');
      E.checkout(L.at(6, 3.2, Math.PI));
      for (let i = 0; i < 3; i++) E.shelf(L.at(-7 + i * 3, -2.2, Math.PI / 2), 5, .8, 2, ['#9aa3ad', '#ff7a3d', '#ffd23f', '#3a3d44', '#c08850', '#1d3e8a']);
      // wood planks and paint tins
      for (let i = 0; i < 6; i++) L.box(3, .08, .2, 'wood|#d8b48a', -2, .1 + i * .09, -hd + .5 + (i % 2) * .22, NC);
      L.box(3.2, .62, .6, 'wood|#c08850', -2, 0, -hd + .6, { invisible: true });
      for (let i = 0; i < 10; i++) L.cyl(.13, .13, .26, 'paint|' + ['#e53950', '#38b6e8', '#ffd23f', '#1a9e4b', '#ff9ec9', '#ffffff', '#7a4cff', '#ff7a3d', '#2a1b3d', '#b5ead7'][i], 2.5 + (i % 5) * .32, (i < 5 ? 0 : .27), -hd + .5);
      // showroom furniture you can buy
      F.sofa(L.at(4.5, -2.2, 0), '#6c8fbf'); F.bed(L.at(7.6, -4.2, 0), '#ff9ec9'); F.lamp(L.at(3.2, -3.6)); E.bigplant(L.at(hw - .8, hd - .8)); F.rug(L.at(5, -2.6), 3, 2.2, '#ffd6a5');
      // path to the road
      L.box(2.4, .17, 12.2, 'sidewalk|#e0ddd6', 0, -.12, hd + 3 + 6.1, NC);
    } });
  { const X0 = new X(null, -138, 0, Math.PI / 2), [ax, az] = X0.pt(-11, -8), [bx, bz] = X0.pt(11, 22); noTrees.push({ x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) }); }
}
