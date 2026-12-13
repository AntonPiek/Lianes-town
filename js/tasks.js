// Jobs with real tasks: every job gets things to do around town, and you are paid when you finish them.
// Anyone can also earn money: pick up litter, and help neighbours with odd jobs.
import * as THREE from 'three';
import { makeChar, animate, bubble } from './char.js';
import { makeAnimal } from './animals.js';

let C = null;              // context from main.js
let task = null;           // the current job task
let marker = null, beam = null, star = null;
const litter = [], helpers = [];
const rnd = a => a[Math.floor(Math.random() * a.length)];
const R = (a, b) => a + Math.random() * (b - a);
const ROAD_NODES = []; for (const x of [-115, 0, 110]) for (const z of [-50, 0, 50]) ROAD_NODES.push({ x, z });
const linked = (a, b) => (a.x === b.x && Math.abs(a.z - b.z) === 50) || (a.z === b.z && Math.abs(a.x - b.x) <= 115 && a.x !== b.x);

// ---------- people for tasks ----------
function person(look = {}, scale = 1) {
  const girl = Math.random() < .5;
  const c = makeChar({ name: '', skin: Math.floor(Math.random() * 5), hair: Math.floor(Math.random() * 8), girl: girl ? 1 : 0,
    style: girl ? rnd([1, 2, 3, 4, 5]) : rnd([0, 5, 0]), outfit: girl && Math.random() < .4 ? 1 : 0, shirt: Math.floor(Math.random() * 14),
    pants: rnd([5, 12, 13, 11]), shoes: 12, ...look });
  c.g.scale.setScalar(scale); C.S.add(c.g); return c;
}
function say(c, text, y = 2.5) {
  if (c.bub) c.g.remove(c.bub);
  if (!text) { c.bub = null; return; }
  c.bub = bubble(text); c.bub.position.y = y / c.g.scale.x; c.bub.scale.multiplyScalar(.8 / c.g.scale.x); c.g.add(c.bub);
}
const drop = o => { if (!o) return; if (o.g) o = o.g; C.S.remove(o); };

// ---------- props ----------
const std = (c, e) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, emissive: e || '#000' });
function tree(x, z) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.22, .32, 3.2, 8), std('#7a5033')); trunk.position.y = 1.6; g.add(trunk);
  const br = new THREE.Mesh(new THREE.CylinderGeometry(.08, .11, 1.8, 6), std('#7a5033')); br.rotation.z = -Math.PI / 2.8; br.position.set(.8, 3.2, 0); g.add(br);
  for (const [a, b, c, r] of [[-.3, 4.4, 0, 1.5], [-1.1, 3.9, .5, 1.1], [-.6, 3.9, -.8, 1.1], [-.2, 5.3, 0, 1.1]]) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), std('#3f8f3a')); m.position.set(a, b, c); m.castShadow = true; g.add(m);
  }
  g.position.set(x, 0, z); C.S.add(g); return g;
}
function ladder(x, z, rotY) {
  const g = new THREE.Group(), m = std('#c0c4ca');
  for (const s of [-.25, .25]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.05, 3.6, .05), m); r.position.set(s, 1.8, 0); g.add(r); }
  for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.5, .04, .04), m); r.position.set(0, .3 + i * .4, 0); g.add(r); }
  g.rotation.set(-.3, rotY, 0); g.position.set(x, 0, z); C.S.add(g); return g;
}
const flameMat = new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false });
const flameMat2 = new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });
function fire(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  g.userData.flames = [];
  for (let i = 0; i < 7; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(R(.35, .6), R(1.2, 2.2), 7), i % 2 ? flameMat2 : flameMat);
    f.position.set(R(-1.4, 1.4), .6, R(-.6, .6)); f.userData.ph = Math.random() * 6; g.add(f); g.userData.flames.push(f);
  }
  g.userData.smoke = [];
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.7, 8, 6), new THREE.MeshBasicMaterial({ color: '#555', transparent: true, opacity: .35, depthWrite: false })); s.userData.ph = i / 6; g.add(s); g.userData.smoke.push(s); }
  const light = new THREE.PointLight('#ff7a1f', 25, 14, 1.6); light.position.y = 1; g.add(light); g.userData.light = light;
  g.userData.power = 1; C.S.add(g); return g;
}
function animFire(g, t, dt) {
  const p = g.userData.power;
  g.userData.flames.forEach(f => { const s = (.7 + Math.sin(t * 9 + f.userData.ph) * .25) * p; f.scale.set(s, s * (1 + Math.sin(t * 13 + f.userData.ph) * .2), s); f.visible = p > .05; });
  g.userData.smoke.forEach(s => { const k = (t * .25 + s.userData.ph) % 1; s.position.set(Math.sin(k * 5 + s.userData.ph * 9) * .6, 1.5 + k * 5, 0); s.scale.setScalar((.5 + k * 1.6)); s.material.opacity = .35 * (1 - k) * Math.max(.3, p); });
  g.userData.light.intensity = 25 * p * (.8 + Math.random() * .3);
}
function waterSpray(from, to) {
  const list = [];
  for (let i = 0; i < 14; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 4), new THREE.MeshBasicMaterial({ color: '#9fd8ff', transparent: true, opacity: .8 }));
    d.userData.k = i / 14; C.S.add(d); list.push(d);
  }
  return { list, from, to };
}
function animSpray(sp, t) {
  for (const d of sp.list) {
    const k = (t * 1.6 + d.userData.k) % 1;
    d.position.lerpVectors(sp.from, sp.to, k); d.position.y += Math.sin(k * Math.PI) * 1.4;
  }
}
function box(c, s = .4) { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s * .8, s), std(c)); m.castShadow = true; C.S.add(m); return m; }
function toy(x, y, z) {
  const k = Math.floor(Math.random() * 3), c = rnd(['#ff4f9a', '#38b6e8', '#ffd23f', '#1a9e4b', '#7a4cff']);
  const m = new THREE.Mesh(k === 0 ? new THREE.SphereGeometry(.16, 12, 8) : k === 1 ? new THREE.BoxGeometry(.25, .25, .25) : new THREE.TorusGeometry(.14, .06, 8, 14), std(c));
  m.position.set(x, y + .16, z); C.S.add(m); return m;
}

