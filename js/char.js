// People: smooth rounded characters with faces, hair styles, outfits and job hats.
import * as THREE from 'three';
import { faceTexture, textTexture } from './tex.js';

export const SKIN = ['#fbe1cc', '#f2c39b', '#d9a066', '#a86b3c', '#6b4226'];
export const HAIR = ['#2a1b16', '#6b3e26', '#c98b48', '#f0d27a', '#ff4f9a', '#7a4cff', '#38b6e8', '#f2f2f2'];
export const CLOTH = ['#ff4f9a', '#ff9ec9', '#7a4cff', '#c9a8ff', '#38b6e8', '#1d3e8a', '#1a9e4b', '#b5ead7', '#ffd23f', '#ff7a3d', '#e53950', '#ffffff', '#2a1b3d', '#8e6c4a'];
export const HAIRSTYLES = ['Short', 'Long', 'Ponytail', 'Bun', 'Pigtails', 'Curly', 'Bald'];
export const OUTFITS = ['T-shirt', 'Dress', 'Hoodie', 'Overalls'];

const std = c => new THREE.MeshStandardMaterial({ color: c, roughness: .75 });
const cap = (r, l, seg = 8) => new THREE.CapsuleGeometry(r, l, 4, seg);

export function makeChar(look) {
  const g = new THREE.Group(), P = {}, M = {};
  M.skin = std('#fff'); M.hair = std('#fff'); M.shirt = std('#fff'); M.pants = std('#fff'); M.shoe = std('#333'); M.hat = std('#fff'); M.brim = std('#222');
  const add = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  const pivot = (x, y, parent = g) => { const p = new THREE.Group(); p.position.set(x, y, 0); parent.add(p); return p; };
  // body group lets us lean the whole body (swimming)
  const body = pivot(0, 0); P.body = body;
  P.legL = pivot(-.12, .92, body); P.legR = pivot(.12, .92, body);
  for (const L of [P.legL, P.legR]) {
    add(cap(.1, .55), M.pants, 0, -.38, 0, L);
    add(new THREE.BoxGeometry(.17, .1, .3), M.shoe, 0, -.84, .05, L);
  }
  P.torso = add(cap(.22, .38, 12), M.shirt, 0, 1.24, 0, body); P.torso.scale.set(1.15, 1, .78);
  P.skirt = add(new THREE.CylinderGeometry(.24, .4, .42, 14), M.shirt, 0, .86, 0, body);
  P.hood = add(new THREE.TorusGeometry(.18, .06, 6, 12), M.shirt, 0, 1.6, -.06, body); P.hood.rotation.x = Math.PI / 2.3;
  P.straps = add(new THREE.BoxGeometry(.36, .34, .2), M.pants, 0, 1.18, .03, body);
  add(new THREE.CylinderGeometry(.07, .08, .12, 8), M.skin, 0, 1.6, 0, body);
  P.armL = pivot(-.33, 1.5, body); P.armR = pivot(.33, 1.5, body);
  for (const A of [P.armL, P.armR]) {
    P[A === P.armL ? 'sleeveL' : 'sleeveR'] = add(cap(.075, .22), M.shirt, 0, -.13, 0, A);
    add(cap(.065, .26), M.skin, 0, -.38, 0, A);
    add(new THREE.SphereGeometry(.07, 8, 6), M.skin, 0, -.58, 0, A);
  }
  P.head = pivot(0, 1.86, body);
  P.face = add(new THREE.SphereGeometry(.23, 20, 14), M.skin, 0, 0, 0, P.head);
  // hair pieces (shown/hidden by style)
  const hairCap = new THREE.SphereGeometry(.245, 18, 10, 0, Math.PI * 2, 0, Math.PI * .5);
  P.hCap = add(hairCap, M.hair, 0, .01, -.015, P.head); P.hCap.rotation.x = -.32;
  P.hFringe = add(new THREE.SphereGeometry(.245, 14, 6, Math.PI * .1, Math.PI * .8, Math.PI * .25, Math.PI * .12), M.hair, 0, .03, 0, P.head); P.hFringe.rotation.y = Math.PI;
  P.hLong = add(new THREE.BoxGeometry(.44, .5, .14), M.hair, 0, -.2, -.14, P.head);
  P.hPony = add(cap(.07, .3), M.hair, 0, -.12, -.27, P.head); P.hPony.rotation.x = .4;
  P.hBun = add(new THREE.SphereGeometry(.11, 10, 8), M.hair, 0, .2, -.17, P.head);
  P.hPigL = add(cap(.06, .22), M.hair, -.24, -.1, -.06, P.head); P.hPigR = add(cap(.06, .22), M.hair, .24, -.1, -.06, P.head);
  P.hCurly = new THREE.Group(); P.head.add(P.hCurly);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; add(new THREE.SphereGeometry(.09, 8, 6), M.hair, Math.cos(a) * .2, .08 + (i % 2) * .06, Math.sin(a) * .2 - .02, P.hCurly); }
  // hats
  P.hat = new THREE.Group(); P.head.add(P.hat);
  P.hatCap = add(new THREE.CylinderGeometry(.24, .25, .14, 14), M.hat, 0, .2, 0, P.hat);
  P.hatBrim = add(new THREE.BoxGeometry(.3, .03, .2), M.brim, 0, .14, .24, P.hat);
  P.helmet = add(new THREE.SphereGeometry(.27, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.hat, 0, .03, 0, P.hat);
  P.helmetBrim = add(new THREE.CylinderGeometry(.34, .34, .03, 16), M.hat, 0, .04, -.03, P.hat);
  g.userData = { P, M };
  const c = { g, P, M, look: null, face: null };
  setLook(c, look);
  return c;
}

