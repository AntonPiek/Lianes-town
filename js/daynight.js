// Day and night: moves the sun and moon, colours the sky, and turns on lamps,
// windows and headlights when it gets dark.
import * as THREE from 'three';
import { mat } from './build.js';

const C = (h) => new THREE.Color(h);
const SKY = {
  day: [C('#3d8be0'), C('#9fd3ff'), C('#e8f4ff')],
  dusk: [C('#2d3f86'), C('#ff9e6b'), C('#ffd2a0')],
  night: [C('#040815'), C('#0f1d40'), C('#16264a')],
};
let D; // everything we need, set by initDayNight

function glowTex(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function initDayNight(o) {
  D = { ...o, k: -1 };
  const { S, lampSpots } = o;
  // stars
  const n = 900, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 400, y = Math.abs(u) * .95 + .05, h = Math.sqrt(1 - y * y); pos.set([Math.cos(a) * h * r, y * r, Math.sin(a) * h * r], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  D.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  D.stars.renderOrder = -1; S.add(D.stars);
  // moon and sun discs
  D.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,255,245,1)', 'rgba(255,255,245,0)'), fog: false, depthWrite: false, transparent: true }));
  D.moon.scale.setScalar(34); S.add(D.moon);
  D.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,250,220,1)', 'rgba(255,200,120,0)'), fog: false, depthWrite: false, transparent: true }));
  D.sunDisc.scale.setScalar(60); S.add(D.sunDisc);
  // pools of light under every street lamp (one instanced mesh, only seen at night)
  const pg = new THREE.CircleGeometry(5.5, 24); pg.rotateX(-Math.PI / 2);
  D.pools = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: glowTex('rgba(255,215,140,.8)', 'rgba(255,220,150,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), lampSpots.length);
  const m = new THREE.Matrix4(); lampSpots.forEach((l, i) => { m.makeTranslation(l.x, .07, l.z); D.pools.setMatrixAt(i, m); });
  D.pools.visible = false; D.pools.renderOrder = 2; S.add(D.pools);
  // a few real lights that hop to the lamps nearest to you
  D.lamps = []; for (let i = 0; i < 4; i++) { const p = new THREE.PointLight('#ffd9a0', 0, 18, 1.6); S.add(p); D.lamps.push(p); }
  // a warm light that follows you indoors, and headlights for the car you drive
  D.room = new THREE.PointLight('#ffe2b0', 0, 12, 1.4); S.add(D.room);
  D.head = new THREE.SpotLight('#fff4dc', 0, 40, .55, .5, 1.2); S.add(D.head, D.head.target);
  D.beamTex = glowTex('rgba(255,245,210,.5)', 'rgba(255,245,210,0)');
  D.glow = mat('glow|#fff6d8'); D.glass = ['glass|#bfe3ff', 'glass|#cfefff', 'win|#9fc4e0'].map(k => mat(k));
}

// a soft headlight beam on the road in front of each car
export function addBeam(v) {
  if (v.boat || !v.len || v.len < 2) return;
  const b = new THREE.Mesh(new THREE.PlaneGeometry(v.wid ? v.wid * 1.3 : 2.6, 9), new THREE.MeshBasicMaterial({ map: D.beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  b.rotation.x = -Math.PI / 2; b.position.set(0, .08, v.len / 2 + 4.5); b.visible = false; b.renderOrder = 2; v.g.add(b); v.beam = b;
}

const lerp3 = (a, b, t, out) => out.copy(a).lerp(b, t);
const tmp = [new THREE.Color(), new THREE.Color(), new THREE.Color()];

// hour: 0..24. p: player {x,y,z}. inside: the building you are in, or null.
export function updateDayNight(hour, p, inside, vehicles, myRide, cam) {
  const a = (hour - 6) / 12 * Math.PI;             // 0 at sunrise, PI at sunset
  const el = Math.sin(a);                           // sun height, -1..1
  const day = THREE.MathUtils.smoothstep(el, -.2, .2);  // 0 = night, 1 = day
  const dusk = Math.max(0, 1 - Math.abs(el) / .3) * (1 - Math.abs(el) * 0);
  const night = 1 - day;
  const { sun, hemi, sky, S, R } = D;
  // sky colours
  const u = sky.material.uniforms;
  ['top', 'mid', 'bot'].forEach((k, i) => { lerp3(SKY.night[i], SKY.day[i], day, tmp[i]); tmp[i].lerp(SKY.dusk[i], dusk * .75); u[k].value.copy(tmp[i]); });
  S.fog.color.copy(u.mid.value).lerp(u.bot.value, .5);
  // keep the sky, stars and clouds centred on the camera so the edge of the world never shows
  sky.position.copy(cam.position); D.stars.position.copy(cam.position);
  const cl = sky.userData.clouds; if (cl) { cl.position.x = cam.position.x * .9; cl.position.z = cam.position.z * .9; cl.children.forEach(m => m.material.opacity = .92 * (.25 + .75 * day)); cl.children.forEach(m => m.material.color.setRGB(.5 + .5 * day, .55 + .45 * day, .65 + .35 * day)); }
  D.stars.material.opacity = Math.max(0, night - .4) / .6;
  // sun or moon light
  const sx = Math.cos(a), sy = Math.max(.15, Math.abs(el));
  const dir = el > -.05 ? new THREE.Vector3(-sx * 70, sy * 90, 30) : new THREE.Vector3(sx * 70, sy * 90, -30);
  sun.position.set(p.x + dir.x, dir.y, p.z + dir.z); sun.target.position.set(p.x, 0, p.z);
  sun.intensity = 2.6 * day + .28 * night;
  sun.color.set('#fff1d6').lerp(C('#ffb070'), dusk * .8).lerp(C('#9db8ff'), night);
  hemi.intensity = .2 + .9 * day;
  hemi.color.set('#dcefff').lerp(C('#6f86c6'), night);
  S.environmentIntensity = .1 + .45 * day;
  R.toneMappingExposure = 1.05;
  const sd = new THREE.Vector3(-sx, el, .35).normalize(), md = sd.clone().negate(); md.y = Math.abs(md.y) + .15;
  D.sunDisc.position.copy(cam.position).addScaledVector(sd, 380); D.sunDisc.visible = el > -.1;
  D.moon.position.copy(cam.position).addScaledVector(md.normalize(), 380); D.moon.visible = night > .3; D.moon.material.opacity = night;
  // lamps, windows and car lights
  const on = night > .45;
  D.pools.visible = on;
  D.glow.emissiveIntensity = .9 + 1.6 * night;
  D.glass.forEach(m => { m.emissive.set('#ffc46b'); m.emissiveIntensity = on ? .55 : 0; });
  if (on) {
    const use = D.lamps.filter(L => L.visible);
    const near = D.lampSpots.map(l => [l, (l.x - p.x) ** 2 + (l.z - p.z) ** 2]).sort((x, y) => x[1] - y[1]).slice(0, use.length);
    use.forEach((L, i) => { const l = near[i]; if (l) { L.position.set(l[0].x, l[0].y - .3, l[0].z); L.intensity = 70 * night; } });
  } else D.lamps.forEach(L => L.intensity = 0);
  D.room.intensity = inside ? (on ? 9 : 2) : 0; D.room.position.set(p.x, p.y + 2.4, p.z);
  for (const v of vehicles) if (v.beam) v.beam.visible = on;
  if (on && myRide && !myRide.boat) {
    const h = myRide.h; D.head.intensity = 60; D.head.position.set(p.x + Math.sin(h) * 1.8, p.y + 1, p.z + Math.cos(h) * 1.8);
    D.head.target.position.set(p.x + Math.sin(h) * 14, 0, p.z + Math.cos(h) * 14);
  } else D.head.intensity = 0;
  return { day, night };
}

export function clockText(hour) {
  const h = Math.floor(hour) % 24, m = Math.floor((hour % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// fewer real lights = much faster on older phones (every light costs time on every pixel)
export function setLightBudget(lamps, headlights) {
  if (!D.lamps) return;
  D.lamps.forEach((L, i) => L.visible = i < lamps);
  D.head.visible = headlights;
}