// ---------- the task machine ----------
// a task is a list of steps. Each step: { at:{x,y,z}, r, text, btn, state, secs, ride, make(), done() }
function start(spec) {
  task = { ...spec, i: 0, objs: [], t: 0 };
  task.setup && task.setup(task);
  C.toast('New task: ' + task.title);
  C.beep(660, .08, 'sine', .04); setTimeout(() => C.beep(990, .1, 'sine', .04), 110);
}
export function clearTask() { if (!task) return; task.objs.forEach(drop); task.cleanup && task.cleanup(task); task = null; }
const step = () => task && task.steps[task.i];
function finishStep() {
  const s = step(); s.done && s.done(task);
  task.i++;
  if (task.i >= task.steps.length) {
    const pay = task.pay;
    C.G.money += pay; C.refreshHUD(); C.save();
    C.toast(`${task.title}: done! You earned $${pay}`);
    C.beep(880, .08, 'sine', .05); setTimeout(() => C.beep(1175, .1, 'sine', .05), 100); setTimeout(() => C.beep(1568, .16, 'sine', .05), 220);
    const old = task; task = null; nextIn = 9;
    setTimeout(() => { old.objs.forEach(drop); old.cleanup && old.cleanup(old); }, 8000);
  } else { const n = step(); n.make && n.make(task); C.beep(780, .06, 'sine', .04); }
}
let nextIn = 2, lastJob = null;

export function nearTask(p) {
  const s = step(); if (!s || s.wait) return null;
  if (p.ride && !s.ride) return null;
  if (s.needRide && !p.ride) return null;
  const a = s.at; if (!a) return null;
  const d = Math.hypot(a.x - p.x, a.z - p.z);
  if (d < (s.r || 2.2) && Math.abs((a.y || 0) - p.y) < (s.dy || 1.6)) return s;
  return null;
}
export function doTask(p) {
  const s = nearTask(p); if (!s) return false;
  if (s.secs && !p.ride) { s.during && s.during(task); C.doBusy(s.state || 'cook', s.secs, () => finishStep()); }
  else finishStep();
  return true;
}

// ---------- tasks for each job ----------
function spot(list) { return list.length ? rnd(list) : null; }
function frontOf(s, d = 1.2) { return { x: s.x + Math.sin(s.face) * d, y: s.y, z: s.z + Math.cos(s.face) * d }; }
const staffOf = (...roles) => C.staffSpots.filter(s => roles.includes(s.role));