export function setLook(c, look) {
  const { P, M } = c;
  c.look = { ...look };
  M.skin.color.set(SKIN[look.skin] || SKIN[0]);
  M.hair.color.set(HAIR[look.hair] || HAIR[0]);
  M.shirt.color.set(look.coat || CLOTH[look.shirt] || CLOTH[0]);
  M.pants.color.set(CLOTH[look.pants] || CLOTH[5]);
  M.shoe.color.set(CLOTH[look.shoes ?? 12] || '#333');
  const key = look.skin + '|' + look.girl;
  if (c.faceKey !== key) { c.faceKey = key; if (M.skin.map) M.skin.map.dispose(); }
  // face texture only on the head sphere
  if (!P.face.material.map || c.faceKey2 !== key) {
    P.face.material = new THREE.MeshStandardMaterial({ map: faceTexture(SKIN[look.skin] || SKIN[0], '#3a2a1a', !!look.girl), roughness: .7 });
    c.faceKey2 = key;
  }
  const st = HAIRSTYLES[look.style || 0];
  P.hCap.visible = st !== 'Bald'; P.hFringe.visible = false;
  P.hLong.visible = st === 'Long'; P.hPony.visible = st === 'Ponytail'; P.hBun.visible = st === 'Bun';
  P.hPigL.visible = P.hPigR.visible = st === 'Pigtails'; P.hCurly.visible = st === 'Curly';
  const of = OUTFITS[look.outfit || 0];
  P.skirt.visible = of === 'Dress'; P.hood.visible = of === 'Hoodie'; P.straps.visible = of === 'Overalls';
  P.sleeveL.scale.y = P.sleeveR.scale.y = of === 'Hoodie' ? 2.2 : 1;
  P.sleeveL.position.y = P.sleeveR.position.y = of === 'Hoodie' ? -.25 : -.13;
  // job hat
  P.hat.visible = !!look.hat;
  P.hatCap.visible = P.hatBrim.visible = look.hat === 'cap';
  P.helmet.visible = P.helmetBrim.visible = look.hat === 'helmet';
  if (look.hatColor) M.hat.color.set(look.hatColor);
  c.g.scale.setScalar(look.small ? .58 : look.kid ? .8 : 1);
}