const JOB_TASKS = {
  life: [
    () => { // swimmer in trouble in the sea
      const z = rnd([-1, 1]) * R(14, 70), x = C.SEA_X + R(9, 16);
      return { title: 'Save the swimmer', icon: '🛟', pay: 60, setup(T) { const c = person({ shirt: 10 }); c.g.position.set(x, -1.0, z); say(c, 'Help! Help!'); T.swimmer = c; T.objs.push(c); },
        steps: [{ at: { x, y: -1, z }, dy: 3, r: 2.6, text: 'A swimmer needs help in the sea! Swim out to them.', btn: 'Save', state: 'tread', secs: 2,
          done(T) { const c = T.swimmer; c.g.position.set(C.SEA_X - 6, 0, z); say(c, 'Thank you! You saved me!'); T.saved = true; C.fx(c.g.position); } }],
        tick(T, t) { if (!T.saved) { T.swimmer.g.position.y = -1.0 + Math.sin(t * 3) * .12; animate(T.swimmer, 'wave', t); } else animate(T.swimmer, 'wave', t); } };
    },
    () => { // kid tired in the pool
      const P = C.POOL, x = R(P.x0 + 3, P.x1 - 3), z = R(P.z0 + 3, P.z1 - 3);
      return { title: 'Help a tired swimmer', icon: '🛟', pay: 45, setup(T) { const c = person({}, .75); c.g.position.set(x, -1.05, z); say(c, "I'm so tired!", 2.2); T.swimmer = c; T.objs.push(c); },
        steps: [{ at: { x, y: -1, z }, dy: 3, r: 2.4, text: 'A kid is too tired to swim in the pool. Help them to the side.', btn: 'Save', state: 'tread', secs: 2,
          done(T) { T.swimmer.g.position.set(x, .1, P.z1 + 1.2); say(T.swimmer, 'Phew, thanks!', 2.2); T.saved = true; C.fx(T.swimmer.g.position); } }],
        tick(T, t) { if (!T.saved) T.swimmer.g.position.y = -1.05 + Math.sin(t * 3) * .1; animate(T.swimmer, 'wave', t); } };
    },
    () => ({ title: 'Check the beach is safe', icon: '🏖️', pay: 30,
      steps: [[131, 13], [128, -28], [128, 36]].map(([x, z], i) => ({ at: { x, y: 0, z }, r: 3, text: `Walk the beach and check it is safe (${i + 1} of 3).`, btn: 'Look', state: 'wave', secs: 1.5 })) }),
  ],
  police: [
    () => catTask('Rescue the cat', 'police'),
    () => { // catch the thief
      const n0 = rnd(ROAD_NODES);
      return { title: 'Catch the thief', icon: '🚓', pay: 70,
        setup(T) {
          const c = person({ shirt: 12, pants: 12, hat: 'cap', hatColor: '#2a1b3d', coat: '#2a1b3d', style: 6 }); c.g.position.set(n0.x + 6, 0, n0.z + 6); say(c, 'Hehe! I took a bike!');
          T.thief = c; T.objs.push(c); T.node = n0; T.run = 0; T.chase = 0; T.pause = 0;
        },
        steps: [{ at: { x: n0.x, y: 0, z: n0.z }, r: 2.2, dy: 2, ride: true, text: 'A thief stole a bike! Run or drive after them and catch them.', btn: 'Catch', state: 'wave', secs: 0,
          done(T) { T.caught = true; say(T.thief, "Sorry! I'll give it back."); C.fx(T.thief.g.position); } }],
        tick(T, t, dt, p) {
          const c = T.thief.g, s = T.steps[0];
          if (T.caught) { animate(T.thief, 'idle', t); return; }
          const d = Math.hypot(c.position.x - p.x, c.position.z - p.z);
          if (d < 30) { T.chase += dt; if (!T.run) say(T.thief, 'Uh oh! Run!'); T.run = 1; }
          T.pause -= dt;
          if (T.run && T.pause <= 0) {
            const tired = T.chase > 25 ? .55 : 1, sp = (p.ride ? 9 : 6.2) * tired;
            let tg = T.target;
            if (!tg || Math.hypot(tg.x - c.position.x, tg.z - c.position.z) < .6) {
              const opts = ROAD_NODES.filter(n => n !== T.node && linked(n, T.node));
              opts.sort((a, b) => Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z));
              T.node = tg = T.target = Math.random() < .75 ? opts[0] : rnd(opts);
              if (Math.random() < .3) { T.pause = 1.2; say(T.thief, 'Huff... puff...'); }
            }
            const dx = tg.x - c.position.x, dz = tg.z - c.position.z, L = Math.hypot(dx, dz) || 1;
            c.position.x += dx / L * Math.min(L, sp * dt); c.position.z += dz / L * Math.min(L, sp * dt); c.rotation.y = Math.atan2(dx, dz);
            animate(T.thief, 'run', t * 1.3, 1.4);
          } else animate(T.thief, T.run ? 'idle' : 'wave', t);
          s.at.x = c.position.x; s.at.z = c.position.z;
        } };
    },
    () => { // lost dog: find it and take it to its owner
      const ho = C.houses[Math.floor(Math.random() * C.houses.length)];
      const where = rnd([[-80, 36], [60, 30], [-40, 38], [80, -30], [-60, -40]]);
      return { title: 'Find the lost dog', icon: '🐶', pay: 50,
        setup(T) { const d = makeAnimal('dog', Math.floor(Math.random() * 5)); d.g.position.set(where[0], 0, where[1]); C.S.add(d.g); T.dog = d; T.objs.push(d.g);
          const o = person({}, .8); o.g.position.set(ho.spawn.x, 0, ho.spawn.z); say(o, 'Have you seen my dog?', 2.2); T.owner = o; T.objs.push(o); },
        steps: [
          { at: { x: where[0], y: 0, z: where[1] }, r: 2.2, text: `A dog ran away from ${ho.name}. Find it!`, btn: 'Get dog', state: 'wave', secs: 1, done(T) { T.follow = true; } },
          { at: { x: ho.spawn.x, y: 0, z: ho.spawn.z }, r: 2.6, text: `Take the dog home to ${ho.name}.`, btn: 'Give back', state: 'wave', secs: 1.2, done(T) { T.follow = false; T.home = true; say(T.owner, 'My doggy! Thank you!', 2.2); C.fx(T.owner.g.position); } },
        ],
        tick(T, t, dt, p) {
          const g = T.dog.g;
          if (T.follow) { const dx = p.x - g.position.x, dz = p.z - g.position.z, L = Math.hypot(dx, dz); if (L > 1.6) { g.position.x += dx / L * Math.min(L - 1.6, 7 * dt); g.position.z += dz / L * Math.min(L - 1.6, 7 * dt); g.rotation.y = Math.atan2(dx, dz); } g.position.y = Math.max(0, p.y); }
          if (T.home) { const o = T.owner.g.position; g.position.x += (o.x + .9 - g.position.x) * dt * 2; g.position.z += (o.z + .9 - g.position.z) * dt * 2; }
          g.position.y += Math.abs(Math.sin(t * 8)) * .02; animate(T.owner, T.home ? 'wave' : 'idle', t);
        } };
    },
  ],
  fire: [
    () => { // a house is on fire
      const h = C.houses[Math.floor(Math.random() * C.houses.length)];
      const cx = (h.box.x0 + h.box.x1) / 2, cz = (h.box.z0 + h.box.z1) / 2, ux = h.spawn.x - cx, uz = h.spawn.z - cz, uL = Math.hypot(ux, uz) || 1;
      let fx = h.spawn.x, fz = h.spawn.z; // walk from the door toward the middle until we reach the front wall
      for (let k = 0; k < 60; k++) { const nx = fx - ux / uL * .2, nz = fz - uz / uL * .2; if (nx > h.box.x0 && nx < h.box.x1 && nz > h.box.z0 && nz < h.box.z1) break; fx = nx; fz = nz; }
      const sx = -uz / uL * 2.2, sz = ux / uL * 2.2; // beside the door, not on it
      const at = { x: h.spawn.x + ux / uL * 3.5, y: 0, z: h.spawn.z + uz / uL * 3.5 };
      return { title: 'Put out the fire', icon: '🚒', pay: 70,
        setup(T) { T.fire = fire(fx + sx, 0, fz + sz); T.fire2 = fire(fx - sx * .6, 2.4, fz - sz * .6); T.fire2.userData.light.intensity = 0; T.objs.push(T.fire, T.fire2); },
        steps: [0, 1, 2].map(i => ({ at, r: 6.5, text: `${h.name} is on fire! Go there and spray water (${i + 1} of 3).`, btn: 'Spray', state: 'spray', secs: 2.5,
          during(T) { T.spray = waterSpray(new THREE.Vector3(C.pl().x, 1.2, C.pl().z), new THREE.Vector3(fx, 1.8, fz)); },
          done(T) { T.fire.userData.power = T.fire2.userData.power = 1 - (i + 1) / 3; if (i === 2) C.toast('The fire is out. Everyone is safe!'); } })),
        tick(T, t, dt) {
          animFire(T.fire, t, dt); animFire(T.fire2, t + 1, dt); T.fire2.userData.light.intensity = 0;
          if (T.spray) { if (C.busyState() === 'spray') { T.spray.from.set(C.pl().x, 1.2, C.pl().z); animSpray(T.spray, t); } else { T.spray.list.forEach(drop); T.spray = null; } }
        }, cleanup(T) { if (T.spray) T.spray.list.forEach(drop); } };
    },
    () => catTask('Get the cat down', 'fire'),
    () => ({ title: 'Check the fire hydrants', icon: '🚒', pay: 35,
      steps: [[-30, 6], [30, -6], [70, 6]].map(([x, z], i) => ({ at: { x, y: 0, z }, r: 2.5, text: `Check that the fire hydrants work (${i + 1} of 3).`, btn: 'Check', state: 'cook', secs: 2,
        make(T) { const m = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(.18, .22, .7, 10), std('#e53950')); b.position.y = .35; m.add(b); const tp = new THREE.Mesh(new THREE.SphereGeometry(.19, 10, 6), std('#e53950')); tp.position.y = .7; m.add(tp); m.position.set(x, 0, z); C.S.add(m); T.objs.push(m); } })),
      setup(T) { T.steps[0].make(T); } }),
  ],
  doctor: [
    () => {
      const s = spot(staffOf('doctor', 'nurse')), at = frontOf(s, 1.6);
      const ill = rnd(['Ouch, my tummy hurts!', 'I hurt my arm!', 'Achoo! I have a cold.', 'I bumped my head!', 'My throat is sore.']);
      return { title: 'Help a patient', icon: '🩺', pay: 55,
        setup(T) { const c = person({}, rnd([.75, 1])); c.g.position.set(at.x + .6, at.y, at.z + .6); c.g.rotation.y = s.face + Math.PI; say(c, ill); T.pt = c; T.objs.push(c); },
        steps: [{ at, r: 2.2, text: `A patient in the ${s.b} needs help: "${ill}"`, btn: 'Treat', state: 'cook', secs: 3,
          done(T) { say(T.pt, 'I feel much better. Thank you, doctor!'); C.fx(T.pt.g.position); T.ok = 1; } }],
        tick(T, t) { animate(T.pt, T.ok ? 'wave' : 'idle', t); } };
    },
    () => {
      const r = spot(staffOf('receptionist')), s = spot(staffOf('nurse', 'doctor')), a = frontOf(r, 1.4), b = frontOf(s, 1.6);
      return { title: 'Bring medicine', icon: '💊', pay: 45,
        setup(T) { const c = person({}, .8); c.g.position.set(b.x + .6, b.y, b.z + .6); say(c, 'Is my medicine here?', 2.2); T.pt = c; T.objs.push(c); },
        steps: [
          { at: a, r: 2.2, text: 'Pick up medicine at the hospital front desk.', btn: 'Get medicine', state: 'cook', secs: 1.2 },
          { at: b, r: 2.2, text: 'Take the medicine to the patient upstairs.', btn: 'Give', state: 'wave', secs: 1.2, done(T) { say(T.pt, 'Thank you!', 2.2); C.fx(T.pt.g.position); } },
        ], tick(T, t) { animate(T.pt, 'idle', t); } };
    },
  ],
  teacher: [
    () => { const s = spot(staffOf('teacher')), at = frontOf(s, 1.3), sub = rnd(['maths', 'science', 'reading', 'art', 'history']);
      return { title: 'Teach a class', icon: '🍎', pay: 45, steps: [{ at, r: 2.2, text: `Teach ${sub} in a classroom at the High School.`, btn: 'Teach', state: 'wave', secs: 4, done() { C.toast('The class learned a lot today!'); } }] }; },
    () => { const s = spot(staffOf('teacher')), at = frontOf(s, 1.3);
      return { title: 'Mark homework', icon: '📝', pay: 35, steps: [{ at, r: 2.2, text: 'Mark the homework in a classroom at the High School.', btn: 'Mark', state: 'read', secs: 3.5 }] }; },
  ],
  daycare: [
    () => { const s = spot(staffOf('daycare')), at = frontOf(s, 1.4);
      return { title: 'Read a story', icon: '📖', pay: 35, steps: [{ at, r: 2.2, text: 'Read a story to the kids at the Daycare.', btn: 'Read', state: 'read', secs: 4, done() { C.toast('The kids loved the story!'); } }] }; },
    () => { const s = spot(staffOf('daycare')), pts = [0, 1, 2, 3].map(() => ({ x: s.x + R(-3, 3), y: s.y, z: s.z + R(-3, 3) }));
      return { title: 'Tidy up the toys', icon: '🧸', pay: 40,
        setup(T) { T.toys = pts.map(p => toy(p.x, p.y, p.z)); T.objs.push(...T.toys); },
        steps: pts.map((p, i) => ({ at: p, r: 1.6, text: `Pick up the toys at the Daycare (${i + 1} of 4).`, btn: 'Pick up', state: 'cook', secs: .8, done(T) { drop(T.toys[i]); } })) }; },
  ],
  happy: [
    () => { const s = spot(C.staffSpots.filter(s => /Happy/.test(s.b))) || spot(staffOf('cashier')), at = frontOf(s, 1.3);
      return { title: 'Scan the groceries', icon: '🛒', pay: 35,
        setup(T) { const c = person({}); const p = frontOf(s, 2.4); c.g.position.set(p.x, p.y, p.z); c.g.rotation.y = s.face + Math.PI; say(c, 'Can I pay, please?'); T.c = c; T.objs.push(c); },
        steps: [{ at, r: 2.4, text: `A customer is waiting at the till in the ${s.b}.`, btn: 'Scan', state: 'cook', secs: 3, done(T) { say(T.c, 'Have a nice day!'); } }], tick(T, t) { animate(T.c, 'idle', t); } }; },
    () => { const s = spot(C.staffSpots.filter(s => /Happy/.test(s.b))) || spot(staffOf('cashier')), a = frontOf(s, 1.3);
      const bx = { x: s.x + Math.sin(s.face + Math.PI / 2) * 3, y: s.y, z: s.z + Math.cos(s.face + Math.PI / 2) * 3 };
      return { title: 'Stock the shelves', icon: '📦', pay: 40,
        setup(T) { T.box = box('#c8a165', .5); T.box.position.set(a.x, a.y + .2, a.z); T.objs.push(T.box); },
        steps: [
          { at: a, r: 2, text: `Pick up the box of food in the ${s.b}.`, btn: 'Pick up', state: 'cook', secs: 1, done(T) { T.carry = true; } },
          { at: bx, r: 2.2, text: 'Put the food on the shelves.', btn: 'Stock', state: 'cook', secs: 2.5, done(T) { T.carry = false; drop(T.box); } },
        ], tick(T) { if (T.carry) { const p = C.pl(); T.box.position.set(p.x + Math.sin(p.face) * .45, p.y + 1.05, p.z + Math.cos(p.face) * .45); } } }; },
  ],
  swim: [
    () => { const P = C.POOL, z = R(P.z0 + 2, P.z1 - 2), at = { x: P.x0 - 1, y: 0, z };
      return { title: 'Coach a swimmer', icon: '🏊', pay: 40,
        setup(T) { const c = person({}, .85); c.g.position.set(P.x0 + 4, -1.05, z); T.c = c; T.objs.push(c); say(c, 'Am I doing it right, coach?', 2.4); },
        steps: [{ at, r: 3, text: 'A swimmer wants tips. Go to the side of the pool and coach them.', btn: 'Coach', state: 'wave', secs: 3, done(T) { say(T.c, 'Faster already!', 2.4); T.fast = 1; } }],
        tick(T, t, dt) { const g = T.c.g, sp = T.fast ? 3 : 1.6; g.userData.d = g.userData.d || 1; g.position.x += g.userData.d * sp * dt; if (g.position.x > P.x1 - 2) g.userData.d = -1; if (g.position.x < P.x0 + 2) g.userData.d = 1; g.rotation.y = g.userData.d > 0 ? Math.PI / 2 : -Math.PI / 2; g.position.y = -1.05; animate(T.c, 'swim:free', t * 1.2); } }; },
    () => { const P = C.POOL; const pts = [[P.x0 - 1, (P.z0 + P.z1) / 2], [(P.x0 + P.x1) / 2, P.z1 + 1], [P.x1 + 1, (P.z0 + P.z1) / 2]];
      return { title: 'Clean the pool', icon: '🍃', pay: 35, steps: pts.map(([x, z], i) => ({ at: { x, y: 0, z }, r: 2.4, text: `Scoop the leaves out of the pool (${i + 1} of 3).`, btn: 'Scoop', state: 'sweep', secs: 2.5 })) }; },
  ],
  icecream: [
    () => { const [x, z, w] = rnd([[-74, 30, 'Park'], [-86, 20, 'Park'], [131, 4, 'Beach'], [130, -16, 'Beach'], [-60, 30, 'Park']]);
      const flav = rnd(['strawberry', 'chocolate', 'vanilla', 'mint', 'bubblegum']);
      return { title: 'Sell an ice cream', icon: '🍦', pay: 30,
        setup(T) { const c = person({}, .7); c.g.position.set(x, 0, z); say(c, `A ${flav} ice cream, please!`, 2); T.c = c; T.objs.push(c); },
        steps: [{ at: { x, y: 0, z }, r: 2.4, text: `A kid at the ${w} wants a ${flav} ice cream.`, btn: 'Serve', state: 'cook', secs: 2, done(T) { say(T.c, 'Yummy! Thank you!', 2); C.fx(T.c.g.position); T.ok = 1; } }],
        tick(T, t) { animate(T.c, T.ok ? 'wave' : 'idle', t); } }; },
  ],
  vet: [
    () => { const a = spot(C.animalAreas.filter(a => a.kind === 'dog')) || C.animalAreas[0], at = { x: (a.x0 + a.x1) / 2, y: a.y, z: (a.z0 + a.z1) / 2 };
      return { title: 'Feed the dogs', icon: '🐕', pay: 40, steps: [{ at, r: 3, text: 'The shelter dogs are hungry. Fill their bowls.', btn: 'Feed', state: 'cook', secs: 3, done() { C.toast('Woof woof! The dogs are happy.'); C.fx(at); } }] }; },
    () => { const a = spot(C.animalAreas.filter(a => a.kind === 'cat')) || C.animalAreas[0], at = { x: (a.x0 + a.x1) / 2, y: a.y, z: (a.z0 + a.z1) / 2 };
      return { title: 'Brush the cats', icon: '🐈', pay: 35, steps: [{ at, r: 3, text: 'Brush the cats at the Animal Shelter.', btn: 'Brush', state: 'sweep', secs: 3, done() { C.toast('Purrrr! The cats look so fluffy.'); C.fx(at); } }] }; },
    () => { const a = spot(C.animalAreas.filter(a => a.kind === 'dog')) || C.animalAreas[0], at = { x: (a.x0 + a.x1) / 2, y: a.y, z: (a.z0 + a.z1) / 2 };
      return { title: 'Clean the kennels', icon: '🧽', pay: 35, steps: [{ at, r: 3, text: 'Sweep the dog room at the Animal Shelter.', btn: 'Sweep', state: 'sweep', secs: 4 }] }; },
  ],
  taxi: [
    () => { const ps = C.places.filter(p => p.door && p.n !== 'Beach'), a = rnd(ps); let b = rnd(ps); while (b === a) b = rnd(ps);
      const dist = Math.hypot(a.door.x - b.door.x, a.door.z - b.door.z);
      return { title: 'Taxi ride', icon: '🚕', pay: 25 + Math.round(dist / 8),
        setup(T) { const c = person({}); c.g.position.set(a.door.x, 0, a.door.z); say(c, `Taxi! To the ${b.n}, please.`); T.c = c; T.objs.push(c); },
        steps: [
          { at: { x: a.door.x, y: 0, z: a.door.z }, r: 6, dy: 3, ride: true, needRide: true, text: `Drive a car to the ${a.n} and pick up a passenger.`, btn: 'Pick up', state: 'wave', secs: 1, done(T) { T.c.g.visible = false; C.toast(`Passenger in! Drive to the ${b.n}.`); } },
          { at: { x: b.door.x, y: 0, z: b.door.z }, r: 7, dy: 3, ride: true, needRide: true, text: `Drive your passenger to the ${b.n}.`, btn: 'Drop off', state: 'wave', secs: 1, done(T) { T.c.g.visible = true; T.c.g.position.set(b.door.x, 0, b.door.z); say(T.c, 'Thanks for the ride!'); } },
        ], tick(T, t) { if (T.c.g.visible) animate(T.c, 'wave', t); } }; },
  ],
};
function catTask(title, job) {
  const [x, z] = rnd([[-91, 36], [-69, 37], [-92, 18], [-60, 20], [60, 26]]);
  return { title, icon: '🐱', pay: 55,
    setup(T) {
      T.tree = tree(x, z); T.objs.push(T.tree);
      const cat = makeAnimal('cat', Math.floor(Math.random() * 5)); cat.g.position.set(x + 1.45, 3.42, z); cat.g.rotation.y = Math.PI / 2; C.S.add(cat.g); T.cat = cat; T.objs.push(cat.g);
      const k = person({}, .7); k.g.position.set(x + 2.6, 0, z + 1.6); k.g.rotation.y = -Math.PI / 2; say(k, 'My kitty is stuck up the tree!', 2); T.kid = k; T.objs.push(k);
    },
    steps: [{ at: { x: x + 1.2, y: 0, z: z + .2 }, r: 2.6, text: `A cat is stuck up a tree near the Park. ${job === 'fire' ? 'Use your ladder' : 'Climb up'} and get it down.`, btn: 'Rescue', state: 'climb', secs: 3,
      during(T) { T.lad = ladder(x + 1.1, z + .9, 0); T.objs.push(T.lad); },
      done(T) { T.down = true; say(T.kid, 'Thank you! You saved my kitty!', 2); C.fx(T.kid.g.position); } }],
    tick(T, t, dt) {
      const g = T.cat.g;
      if (T.down) { g.position.x += (x + 2.1 - g.position.x) * dt * 3; g.position.z += (z + 1.3 - g.position.z) * dt * 3; g.position.y = Math.max(0, g.position.y - dt * 4); animate(T.kid, 'wave', t); }
      else { g.position.y = 3.42 + Math.abs(Math.sin(t * 2)) * .03; animate(T.kid, 'idle', t); }
      if (C.busyState() !== 'climb' && T.lad && !T.down) { drop(T.lad); T.lad = null; }
    } };
}

// ---------- litter: anyone can pick it up ----------
const LITTER_COLS = ['#e53950', '#38b6e8', '#f2f2f2', '#1a9e4b', '#ffd23f'];
function litterSpot() {
  for (let n = 0; n < 20; n++) {
    const k = Math.floor(Math.random() * 4); let x, z;
    if (k === 0) { x = R(-108, 100); z = rnd([-5.6, 5.6]); }
    else if (k === 1) { x = R(-108, 100); z = rnd([-44.3, 44.3]); }
    else if (k === 2) { x = rnd([-5.6, 5.6]); z = R(-42, 42); }
    else { x = R(-95, -65); z = R(10, 42); }
    if (!C.blocked(x, z)) return { x, z };
  }
  return { x: R(-60, 60), z: 5.6 };
}
function makeLitter(i) {
  const k = i % 3, c = LITTER_COLS[i % 5];
  const m = new THREE.Mesh(k === 0 ? new THREE.CylinderGeometry(.06, .06, .2, 8) : k === 1 ? new THREE.IcosahedronGeometry(.11, 0) : new THREE.CylinderGeometry(.05, .07, .3, 8), std(k === 1 ? '#f4f1ea' : c));
  if (k !== 1) m.rotation.z = Math.PI / 2; m.rotation.y = Math.random() * 6;
  const p = litterSpot(); m.position.set(p.x, .07, p.z); m.castShadow = true; C.S.add(m); return m;
}