// state: 'idle' | 'walk' | 'run' | 'swim' | 'sit' | 'jump' | 'stand'
export const STROKES = { free: 'Freestyle', breast: 'Breaststroke', back: 'Backstroke', fly: 'Butterfly' };
export function animate(c, state, t, speed = 1) {
  const P = c.P;
  let lA = 0, rA = 0, aL = 0, aR = 0, lean = 0, by = 0, armZ = .08, zL = 0, zR = 0, lz = 0, roll = 0, bz = 0, turn = 0, headY = 0, headX = 0;
  if (state === 'walk' || state === 'run') {
    const s = Math.sin(t * (state === 'run' ? 11 : 7.5)), k = state === 'run' ? .9 : .6;
    lA = s * k; rA = -s * k; aL = -s * k * .9; aR = s * k * .9; by = Math.abs(Math.cos(t * (state === 'run' ? 11 : 7.5))) * .05; lean = state === 'run' ? .12 : 0;
  } else if (state.startsWith('swim')) {
    // the body lies flat in the water (face down, or face up for backstroke); arms and legs do the stroke
    const st = state.split(':')[1] || 'free', H = Math.PI / 2;
    lean = H; by = 1.12; bz = -.95; armZ = 0;
    if (st === 'free') {
      const s = t * 4.2; aL = s; aR = s + Math.PI; // alternating windmill arms
      zL = Math.max(0, Math.sin(s)) * .35; zR = Math.max(0, Math.sin(s + Math.PI)) * .35;
      lA = Math.sin(t * 13) * .32; rA = -lA; roll = Math.sin(s) * .45;
      headY = Math.max(0, Math.sin(s * .5)) > .92 ? .9 : 0; // turn to breathe every other stroke
    } else if (st === 'back') {
      const s = t * 3.8; aL = -s; aR = -s - Math.PI; turn = Math.PI;
      zL = Math.max(0, Math.sin(s)) * .3; zR = Math.max(0, Math.sin(s + Math.PI)) * .3;
      lA = Math.sin(t * 12) * .3; rA = -lA; roll = Math.sin(s) * .35; by = 1.15;
    } else if (st === 'breast') {
      const s = t * 3, ph = (s % (Math.PI * 2)) / (Math.PI * 2);
      // pull (0-.35): arms sweep wide and back to the chest; kick (.35-.7): legs whip round; glide after that
      const pull = ph < .35 ? Math.sin(ph / .35 * Math.PI) : 0, kick = ph > .3 && ph < .7 ? Math.sin((ph - .3) / .4 * Math.PI) : 0;
      aL = aR = -Math.PI + pull * 1.3; zL = zR = pull * 1.1;
      lA = rA = -kick * 1.1; lz = kick * .55;
      lean = H - pull * .35; headX = -pull * .5; by = 1.12 + pull * .12;
    } else { // butterfly: both arms together, dolphin kick, body waves
      const s = t * 3.6; aL = aR = s; zL = zR = Math.max(0, Math.sin(s)) * .45;
      lA = rA = Math.sin(s * 2) * .5; lean = H + Math.sin(s * 2 + 1) * .18; by = 1.12 + Math.max(0, Math.sin(s + .6)) * .22; headX = -Math.max(0, Math.sin(s + .3)) * .5;
    }
  } else if (state === 'sit') { lA = rA = -1.45; aL = aR = -1.1; armZ = .02; by = -.85; }
  else if (state === 'ride') { lA = rA = -.9; aL = aR = -1.2; armZ = .02; by = -.85; lean = .15; }
  else if (state === 'jump') { lA = -.5; rA = .2; aL = aR = -2.6; }
  else if (state === 'tread') { const s = Math.sin(t * 4); aL = -.5; aR = -.5; zL = zR = .9 + s * .3; lA = s * .3; rA = -lA; by = .15; }
  else if (state === 'sweep') { const s = Math.sin(t * 5); aL = -.9 + s * .35; aR = -.7 + s * .35; armZ = -.25; lean = .15; }
  else if (state === 'read') { aL = aR = -1.25; armZ = -.25; headX = .35; }
  else if (state === 'cook') { const s = Math.sin(t * 6); aL = -1.1; aR = -1.2 + s * .3; armZ = -.15; headX = .3; }
  else if (state === 'dive') { const k = Math.min(1, t); aL = aR = -3.05; zL = zR = .05; armZ = 0; lean = .2 + k * 1.5; lA = rA = k < .3 ? -.4 : 0; by = .2; }
  else if (state === 'spray') { const s = Math.sin(t * 14) * .05; aL = -1.35 + s; aR = -1.5 + s; armZ = -.3; lean = -.08; lA = -.2; }
  else if (state === 'climb') { const s = Math.sin(t * 6); aL = -2.6 + s * .4; aR = -2.6 - s * .4; lA = -.6 + s * .5; rA = -.6 - s * .5; }
  else if (state === 'wave') { aR = -2.8; zR = .4 + Math.sin(t * 10) * .4; }
  else { const s = Math.sin(t * 2) * .03; aL = s; aR = -s; by = s * .3; }
  P.legL.rotation.set(lA, 0, -lz); P.legR.rotation.set(rA, 0, lz);
  P.armL.rotation.set(aL, 0, -armZ - zL); P.armR.rotation.set(aR, 0, armZ + zR);
  P.body.rotation.set(lean, turn + roll, 0);
  P.body.position.set(0, by, 0);
  if (bz) { // keep the lying swimmer centred on the player
    P.body.position.z = bz;
  }
  if (P.head) { P.head.rotation.x = headX; P.head.rotation.y = headY; }
}

export function nameTag(text, color = '#2a1b3d') {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTexture(text, 'rgba(255,255,255,.88)', color, 512, 112), depthTest: false, fog: false }));
  s.scale.set(1.7, .37, 1); s.renderOrder = 10; return s;
}
export function bubble(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
  g.font = '500 44px Fredoka, sans-serif';
  const lines = []; let line = '';
  for (const w of text.split(' ')) { if (g.measureText(line + w).width > 460 && line) { lines.push(line); line = ''; } line += w + ' '; }
  lines.push(line); lines.length = Math.min(2, lines.length);
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(4, 4, 504, 130, 30); g.fill(); g.beginPath(); g.moveTo(236, 132); g.lineTo(256, 156); g.lineTo(276, 132); g.fill();
  g.fillStyle = '#2a1b3d'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l.trim(), 256, lines.length === 1 ? 70 : 46 + i * 48));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, fog: false })); s.scale.set(2.6, .8, 1); s.renderOrder = 11; return s;
}