// ---------- neighbours who need a hand ----------
const ODD = [
  ['Water my flowers?', 'Water the flowers', 'cook', 3], ['Rake my leaves?', 'Rake the leaves', 'sweep', 4],
  ['Carry my shopping?', 'Carry the shopping', 'cook', 2.5], ['Wash my windows?', 'Wash the windows', 'wave', 3.5],
];
function placeHelper(h) {
  const used = new Set(helpers.map(o => o.house));
  let ho; do ho = C.houses[Math.floor(Math.random() * C.houses.length)]; while (used.has(ho) && used.size < C.houses.length);
  const cx = (ho.box.x0 + ho.box.x1) / 2, cz = (ho.box.z0 + ho.box.z1) / 2, dx = ho.spawn.x - cx, dz = ho.spawn.z - cz, L = Math.hypot(dx, dz) || 1;
  h.house = ho; h.job = rnd(ODD); h.done = 0;
  h.x = ho.spawn.x - dz / L * 1.6; h.z = ho.spawn.z + dx / L * 1.6;
  h.c.g.position.set(h.x, 0, h.z); h.c.g.rotation.y = Math.atan2(dx, dz); h.c.g.visible = true; say(h.c, h.job[0], 2.4);
}

// ---------- public API ----------
export function initTasks(ctx) {
  C = ctx;
  marker = new THREE.Group();
  beam = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.renderOrder = 5; marker.add(beam);
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffd23f'; g.strokeStyle = '#2a1b3d'; g.lineWidth = 7; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 26 : 58; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.stroke(); g.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  star = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, fog: false })); star.renderOrder = 12; star.scale.setScalar(.7); marker.add(star);
  marker.visible = false; C.S.add(marker);
  for (let i = 0; i < 16; i++) litter.push(makeLitter(i));
  for (let i = 0; i < 4; i++) { const h = { c: person({}) }; helpers.push(h); placeHelper(h); }
  document.querySelector('#task').onclick = () => { if (task) { clearTask(); nextIn = 1; C.toast('Okay, here is a different task.'); } };
}
export function nearHelper(p) {
  if (p.ride) return null;
  for (const h of helpers) if (!h.done && Math.hypot(h.x - p.x, h.z - p.z) < 2.2 && p.y < 1.2) return h;
  return null;
}
export function helpNeighbour(h) {
  C.doBusy(h.job[2], h.job[3], () => {
    h.done = 1; C.G.money += 10; C.refreshHUD(); C.save(); say(h.c, 'Thank you so much!', 2.4); C.fx(h.c.g.position);
    C.toast(`${h.job[1]}: +$10 for helping a neighbour!`); C.beep(880, .08, 'sine', .04); setTimeout(() => C.beep(1175, .12, 'sine', .04), 90);
    setTimeout(() => placeHelper(h), 40000);
  });
}
export const helperLabel = h => h.job[1].toLowerCase() + ' for $10';
export const taskStep = () => step();

const _v = new THREE.Vector3();
export function updateTasks(dt, t, p, cam) {
  const job = C.G.chars[C.G.ci].job || null;
  if (job !== lastJob) { lastJob = job; clearTask(); nextIn = 2; }
  if (!task && job && JOB_TASKS[job]) { nextIn -= dt; if (nextIn <= 0) start(rnd(JOB_TASKS[job])()); }
  if (task && task.tick) task.tick(task, t, dt, p);

  // litter
  for (const m of litter) {
    if (!m.visible) continue;
    if (!p.ride && Math.abs(m.position.x - p.x) < 1 && Math.abs(m.position.z - p.z) < 1 && p.y < .8) {
      m.visible = false; C.G.money += 2; C.refreshHUD(); C.save(); C.toast('Picked up litter: +$2. Thanks for keeping the town clean!'); C.beep(1046, .06, 'triangle', .04);
      setTimeout(() => { const s = litterSpot(); m.position.set(s.x, .07, s.z); m.visible = true; }, 60000);
    }
  }
  for (const h of helpers) { const d = Math.hypot(h.x - p.x, h.z - p.z); h.c.g.visible = d < 90; animate(h.c, h.done ? 'wave' : 'idle', t + h.x); if (h.c.bub) h.c.bub.visible = d < 25; }

  // marker and banner
  const s = step(), el = document.querySelector('#task');
  if (s && s.at) {
    const indoor = (s.at.y || 0) > .5 || s.indoor;
    marker.visible = true; marker.position.set(s.at.x, Math.max(0, s.at.y || 0), s.at.z);
    const H = indoor ? 3 : 40; beam.scale.set(1, H, 1); beam.position.y = H / 2; star.position.y = 2.6 + Math.sin(t * 3) * .15;
    beam.material.opacity = .22 + Math.sin(t * 4) * .06;
    const dx = s.at.x - p.x, dz = s.at.z - p.z, d = Math.hypot(dx, dz), dy = (s.at.y || 0) - p.y;
    _v.set(s.at.x, cam.position.y, s.at.z).applyMatrix4(cam.matrixWorldInverse); const ang = Math.atan2(_v.x, -_v.z);
    const fl = Math.abs(dy) > 2 ? (dy > 0 ? ' · go upstairs' : ' · go downstairs') : '';
    const html = `<b>${task.icon} ${task.title}</b> <span class="pay">$${task.pay}</span><br>${s.text}<div class="tdist"><i style="transform:rotate(${ang.toFixed(2)}rad)"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2 21 21 12 16 3 21Z" fill="#2a1b3d"/></svg></i> ${d < 3 ? 'You are here!' : Math.round(d) + ' m' + fl}</div>`;
    if (el._h !== html) { el._h = html; el.innerHTML = html; }
    el.hidden = false;
  } else if (!job) {
    marker.visible = false;
    const html = '<b>💵 Earn money</b><br>Get a job (Jobs button), help neighbours, do chores or pick up litter.';
    if (el._h !== html) { el._h = html; el.innerHTML = html; } el.hidden = false;
  } else { marker.visible = false; el.hidden = true; el._h = ''; }
}
window.LTtasks = { get dbg() { return [nextIn, lastJob]; }, get task() { return task; }, start: (job, i = 0) => { clearTask(); start(JOB_TASKS[job][i]()); }, helpers, litter, finishStep: () => finishStep() };
