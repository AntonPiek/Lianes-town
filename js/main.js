// Liane's Town: game setup, controls, physics, camera and the main loop.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeTextures } from './tex.js';
import { query, colliders, Builder } from './build.js';
import { buildWorld, places, houses, SEA_X, POOL, lampSpots } from './world.js';
import { initDayNight, updateDayNight, addBeam, clockText, setLightBudget } from './daynight.js';
import { updateDoors, houseView, X, F } from './house.js';
import { things, nearThing, setOpen, updateThings, LABEL } from './interact.js';
import { npcs, spawnNPCs, nearNPC, updateNPCs, fact } from './npc.js';
import { initTasks, updateTasks, nearTask, doTask, taskStep, nearHelper, helpNeighbour, helperLabel } from './tasks.js';
import { buildings, lifts, showroom, animalAreas, staffSpots } from './pub.js';
import { makeAnimal, updateAnimal, hearts, updateHearts, randomName } from './animals.js';
import { makeChar, setLook, animate, nameTag, bubble, STROKES } from './char.js';
import { TYPES, typeById, makeVehicle, animateVehicle, COLORS } from './veh.js';
import { DEFAULT_CHARS, JOBS, BUILD, RECIPES, housePrice } from './data.js';
import { voice, joinVoice, setMic, updateVoice } from './voice.js';
import { net, connect, sendState, updateInfo, sendChat } from './net.js';
import { initUI, toast, showWhere, refreshHUD, addChatLine } from './ui.js';

const $ = s => document.querySelector(s);
const coarse = matchMedia('(pointer:coarse)').matches;
if (coarse) document.body.classList.add('coarse');
const progress = (p, t) => { $('#loadbar i').style.width = (p * 100) + '%'; if (t) $('#loadtxt').textContent = t; };
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

// ---------- saved game ----------
const SAVE = 'lianes-town-v2';
export const G = {
  chars: DEFAULT_CHARS.map(c => ({ ...c })), ci: 0, money: 500, bag: [], paints: [], house: null,
  quality: coarse ? 'low' : 'high', battery: coarse, hour: 9, timeSpeed: 'normal', stroke: 'free', fpv: true, owned: null, build: {}, placed: [],
};
try { Object.assign(G, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (e) { }
if (!G.owned) G.owned = G.house != null ? [G.house] : [];
export function save() { try { localStorage.setItem(SAVE, JSON.stringify({ chars: G.chars, ci: G.ci, money: G.money, bag: G.bag, paints: G.paints, house: G.house, quality: G.quality, qPicked: G.qPicked, battery: G.battery, pet: G.pet, stroke: G.stroke, fpv: G.fpv, owned: G.owned, build: G.build, placed: G.placed, hour: G.hour, timeSpeed: G.timeSpeed })); } catch (e) { } }

// ---------- renderer ----------
const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(R.domElement);
const S = new THREE.Scene();
S.fog = new THREE.Fog('#cfe6fb', 90, 260);
const cam = new THREE.PerspectiveCamera(60, 1, .1, 520);
const hemi = new THREE.HemisphereLight('#dcefff', '#6d8f52', 1.1); S.add(hemi);
const sun = new THREE.DirectionalLight('#fff1d6', 2.6); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 200 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
S.add(sun, sun.target);
// three graphics levels: high (sharp), low (smooth) and fast (for older phones)
export const QUALITY = ['high', 'low', 'fast'];
function applyQuality() {
  const q = QUALITY.includes(G.quality) ? G.quality : 'low';
  R.setPixelRatio(Math.min(devicePixelRatio, q === 'high' ? 2 : q === 'low' ? 1.1 : .8));
  sun.castShadow = q !== 'fast';
  const ms = q === 'high' ? 2048 : 1024; sun.shadow.mapSize.set(ms, ms);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  setLightBudget(q === 'high' ? 4 : q === 'low' ? 2 : 0, q !== 'fast');
  resize();
}
// if the game runs slowly, drop the graphics level by itself (unless the player picked one in Settings)
let fpsN = 0, fpsT = 0, fpsWait = 6;
function watchSpeed(raw) {
  if (G.qPicked || document.hidden || uiOpen) { fpsN = fpsT = 0; return; }
  fpsWait -= raw; if (fpsWait > 0) return;
  fpsN++; fpsT += raw;
  if (fpsT < 4) return;
  const fps = fpsN / fpsT; fpsN = fpsT = 0;
  const i = QUALITY.indexOf(G.quality);
  if (fps < (G.battery ? 22 : 27) && i < QUALITY.length - 1) { G.quality = QUALITY[i + 1]; save(); applyQuality(); fpsWait = 3; toast('Made the graphics lighter so the game runs smoother'); }
}
function resize() { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', resize);

// ---------- game objects ----------
const vehicles = []; let dnReady = false;
// one game day takes an hour of real time (30 minutes of day, 30 of night) unless changed in Settings
export const TIME_SPEEDS = { normal: 24 / 3600, fast: 24 / 600, stop: 0 };
let me, pl, world, allB = [];
const remote = new Map();

function spawnVehicle(t, color, x, z, h = 0) {
  const v = makeVehicle(t, color); v.color = color;
  v.g.position.set(x, v.t.kind === 'boat' ? .5 : v.t.kind === 'jetski' ? -.02 : 0, z); v.g.rotation.y = h; v.h = h;
  if (dnReady) addBeam(v);
  S.add(v.g); vehicles.push(v); return v;
}

// ---------- input ----------
const keys = {};
const joy = { x: 0, y: 0, id: null, ox: 0, oy: 0 };
const ptr = new Map(); let pinch = 0;
let yaw = Math.PI, pitch = .32, dist = 9, run = false, uiOpen = false;
export const setUIOpen = v => { uiOpen = v; };
let avatarView = false; const avatarCam = on => { avatarView = on && !pl.ride; };

function setupInput() {
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    keys[e.code] = true;
    if (e.code === 'KeyE') action();
    if (e.code === 'KeyF') honk();
    if (e.code === 'Space') { jump(); e.preventDefault(); }
    if (e.code === 'Enter') document.querySelector('[data-p=chat]').click();
  });
  addEventListener('keyup', e => keys[e.code] = false);
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  const cv = R.domElement;
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && e.clientX < innerWidth * .42 && joy.id == null) {
      joy.id = e.pointerId; const r = $('#stick').getBoundingClientRect(); joy.ox = r.left + r.width / 2; joy.oy = r.top + r.height / 2; moveJoy(e);
    } else ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  addEventListener('pointermove', e => {
    if (e.pointerId === joy.id) return moveJoy(e);
    const p = ptr.get(e.pointerId); if (!p) return;
    if (ptr.size === 2) {
      const [a, b] = [...ptr.values()]; const before = Math.hypot(a.x - b.x, a.y - b.y);
      p.x = e.clientX; p.y = e.clientY;
      const after = Math.hypot(a.x - b.x, a.y - b.y); dist = Math.min(28, Math.max(3.5, dist * before / Math.max(1, after))); pinch = 1; return;
    }
    if (pinch) { p.x = e.clientX; p.y = e.clientY; return; }
    yaw -= (e.clientX - p.x) * .0065; pitch = Math.min(1.35, Math.max(-.15, pitch + (e.clientY - p.y) * .0045));
    p.x = e.clientX; p.y = e.clientY; camDragT = performance.now();
  });
  const up = e => {
    if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('#knob').style.transform = ''; }
    ptr.delete(e.pointerId); if (!ptr.size) pinch = 0;
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { dist = Math.min(28, Math.max(3.5, dist + e.deltaY * .01)); }, { passive: true });
  $('#tRun').onclick = () => { run = !run; $('#tRun').classList.toggle('on', run); };
  $('#tJump').addEventListener('pointerdown', e => { e.preventDefault(); if (pl.ride) honk(); else jump(); });
  $('#tAct').addEventListener('pointerdown', e => { e.preventDefault(); action(); });
}
let camDragT = 0;
function moveJoy(e) {
  let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const l = Math.hypot(dx, dy), m = 52;
  if (l > m) { dx *= m / l; dy *= m / l; }
  joy.x = dx / m; joy.y = dy / m; $('#knob').style.transform = `translate(${dx}px,${dy}px)`;
}

// ---------- audio (tiny synth, no files) ----------
let AC;
function beep(f = 440, d = .15, type = 'square', vol = .06) {
  try { AC = AC || new AudioContext(); const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.value = vol; g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d); } catch (e) { }
}
function honk() { if (!pl.ride) return; beep(330, .25, 'sawtooth', .05); setTimeout(() => beep(262, .3, 'sawtooth', .05), 60); if (pl.ride.sirens.length) { pl.ride.sirenOn = !pl.ride.sirenOn; } }

// ---------- physics ----------
const STEP = .45, RAD = .3;
function hitWalls(o, r, y, h) {
  let hit = false;
  for (let pass = 0; pass < 2; pass++) {
    for (const b of query(o.x - r - .2, o.x + r + .2, o.z - r - .2, o.z + r + .2)) {
      if (b.y1 <= y + STEP || b.y0 >= y + h) continue;
      const cx = Math.max(b.x0, Math.min(o.x, b.x1)), cz = Math.max(b.z0, Math.min(o.z, b.z1));
      const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz);
      if (d < r) {
        hit = true;
        if (d > 1e-5) { o.x = cx + dx / d * r; o.z = cz + dz / d * r; }
        else { // centre is inside the box: push out the shortest way
          const opts = [[b.x0 - r - o.x, 0], [b.x1 + r - o.x, 0], [0, b.z0 - r - o.z], [0, b.z1 + r - o.z]];
          opts.sort((a, c) => Math.abs(a[0] + a[1]) - Math.abs(c[0] + c[1])); o.x += opts[0][0]; o.z += opts[0][1];
        }
      }
    }
  }
  return hit;
}
function baseGround(x, z) {
  if (x > SEA_X) return Math.max(-2.5, -(x - SEA_X) * .5);
  if (x > POOL.x0 && x < POOL.x1 && z > POOL.z0 && z < POOL.z1) return -1.6;
  return 0;
}
export function waterAt(x, z) {
  if (x > SEA_X) return -.25;
  if (x > POOL.x0 && x < POOL.x1 && z > POOL.z0 && z < POOL.z1) return .1;
  return null;
}
function groundAt(x, z, y, r = .22) {
  let g = baseGround(x, z);
  for (const b of query(x - r, x + r, z - r, z + r)) {
    if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && b.y1 <= y + STEP && b.y1 > g) g = b.y1;
  }
  return g;
}
function ceilingAt(x, z, y, h) {
  let c = 1e9;
  for (const b of query(x - .2, x + .2, z - .2, z + .2)) if (x > b.x0 - .2 && x < b.x1 + .2 && z > b.z0 - .2 && z < b.z1 + .2 && b.y0 > y + STEP && b.y0 < c) c = b.y0;
  return c - h;
}

function jump() { if (pl.ride || !pl.onGround || pl.swim) return; pl.vy = 7.6; pl.onGround = false; }

// ---------- actions (E / big button) ----------
function nearVehicle() {
  let best = null, bd = 1e9;
  for (const v of vehicles) {
    if ((v.driver && v.driver !== 'me') || v.takenBy) continue;
    const d = v.g.position.distanceTo(new THREE.Vector3(pl.x, pl.y, pl.z)) - v.rad;
    if (d < 2 && d < bd) { bd = d; best = v; }
  }
  return best;
}
export function nearShop() { return places.find(p => p.shop && Math.abs(pl.y) < 1 && (Math.hypot(p.door.x - pl.x, p.door.z - pl.z) < 4.5 || (p.counter && Math.hypot(p.counter.x - pl.x, p.counter.z - pl.z) < 3))); }
export function nearLift() { return lifts.find(l => Math.hypot(l.x - pl.x, l.z - pl.z) < 1.6 && Math.abs(pl.y - l.y) < 1); }
let onLift = null; export const setLiftHandler = f => onLift = f;
let onShop = null; export const setShopHandler = f => onShop = f;
function enter(v) {
  pl.ride = v; v.driver = 'me'; v.spd = 0; inCarView = false;
  v.g.add(me.g); me.g.position.copy(v.seat); me.g.rotation.set(0, 0, 0);
  yaw = v.h; beep(520, .08, 'sine', .05);
}
export function exitVehicle() {
  const v = pl.ride; if (!v) return;
  S.attach(me.g); me.g.rotation.set(0, v.h, 0);
  const side = (v.seat.x || .5) > 0 ? 1 : -1;
  for (const s of [side, -side, 0]) {
    const off = s ? new THREE.Vector3(s * ((v.wid || 1) / 2 + .7), 0, 0) : new THREE.Vector3(0, 0, -(v.len || 2) / 2 - .8);
    const p = v.g.localToWorld(off);
    const o = { x: p.x, z: p.z };
    if (!hitWalls(o, RAD, 0, 1.7) || s === 0) { pl.x = o.x; pl.z = o.z; break; }
  }
  pl.y = Math.max(groundAt(pl.x, pl.z, 3), v.boat ? -1 : 0); pl.vy = 0;
  v.driver = null; v.spd = 0; pl.ride = null; me.g.visible = true;
}
// ---------- diving off the starting blocks ----------
const BLOCKS = []; for (let i = 0; i < 10; i++) BLOCKS.push({ x: POOL.x0 + (i + .5) * (POOL.x1 - POOL.x0) / 10, z: POOL.z1 + .6 });
let dive = null;
function nearBlock() {
  if (pl.ride || pl.hitch || pl.swim || dive) return null;
  for (const b of BLOCKS) if (Math.abs(b.x - pl.x) < .9 && Math.abs(b.z - pl.z) < 1.2 && pl.y < 1.2) return b;
  return null;
}
function startDive(b) { if (busy) endBusy(false); dive = { b, t: 0 }; pl.vy = 0; beep(660, .08, 'sine', .04); }
const splashes = [];
function splash(x, z) {
  for (let i = 0; i < 18; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(.08, 6, 4), new THREE.MeshBasicMaterial({ color: '#dff6ff', transparent: true, opacity: .9 }));
    const a = Math.random() * 6.3, sp = 1 + Math.random() * 2; d.position.set(x, .1, z); d.userData.v = new THREE.Vector3(Math.cos(a) * sp, 3 + Math.random() * 3, Math.sin(a) * sp); d.userData.life = 1;
    S.add(d); splashes.push(d);
  }
  beep(180, .25, 'triangle', .06); setTimeout(() => beep(120, .3, 'triangle', .04), 60);
}
function updateSplashes(dt) {
  for (let i = splashes.length - 1; i >= 0; i--) { const d = splashes[i]; d.userData.life -= dt; d.userData.v.y -= 12 * dt; d.position.addScaledVector(d.userData.v, dt); d.material.opacity = Math.max(0, d.userData.life); if (d.userData.life <= 0 || d.position.y < -.2) { S.remove(d); d.geometry.dispose(); splashes.splice(i, 1); } }
}

// ---------- riding along in a friend's vehicle ----------
function nearRide() {
  if (pl.ride || pl.hitch) return null; let best = null, bd = 1e9;
  for (const [id, r] of remote) {
    if (!r.v || !r.v.seats.length) continue;
    const d = Math.hypot(r.v.g.position.x - pl.x, r.v.g.position.z - pl.z) - r.v.rad;
    if (d < (r.v.boat ? 3 : 2) && d < bd && Math.abs(r.v.g.position.y - pl.y) < 3) { bd = d; best = { id, r }; }
  }
  return best;
}
const rideName = id => net.peers.get(id)?.info?.name || 'your friend';
function hitch(rd) {
  const used = new Set([...net.peers.values()].filter(p => p.state.ps === rd.id).map(p => p.state.pi));
  const i = rd.r.v.seats.findIndex((_, k) => !used.has(k));
  if (i < 0) return toast(`The ${rd.r.v.t.n.toLowerCase()} is full!`);
  if (busy) endBusy(false);
  pl.hitch = { id: rd.id, i }; pl.swim = false; pl.vy = 0;
  rd.r.v.g.add(me.g); me.g.position.copy(rd.r.v.seats[i]); me.g.rotation.set(0, 0, 0);
  beep(520, .08, 'sine', .05); toast(`You hopped in with ${rideName(rd.id)}! ${coarse ? 'Tap Get out' : 'Press E'} to get off.`);
}
function unhitch(msg) {
  const h = pl.hitch; if (!h) return; pl.hitch = null;
  const v = remote.get(h.id)?.v;
  S.attach(me.g); me.g.visible = true;
  if (v && v.g.parent) {
    for (const sd of [1, -1, 0]) {
      const off = sd ? new THREE.Vector3(sd * ((v.wid || 1.4) / 2 + .7), 0, v.seats[h.i].z) : new THREE.Vector3(0, 0, -(v.len || 2) / 2 - .8);
      const w = v.g.localToWorld(off);
      if (!hitWalls({ x: w.x, z: w.z }, RAD, 0, 1.7) || sd === 0) { pl.x = w.x; pl.z = w.z; break; }
    }
  }
  pl.y = Math.max(groundAt(pl.x, pl.z, 3), v && v.boat ? -1 : 0); pl.vy = 0;
  me.g.rotation.set(0, pl.face, 0); me.g.position.set(pl.x, pl.y, pl.z);
  if (msg) toast(msg); beep(420, .08, 'sine', .05);
}
function action() {
  if (uiOpen) return;
  if (pl.hitch) return unhitch();
  if (doTask(pl)) return;
  if (pl.ride) return exitVehicle();
  const hp = nearHelper(pl); if (hp) return helpNeighbour(hp);
  if (pl.swim) { const k = Object.keys(STROKES); G.stroke = k[(k.indexOf(G.stroke) + 1) % k.length]; save(); toast('Swimming ' + STROKES[G.stroke]); return; }
  const blk = nearBlock(); if (blk) return startDive(blk);
  const rd = nearRide(); if (rd) return hitch(rd);
  const v = nearVehicle(); if (v) return enter(v);
  const lf = nearLift(); if (lf && onLift) return onLift(lf, lifts.filter(l => l.b === lf.b));
  const an = nearAnimal(); if (an && onAnimal) return onAnimal(an);
  const np = nearNPC(pl); if (np && onNPC) return onNPC(np);
  const th = nearThing(pl); if (th) return useThing(th);
  const sh = nearShop(); if (sh && onShop) return onShop(sh.shop);
  const mp = nearAnimal(true); if (mp && onAnimal) onAnimal(mp);
}
export function teleport(p, y = 0) { if (pl.hitch) unhitch(); if (pl.ride) exitVehicle(); pl.x = p.x; pl.z = p.z; pl.y = y; pl.vy = 0; }
export function spawnForMe(t, color) {
  if (pl.ride) exitVehicle();
  if (t.kind === 'boat' || t.kind === 'jetski') {
    const z = Math.max(-80, Math.min(80, pl.z)); const v = spawnVehicle(t, color, SEA_X + (t.kind === 'boat' ? 12 : 5), z, Math.PI / 2);
    teleport({ x: SEA_X + 3, z }); enter(v); return;
  }
  let x = pl.x + Math.sin(yaw) * 3.5, z = pl.z + Math.cos(yaw) * 3.5;
  if (pl.y > .5 || hitWalls({ x, z }, 1.2, 0, 1.5)) { x = pl.x; z = pl.z; }
  const v = spawnVehicle(t, color, x, z, yaw);
  // remove old cars I spawned so the town doesn't fill up
  mine.push(v); while (mine.length > 3) { const o = mine.shift(); if (o.driver !== 'me') { S.remove(o.g); vehicles.splice(vehicles.indexOf(o), 1); } }
  enter(v);
}
const mine = [];
let inCarView = false;

// ---------- player ----------
export function myLook() {
  const c = G.chars[G.ci], j = JOBS.find(j => j.id === c.job);
  return { ...c, hat: j?.hat, hatColor: j?.hatColor, coat: j?.coat };
}
export function restyle() { setLook(me, myLook()); refreshHUD(); updateInfo(info()); save(); }
const info = () => ({ name: G.chars[G.ci].name, look: myLook(), house: G.house, job: G.chars[G.ci].job || null, pet: G.pet || null });

// ---------- dogs and cats ----------
export const animals = []; let myPet = null, heartList = [];
function spawnAnimals() {
  let n = 0;
  for (const A of animalAreas) for (let i = 0; i < A.n; i++, n++) {
    const a = makeAnimal(A.kind, n * 3 + i, A.kind === 'dog' ? .85 + (n % 3) * .15 : 1);
    a.name = randomName(A.kind, n); a.area = A;
    a.g.position.set(A.x0 + Math.random() * (A.x1 - A.x0), A.y, A.z0 + Math.random() * (A.z1 - A.z0)); a.g.rotation.y = Math.random() * 6;
    S.add(a.g); animals.push(a);
  }
  if (G.pet) makeMyPet(G.pet);
}
function makeMyPet(p) {
  if (myPet) { S.remove(myPet.g); animals.splice(animals.indexOf(myPet), 1); }
  myPet = makeAnimal(p.kind, p.c, p.kind === 'dog' ? 1 : 1); myPet.name = p.name; myPet.mine = true;
  myPet.g.position.set(pl.x - 1, pl.y, pl.z - 1); S.add(myPet.g); animals.push(myPet);
}
export function nearAnimal(mine = false) {
  if (pl.ride) return null; let best = null, bd = 1.9;
  for (const a of animals) { if (!!a.mine !== mine) continue; const d = Math.hypot(a.g.position.x - pl.x, a.g.position.z - pl.z); if (d < bd && Math.abs(a.g.position.y - pl.y) < 1.2) { bd = d; best = a; } }
  return best;
}
function animalSound(a, happy) {
  if (a.kind === 'dog') { beep(happy ? 300 : 240, .09, 'sawtooth', .05); setTimeout(() => beep(happy ? 360 : 200, .12, 'sawtooth', .05), 140); }
  else { beep(700, .1, 'sine', .05); setTimeout(() => beep(900, .2, 'sine', .04), 90); setTimeout(() => beep(620, .25, 'sine', .04), 260); }
}
export const petAPI = {
  pet(a) { a.mood = 2.5; heartList.push(...hearts(S, a.g.position)); animalSound(a, true); toast(`${a.name} loves that!`); },
  feed(a) { if (G.money < 5) return toast('You need $5 for pet food'); G.money -= 5; refreshHUD(); save(); a.mood = 3; beep(180, .05, 'square', .04); setTimeout(() => beep(160, .05, 'square', .04), 150); setTimeout(() => animalSound(a, true), 500); heartList.push(...hearts(S, a.g.position)); toast(`${a.name} ate it all up. Yum!`); },
  adopt(a, name) {
    name = (name || a.name).trim().slice(0, 16) || a.name;
    G.pet = { kind: a.kind, c: a.colorIdx, name }; save(); makeMyPet(G.pet); myPet.g.position.copy(a.g.position);
    heartList.push(...hearts(S, a.g.position)); animalSound(a, true); updateInfo(info()); toast(`${name} is your pet now! They will follow you everywhere.`);
  },
  letGo() { if (!myPet) return; toast(`${myPet.name} went back to the shelter.`); S.remove(myPet.g); animals.splice(animals.indexOf(myPet), 1); myPet = null; G.pet = null; save(); updateInfo(info()); },
  rename(name) { if (!myPet || !name.trim()) return; myPet.name = G.pet.name = name.trim().slice(0, 16); save(); updateInfo(info()); },
  get mine() { return myPet; },
};
let onAnimal = null; export const setAnimalHandler = f => onAnimal = f;
let onNPC = null, onCook = null, onRead = null;
export const setNPCHandler = (f, cook, read) => { onNPC = f; onCook = cook; onRead = read; };

// ---------- doing things: TV, fridge, cupboards, cooking, chores, reading, sleeping ----------
let busy = null; const choreT = new Map();
function doBusy(state, secs, done, prop) {
  busy = { state, until: performance.now() / 1000 + secs, done, prop };
  if (prop) { prop.userData.home = { p: prop.parent, pos: prop.position.clone(), rot: prop.rotation.clone() }; me.g.add(prop); prop.position.set(.35, .05, .45); prop.rotation.set(0, 0, .5); }
}
function endBusy(ok) {
  const b = busy; busy = null; if (!b) return;
  if (b.prop) { const h = b.prop.userData.home; h.p.add(b.prop); b.prop.position.copy(h.pos); b.prop.rotation.copy(h.rot); }
  if (ok && b.done) b.done();
}
function chore(th, what) {
  const now = performance.now() / 1000, last = choreT.get(th) || -999;
  if (now - last > 45) { choreT.set(th, now); G.money += 5; refreshHUD(); save(); toast(`${what} Chore done: +$5 pocket money!`); beep(880, .08, 'sine', .04); setTimeout(() => beep(1175, .12, 'sine', .04), 90); }
  else toast(`${what} It is already sparkling clean!`);
}
export function useThing(th) {
  const k = th.kind;
  if (k === 'tv') { setOpen(th, !th.state); beep(th.state ? 660 : 330, .06, 'sine', .04); return; }
  if (k === 'fridge' || k === 'wardrobe') { setOpen(th, !th.state); beep(220, .05, 'triangle', .04); if (th.state && k === 'fridge' && Math.random() < .5) { G.bag.push('Juice box'); toast('You grabbed a juice box from the fridge.'); save(); } return; }
  if (k === 'cook') return onCook && onCook(r => doBusy('cook', 3, () => { G.bag.push('Homemade ' + r[0].toLowerCase()); save(); toast(`You made ${r[1]}! Yum. It's in your bag.`); beep(990, .1, 'sine', .04); }));
  if (k === 'books') return doBusy('read', 2.5, () => onRead && onRead(fact()));
  if (k === 'dishes') return doBusy('cook', 3, () => chore(th, 'The dishes are clean!'));
  if (k === 'laundry') return doBusy('cook', 3, () => chore(th, 'The clothes are washing!'));
  if (k === 'broom') return doBusy('sweep', 4, () => chore(th, 'The floor is swept!'), th.mesh);
  if (k === 'wash') return doBusy('cook', 2, () => toast('Squeaky clean hands!'));
  if (k === 'bath') return doBusy('idle', 2, () => toast('Splish splash! A warm bubble bath.'));
  if (k === 'bed') { fadeTo(() => { G.hour = 7; save(); toast('Good morning! You slept all night.'); }); }
}
function fadeTo(mid) { const f = $('#fade'); f.style.opacity = 1; setTimeout(() => { mid(); setTimeout(() => f.style.opacity = 0, 400); }, 700); }

// ---------- building: put furniture from the Hardware Store in your own house ----------
const placedObjs = [];
const MAKERS = {
  wall: L => L.box(2, 2.6, .15, 'plaster|#f4efe6', 0, 0, 0), fence: L => { L.box(2, .9, .08, 'wood|#ffffff', 0, 0, 0); },
  rug: L => F.rug(L, 2.4, 1.8, '#ffd6a5'), sofa: L => F.sofa(L, '#6c8fbf'), armchair: L => F.armchair(L, '#d9a066'), bed: L => F.bed(L, '#ff9ec9'), bunk: L => F.bunk(L, '#38b6e8'),
  counter: L => F.counter(L, 2.4), wardrobe: L => F.wardrobe(L), toys: L => F.toys(L),
};
export function ownHouseAt(p) {
  for (const i of G.owned) { const h = houses[i]; if (!h) continue; const b = h.box; if (p.x > b.x0 - 7 && p.x < b.x1 + 7 && p.z > b.z0 - 7 && p.z < b.z1 + 7) return h; }
  return null;
}
function buildPlaced(rec) {
  const B = new Builder(), c0 = colliders.length, t0 = things.length;
  const L = new X(B, rec.x, rec.z, rec.r, rec.y);
  (MAKERS[rec.id] || F[rec.id])(L);
  const g = B.build(S);
  placedObjs.push({ rec, g, cols: colliders.slice(c0), th: things.slice(t0) });
}
export function placeItem(id) {
  if (!(G.build[id] > 0)) return toast('Buy it at the Hardware Store first');
  if (!ownHouseAt(pl)) return toast('Go inside your own house or garden to build');
  const r = Math.round((pl.face + Math.PI) / (Math.PI / 2)) * (Math.PI / 2);
  const rec = { id, x: +(pl.x + Math.sin(pl.face) * 1.6).toFixed(2), z: +(pl.z + Math.cos(pl.face) * 1.6).toFixed(2), y: +pl.y.toFixed(2), r };
  G.build[id]--; G.placed.push(rec); buildPlaced(rec); save();
  toast(`Placed: ${BUILD.find(b => b[0] === id)[1]}!`); beep(523, .06, 'sine', .04); setTimeout(() => beep(784, .1, 'sine', .04), 80);
}
export function placedNear() { return placedObjs.filter(o => Math.hypot(o.rec.x - pl.x, o.rec.z - pl.z) < 9 && Math.abs(o.rec.y - pl.y) < 1.5); }
export function pickUp(o) {
  S.remove(o.g); o.cols.forEach(c => c.off = true); o.th.forEach(t => things.splice(things.indexOf(t), 1));
  placedObjs.splice(placedObjs.indexOf(o), 1); G.placed.splice(G.placed.indexOf(o.rec), 1);
  G.build[o.rec.id] = (G.build[o.rec.id] || 0) + 1; save(); toast('Picked it up. It is back in your build list.');
}
export function buyHouse(i) {
  const p = housePrice(houses[i]); if (G.owned.includes(i)) return;
  if (G.money < p) return toast(`You need $${p - G.money} more. Work at a job to earn it!`);
  G.money -= p; G.owned.push(i); if (G.house == null) G.house = i; save(); restyle(); toast(`You bought ${houses[i].name}! Congratulations!`);
  beep(660, .1, 'sine', .05); setTimeout(() => beep(880, .1, 'sine', .05), 120); setTimeout(() => beep(1320, .2, 'sine', .05), 240);
}
export function sellHouse(i) {
  const k = G.owned.indexOf(i); if (k < 0) return;
  const p = Math.round(housePrice(houses[i]) * .9); G.owned.splice(k, 1); G.money += p;
  // things you built there go back to your build list
  for (const o of [...placedObjs]) { const b = houses[i].box; if (o.rec.x > b.x0 - 7 && o.rec.x < b.x1 + 7 && o.rec.z > b.z0 - 7 && o.rec.z < b.z1 + 7) pickUp(o); }
  if (G.house === i) G.house = G.owned[0] ?? null; save(); restyle(); toast(`Sold ${houses[i].name} for $${p}.`);
}
function updateAnimals(dt) {
  const owner = { x: pl.x, y: pl.y, z: pl.z };
  for (const a of animals) {
    if (a.mine) { a.g.visible = !pl.ride; if (pl.ride) { a.g.position.set(pl.x, pl.y, pl.z); continue; } updateAnimal(a, dt, owner, null); continue; }
    const d = Math.hypot(a.g.position.x - pl.x, a.g.position.z - pl.z);
    a.g.visible = d < 90; if (d > 60) continue;
    updateAnimal(a, dt, null, a.area, d < 3 ? owner : null);
  }
  for (const r of remote.values()) if (r.pet) { const o = r.v ? null : { x: r.x, y: r.y, z: r.z }; r.pet.g.visible = !!o; if (o) updateAnimal(r.pet, dt, o, null); else r.pet.g.position.set(r.x, r.y, r.z); }
  updateHearts(S, heartList, dt);
}

// ---------- remote players ----------
function syncPeers() {
  for (const [id, p] of net.peers) {
    let r = remote.get(id);
    if (p.gone) { if (r) { S.remove(r.c.g); if (r.v) S.remove(r.v.g); if (r.pet) S.remove(r.pet.g); remote.delete(id); } net.peers.delete(id); continue; }
    if (!r && (p.info.look || p.state.x != null)) { const c = makeChar(p.info.look || { name: 'Player', skin: 1, hair: 0, style: 0, shirt: 4, pants: 5, shoes: 12 }); S.add(c.g); r = { c, x: p.state.x || 0, y: p.state.y || 0, z: p.state.z || 0, f: 0, v: null, vk: '' }; remote.set(id, r); }
    if (!r) continue;
    if (p.info.look && JSON.stringify(p.info.look) !== JSON.stringify(r.c.look)) setLook(r.c, p.info.look);
    const pk = p.info.pet ? p.info.pet.kind + p.info.pet.c + p.info.pet.name : '';
    if (pk !== (r.petKey || '')) { if (r.pet) S.remove(r.pet.g); r.pet = null; if (p.info.pet) { r.pet = makeAnimal(p.info.pet.kind, p.info.pet.c); r.pet.name = p.info.pet.name; r.pet.g.position.set(r.x - 1, r.y, r.z - 1); S.add(r.pet.g); } r.petKey = pk; }
    if (r.tagName !== p.info.name) { if (r.tag) r.c.g.remove(r.tag); r.tag = nameTag(p.info.name || 'Player'); r.tag.position.y = 2.45 / (r.c.g.scale.x || 1); r.c.g.add(r.tag); r.tagName = p.info.name; }
  }
  refreshHUD();
}
function updateRemote(dt, t) {
  for (const [id, r] of remote) {
    const s = net.peers.get(id)?.state; if (!s || s.x == null) continue;
    // updates arrive ~10 times a second: guess where a moving vehicle is now, then glide there smoothly
    const age = Math.min(.4, (performance.now() - (net.peers.get(id)?.t || 0)) / 1000);
    let tx = s.x, tz = s.z;
    if (s.v && s.sp) { tx += Math.sin(s.f) * s.sp * age; tz += Math.cos(s.f) * s.sp * age; }
    const jump = Math.hypot(tx - r.x, tz - r.z) > 25; // teleported: don't slide across town
    const k = jump ? 1 : 1 - Math.exp(-dt * (s.v ? 14 : 10));
    r.x += (tx - r.x) * k; r.y += (s.y - r.y) * k; r.z += (tz - r.z) * k;
    let df = (s.f - r.f + Math.PI * 3) % (Math.PI * 2) - Math.PI; r.f += df * k;
    const vk = s.v ? s.v + '|' + s.vc : '';
    if (vk !== r.vk) {
      if (r.v) { S.attach(r.c.g); S.remove(r.v.g); r.v = null; }
      if (s.v && typeById(s.v)) { r.v = makeVehicle(typeById(s.v), s.vc || '#ffffff'); S.add(r.v.g); r.v.g.add(r.c.g); r.c.g.position.copy(r.v.seat); r.c.g.rotation.set(0, r.v.side ? Math.PI / 2 : 0, 0); }
      r.c.g.visible = !(r.v && r.v.hide);
      r.vk = vk;
    }
    // hide my parked copy of a vehicle a friend is now driving, so there is only one
    if (r.v) for (const lv of vehicles) if (!lv.driver && lv.t === r.v.t && Math.hypot(lv.g.position.x - r.x, lv.g.position.z - r.z) < 2.5) { lv.takenBy = id; lv.takenT = t; lv.g.visible = false; }
    // a friend riding along in someone's vehicle
    const hv = s.ps ? (s.ps === net.id ? pl.ride : remote.get(s.ps)?.v) : null;
    if (hv && hv.seats[s.pi || 0]) {
      if (r.c.g.parent !== hv.g) hv.g.add(r.c.g);
      r.c.g.position.copy(hv.seats[s.pi || 0]); r.c.g.rotation.set(0, 0, 0); r.c.g.visible = !hv.hide; r.hitched = true;
      animate(r.c, hv.seatPose(), t); if (r.bubble && t > r.bubbleT) { r.c.g.remove(r.bubble); r.bubble = null; } continue;
    } else if (r.hitched) { S.attach(r.c.g); r.c.g.visible = true; r.hitched = false; }
    if (r.v) { r.v.g.position.set(r.x, r.y, r.z); r.v.g.rotation.y = r.f; r.v.spd = s.sp || 0; r.v.steer = s.st || 0; r.v.sirenOn = !!s.sr; animateVehicle(r.v, dt, t); }
    else { r.c.g.position.set(r.x, r.y, r.z); r.c.g.rotation.y = r.f; }
    animate(r.c, s.a || 'idle', t);
    if (r.bubble && t > r.bubbleT) { r.c.g.remove(r.bubble); r.bubble = null; }
  }
}
function chatBubble(id, text) {
  const r = id === net.id ? { c: me, self: true } : remote.get(id); if (!r) return;
  if (r.bubble) r.c.g.remove(r.bubble);
  r.bubble = bubble(text); r.bubble.position.y = 3.0 / (r.c.g.scale.x || 1); r.c.g.add(r.bubble); r.bubbleT = performance.now() / 1000 + 6;
  if (r.self) { meBubble = r; }
}
let meBubble = null;

// ---------- camera ----------
const ray = new THREE.Raycaster();
// first person: look through your character's eyes when you are inside a house or building
let fpOn = false;
const fpWant = () => G.fpv && !pl.ride && !pl.hitch && !avatarView && !pl.swim;
function updateCamera(dt, inside) {
  const fp = !!inside && fpWant();
  if (fp !== fpOn) { fpOn = fp; pitch = fp ? .32 : .45; }
  if (!pl.ride && !pl.hitch) me.g.visible = !fp;
  if (fp) {
    const eye = G.chars[G.ci].small ? 1.0 : 1.62, la = Math.max(-1.2, Math.min(1.2, -(pitch - .32) * 1.4));
    cam.position.set(pl.x + Math.sin(yaw) * .12, pl.y + eye, pl.z + Math.cos(yaw) * .12);
    cam.lookAt(cam.position.x + Math.sin(yaw) * Math.cos(la), cam.position.y + Math.sin(la), cam.position.z + Math.cos(yaw) * Math.cos(la));
    return;
  }
  const v = pl.ride || (pl.hitch && remote.get(pl.hitch.id)?.v) || null;
  const tgt = new THREE.Vector3(pl.x, pl.y + (G.chars[G.ci].small ? 1 : 1.55), pl.z);
  if (v) { tgt.copy(v.g.position); tgt.y += v.boat ? 2.5 : 1.4; }
  // follow the car's heading when not dragging
  if (v && performance.now() - camDragT > 1200) { const d = (v.g.rotation.y - yaw + Math.PI * 3) % (Math.PI * 2) - Math.PI; yaw += d * Math.min(1, dt * 2.5); }
  let d = v ? dist + (v.len || 2) * .7 : dist, p = pitch;
  if (avatarView) { yaw = pl.face + Math.PI; d = G.chars[G.ci].small ? 2.2 : 3.4; p = .12; tgt.x += -Math.cos(yaw) * (innerWidth > 700 ? .9 : .75); tgt.z += Math.sin(yaw) * (innerWidth > 700 ? .9 : .75); tgt.y -= .25; }
  if (inside) { d = Math.min(d, 9); p = Math.max(p, .95); }
  const dir = new THREE.Vector3(-Math.sin(yaw) * Math.cos(p), Math.sin(p), -Math.cos(yaw) * Math.cos(p));
  // keep the camera out of walls of nearby houses
  const near = allB.filter(h => h.detail.visible && Math.hypot((h.box.x0 + h.box.x1) / 2 - tgt.x, (h.box.z0 + h.box.z1) / 2 - tgt.z) < 22 + d);
  if (near.length) {
    ray.set(tgt, dir); ray.far = d;
    const objs = []; for (const h of near) { for (const g of h.levels) if (g.visible) objs.push(g); if (h.roof.visible) objs.push(h.roof); }
    const hits = ray.intersectObjects(objs, true).filter(h => !h.object.material.transparent);
    if (hits.length) d = Math.max(1, hits[0].distance - .3);
  }
  const want = tgt.clone().addScaledVector(dir, d);
  want.y = Math.max(want.y, (waterAt(want.x, want.z) ?? 0) + .3, baseGround(want.x, want.z) + .4);
  cam.position.lerp(want, inside ? 1 : Math.min(1, dt * 12));
  cam.lookAt(tgt);
}

// ---------- the main loop ----------
let lastClock = '', last = 0, whereName = '', t0 = 0;
// battery saver: draw at most 30 frames a second, and only 12 when nobody has touched anything for a while
let lastInput = 0;
for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(ev, () => lastInput = performance.now(), { passive: true, capture: true });
function frameGap(now) {
  if (!G.battery) return 0;
  const still = now - lastInput > 12000 && !pl.ride && !pl.hitch && !dive && !busy && !net.peers.size;
  return still ? 1000 / 12 : 1000 / 30;
}
function loop(now) {
  requestAnimationFrame(loop);
  const gap = frameGap(now);
  if (gap && now - last < gap - 3) return;
  const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; const t = now / 1000;
  if (raw > 0 && raw < 1 && gap < 50) watchSpeed(raw);
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
  let s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x;
  if (uiOpen) f = s = 0;
  f = Math.max(-1, Math.min(1, f)); s = Math.max(-1, Math.min(1, s));
  const running = run || keys.ShiftLeft || keys.ShiftRight;
  let animState = 'idle';

  updateRemote(dt, t);
  let diveK = 0;
  if (dive) {
    // step up onto the block, crouch, then a long flat dive into the water
    dive.t += dt; const b = dive.b, T = dive.t;
    pl.face = Math.PI; me.g.rotation.y = pl.face;
    if (T < .45) { pl.x = b.x; pl.z = b.z; pl.y = .7; diveK = 0; }
    else {
      const k = Math.min(1, (T - .45) / .75); diveK = k;
      pl.x = b.x; pl.z = b.z - k * 4.6; pl.y = .7 + Math.sin(k * Math.PI) * .9 - k * 1.75;
      if (k >= 1) { splash(pl.x, pl.z + .6); dive = null; pl.vy = 0; pl.swim = true; toast('Splash! Great dive!'); }
    }
    animState = 'dive';
  } else if (pl.hitch) {
    const r = remote.get(pl.hitch.id), v = r && r.v;
    if (!v || !v.seats[pl.hitch.i]) unhitch('The driver got out, so you hopped off.');
    else {
      if (me.g.parent !== v.g) v.g.add(me.g);
      me.g.position.copy(v.seats[pl.hitch.i]); me.g.rotation.set(0, 0, 0);
      const w = v.g.localToWorld(v.seats[pl.hitch.i].clone()); pl.x = w.x; pl.z = w.z; pl.y = v.g.position.y; pl.face = v.g.rotation.y;
      animState = v.seatPose(); me.g.visible = !v.hide || inCarView;
    }
  } else if (pl.ride) {
    const v = pl.ride, T = v.t, max = T.max * (running ? 1 : .8);
    v.spd += f * T.acc * dt;
    if (!f || Math.sign(f) !== Math.sign(v.spd)) v.spd *= 1 - (f ? 2.5 : .9) * dt;
    v.spd = Math.max(-max * .35, Math.min(max, v.spd));
    v.steer += (-s - v.steer) * Math.min(1, dt * 6);
    const turn = (v.boat ? .7 : v.t.kind ? 2.4 : 1.7) * Math.min(1, Math.abs(v.spd) / 4) * Math.sign(v.spd || 1);
    v.h += v.steer * turn * dt;
    const nx = v.g.position.x + Math.sin(v.h) * v.spd * dt, nz = v.g.position.z + Math.cos(v.h) * v.spd * dt;
    const inWater = nx > SEA_X + (v.t.kind === 'boat' ? 6 : 1.5);
    if (!!v.boat !== inWater || nx > 300 || nx < -158 || Math.abs(nz) > 116) v.spd *= -.3;
    else {
      // test circles along the vehicle's length
      const L = v.len || 1, n = L > 3 ? 3 : 1, o = { x: nx, z: nz }; let hit = false;
      for (let i = 0; i < n; i++) {
        const off = n === 1 ? 0 : (i - 1) * (L / 2 - v.rad * .8);
        const c = { x: o.x + Math.sin(v.h) * off, z: o.z + Math.cos(v.h) * off }, c0 = { ...c };
        if (!v.boat && hitWalls(c, v.rad * .9, .1, 1.6)) { hit = true; o.x += c.x - c0.x; o.z += c.z - c0.z; }
      }
      for (const u of vehicles) if (u !== v) { const dx = o.x - u.g.position.x, dz = o.z - u.g.position.z, d = Math.hypot(dx, dz), m = v.rad + u.rad * .9; if (d < m && d > .01) { o.x = u.g.position.x + dx / d * m; o.z = u.g.position.z + dz / d * m; hit = true; } }
      if (hit) v.spd *= .5;
      v.g.position.x = o.x; v.g.position.z = o.z;
    }
    const gy = v.boat ? (v.t.kind === 'boat' ? .5 : -.02) + Math.sin(t * 1.6) * .06 : v.t.kind === 'hover' ? .12 + Math.sin(t * 4) * .04 : groundAt(v.g.position.x, v.g.position.z, .3, .4);
    v.g.position.y += (gy - v.g.position.y) * Math.min(1, dt * 10);
    v.g.rotation.y = v.h;
    if (v.side) { me.g.rotation.y = Math.PI / 2; } else me.g.rotation.y = 0;
    if (v.boat) v.g.rotation.z = Math.sin(t * 1.2) * .03;
    animateVehicle(v, dt, t);
    pl.x = v.g.position.x; pl.z = v.g.position.z; pl.y = v.g.position.y; pl.face = v.h;
    animState = v.sit === true ? 'sit' : v.sit === 'bike' ? 'ride' : 'stand';
    me.g.visible = !v.hide || inCarView;
  } else {
    // first person: the stick's left/right turns your head and body, so you always look where you walk
    if (fpOn && !uiOpen) { yaw -= s * dt * 2.4; s = 0; pl.face = yaw; }
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
    let mx = fx * f + rx * s, mz = fz * f + rz * s; const l = Math.hypot(mx, mz);
    const wl = waterAt(pl.x, pl.z);
    pl.swim = wl != null && groundAt(pl.x, pl.z, pl.y) < wl - 1.1 && pl.y < wl - .9;
    const sp = pl.swim ? { free: 3.6, fly: 3.4, back: 3.1, breast: 2.7 }[G.stroke] * (running ? 1.3 : 1) : running ? 8.5 : 4.6;
    if (l > .08 && busy) endBusy(false);
    if (l > .08) {
      mx /= Math.max(1, l); mz /= Math.max(1, l);
      const o = { x: pl.x + mx * sp * dt, z: pl.z + mz * sp * dt };
      hitWalls(o, RAD, pl.y, 1.75);
      for (const v of vehicles) { const dx = o.x - v.g.position.x, dz = o.z - v.g.position.z, d = Math.hypot(dx, dz), m = v.rad * .85 + RAD; if (d < m && d > .01 && pl.y < 1.4) { o.x = v.g.position.x + dx / d * m; o.z = v.g.position.z + dz / d * m; } }
      pl.x = Math.max(-158, Math.min(300, o.x)); pl.z = Math.max(-116, Math.min(116, o.z));
      const target = Math.atan2(mx, mz); const d = (target - pl.face + Math.PI * 3) % (Math.PI * 2) - Math.PI; pl.face += d * Math.min(1, dt * 14);
      animState = pl.swim ? 'swim:' + G.stroke : running ? 'run' : 'walk';
    } else if (pl.swim) animState = 'tread';
    const g = groundAt(pl.x, pl.z, pl.y);
    if (pl.swim) { pl.vy = 0; pl.y += ((wl - 1.25) - pl.y) * Math.min(1, dt * 5); pl.onGround = false; }
    else {
      pl.vy -= 22 * dt; pl.y += pl.vy * dt;
      const c = ceilingAt(pl.x, pl.z, pl.y, 1.75); if (pl.y > c && pl.vy > 0) { pl.y = c; pl.vy = 0; }
      if (pl.y <= g) { pl.y = pl.y < g - .01 && g - pl.y < STEP + .05 ? pl.y + Math.min(g - pl.y, dt * 9) : g; if (pl.y >= g - .01) { pl.y = g; pl.vy = 0; pl.onGround = true; } }
      else pl.onGround = pl.y - g < .05;
      if (!pl.onGround && pl.vy > 1) animState = 'jump';
    }
    me.g.position.set(pl.x, pl.y, pl.z); me.g.rotation.y = pl.face;
  }
  if (busy && !pl.ride) { if (performance.now() / 1000 > busy.until) endBusy(true); else animState = busy.state; }
  animate(me, animState, animState === 'dive' ? diveK : t);
  if (meBubble && t > meBubble.bubbleT) { me.g.remove(meBubble.bubble); meBubble.bubble = null; meBubble = null; }

  // world updates
  updateDoors(dt, [pl, ...[...remote.values()]]);
  const inside = houseView(allB, pl, cam.position, fpWant());
  updateCamera(dt, inside);
  G.hour = (G.hour + dt * (TIME_SPEEDS[G.timeSpeed] ?? TIME_SPEEDS.normal)) % 24;
  updateDayNight(G.hour, pl, inside, vehicles, pl.ride, cam);
  const ct = clockText(G.hour); if (ct !== lastClock) { lastClock = ct; $('#clock').textContent = ct; if (ct.endsWith('0')) save(); }
  world.sea.material.normalMap.offset.set(t * .01, t * .006);
  updateSplashes(dt);
  updateVoice(pl, remote); { const mb = $('#mic'); mb.classList.toggle('talk', voice.mic && voice.speaking.has(net.id)); }
  updateAnimals(dt);
  updateThings(dt, t);
  for (const v of vehicles) if (v.takenBy && t - v.takenT > .6) { v.takenBy = null; v.g.visible = true; }
  for (const v of vehicles) if (v.boat && v !== pl.ride) { v.g.position.y = (v.t.kind === 'boat' ? .5 : -.02) + Math.sin(t * 1.6 + v.g.position.z) * .06; v.g.rotation.z = Math.sin(t * 1.2 + v.g.position.z) * .02; }
  updateNPCs(dt, t, pl);

  // where am I?
  let wn = inside ? inside.name + (inside.name === houses[G.house]?.name ? ' (your house)' : '') : '';
  if (!wn) { const p = places.find(p => Math.hypot(p.door.x - pl.x, p.door.z - pl.z) < 12); wn = p ? p.n : ''; }
  if (wn !== whereName) { whereName = wn; showWhere(wn); }

  // prompt
  let msg = ''; const tk = nearTask(pl), hp = !tk && nearHelper(pl);
  if (tk) msg = coarse ? `Tap ${tk.btn}` : `E: ${tk.btn}`;
  else if (hp) msg = `${coarse ? 'Tap Help' : 'E'}: ${helperLabel(hp)}`;
  else if (nearBlock()) msg = `${coarse ? 'Tap Dive' : 'E'}: dive into the pool`;
  else if (pl.hitch) msg = coarse ? '' : `Riding with ${rideName(pl.hitch.id)} · E get out`;
  else if (nearRide()) msg = `${coarse ? 'Tap Hop in' : 'E'}: ride with ${rideName(nearRide().id)}`;
  else if (pl.ride) msg = coarse ? '' : `E get out · F horn${pl.ride.sirens.length ? ' / siren' : ''}`;
  else if (pl.swim) msg = `${STROKES[G.stroke]} · ${coarse ? 'tap Stroke' : 'E'} to change`; else { const v = nearVehicle(); if (v) msg = `${coarse ? 'Tap Get in' : 'E'}: drive the ${v.t.n}`; else if (nearLift()) msg = `${coarse ? 'Tap Lift' : 'E'}: take the lift`; else if (nearAnimal()) { const a = nearAnimal(); msg = `${coarse ? 'Tap Pet' : 'E'}: say hi to ${a.name}${a.mine ? ' (your ' + a.kind + ')' : ' the ' + a.kind}`; } else if (nearNPC(pl)) { const n = nearNPC(pl); msg = `${coarse ? 'Tap Talk' : 'E'}: talk to ${n.name} the ${n.R.title.toLowerCase()}`; } else if (nearThing(pl)) { const th = nearThing(pl); msg = `${coarse ? 'Tap Use' : 'E'}: ${LABEL[th.kind](th)}`; } else { const sh = nearShop(); if (sh) msg = `${coarse ? 'Tap Shop' : 'E'}: ${sh.shop === 'realestate' ? 'buy or sell houses' : sh.shop === 'hardware' ? 'buy furniture to build' : 'shop'} at ${sh.n}`; else if (nearAnimal(true)) msg = `${coarse ? 'Tap Pet' : 'E'}: play with ${nearAnimal(true).name}`; } }
  const pr = $('#prompt'); pr.style.display = msg ? 'block' : 'none'; if (pr.textContent !== msg) pr.textContent = msg;
  const act = dive ? 'Dive' : nearBlock() ? 'Dive' : pl.hitch ? 'Get out' : tk ? tk.btn : hp ? 'Help' : nearRide() ? 'Hop in' : pl.ride ? 'Get out' : pl.swim ? 'Stroke' : nearVehicle() ? 'Get in' : nearLift() ? 'Lift' : nearAnimal() ? 'Pet' : nearNPC(pl) ? 'Talk' : nearThing(pl) ? 'Use' : nearShop() ? 'Shop' : nearAnimal(true) ? 'Pet' : 'Use';
  if ($('#tAct').textContent !== act) $('#tAct').textContent = act;
  if ($('#tJump').textContent !== (pl.ride ? 'Horn' : 'Jump')) $('#tJump').textContent = pl.ride ? 'Horn' : 'Jump';

  updateTasks(dt, t, pl, cam);

  // multiplayer
  const v = pl.ride;
  sendState({ x: +pl.x.toFixed(2), y: +pl.y.toFixed(2), z: +pl.z.toFixed(2), f: +(v ? v.h : pl.face).toFixed(2), a: animState, ps: pl.hitch ? pl.hitch.id : 0, pi: pl.hitch ? pl.hitch.i : 0, v: v ? v.t.id : 0, vc: v ? v.color : 0, sp: v ? +v.spd.toFixed(1) : 0, st: v ? +v.steer.toFixed(2) : 0, sr: v && v.sirenOn ? 1 : 0 });

  R.render(S, cam);
}

// ---------- start ----------
async function start() {
  progress(.05, 'Painting textures…'); await nextFrame();
  makeTextures();
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .55;
  progress(.2, 'Building houses and roads…'); await nextFrame();
  world = buildWorld(S); allB = [...houses, ...buildings];
  initDayNight({ S, R, sun, hemi, sky: world.skyMesh, lampSpots }); dnReady = true;
  progress(.7, 'Parking the cars…'); await nextFrame();
  // parked vehicles around town
  const park = [['sports', '#ffd23f', 72, 14, 0], ['limo', '#2a2d33', 78, 14, 0], ['suv', '#c0c4ca', 95, 14, 0], ['pickup', '#38b6e8', 100, 14, 0], ['moto', '#e53950', 91, 15, 0],
    ['police', 0, -50, 15, Math.PI / 2], ['fire', 0, -9, 23.5, Math.PI], ['fire', 0, -16.5, 23.5, Math.PI], ['amb', 0, -28, -13, Math.PI / 2], ['bus', 0, 12, -13, Math.PI / 2],
    ['yacht', '#ffffff', SEA_X + 14, -6, 0], ['jetski', '#ff4f9a', SEA_X + 6, 10, Math.PI / 2], ['golf', '#ffffff', 90, -14, Math.PI / 2], ['icecream', 0, -70, 12, Math.PI / 2],
    ['hover', '#ff4f9a', 3, -10, 0], ['bike', '#1a9e4b', -64, -9, Math.PI / 2], ['scooter', '#7a4cff', 28, 13, 0], ['skate', '#ff7a3d', 30, 13, 0], ['taxi', 0, 60, -9, Math.PI / 2]];
  for (const [id, c, x, z, h] of park) spawnVehicle(typeById(id), c || '#ffffff', x, z, h);
  showroom.forEach((p, i) => spawnVehicle(typeById(['sports', 'limo', 'suv'][i]), ['#ff4f9a', '#ffffff', '#7a4cff'][i], p.x, p.z, Math.PI + .5 - i * .5).g.position.y = .18);
  houses.forEach((hs, i) => { if (i % 3 === 0 && Math.abs(hs.rot) !== Math.PI / 2) { const a = hs.rot, dx = 8.4, dz = 1.5; spawnVehicle(TYPES[[0, 3, 11, 5][i % 4]], COLORS[(i * 5) % COLORS.length], hs.x + dx * Math.cos(a) + dz * Math.sin(a), hs.z - dx * Math.sin(a) + dz * Math.cos(a), a + Math.PI); } });

  me = makeChar(myLook()); S.add(me.g);
  const startAt = G.house != null && houses[G.house] ? houses[G.house].spawn : { x: 0, z: 12 };
  pl = { x: startAt.x, z: startAt.z, y: 0, vy: 0, face: Math.PI, onGround: true, swim: false, ride: null };
  yaw = 0;
  spawnAnimals();
  spawnNPCs(S, [...staffSpots, { role: 'lifeguard', x: -66.4, y: .1, z: -22, face: -Math.PI / 2 }]);
  G.placed.forEach(buildPlaced);
  initTasks({ S, G, toast, beep, refreshHUD, save, doBusy, busyState: () => busy && busy.state, pl: () => pl, fx: p => heartList.push(...hearts(S, p)), staffSpots, animalAreas, houses, places, SEA_X, POOL, blocked: (x, z) => hitWalls({ x, z }, .6, 0, 1.7) });
  applyQuality();
  setupInput();
  initUI({ fact, setAnimalHandler, petAPI, setNPCHandler, placeItem, placedNear, pickUp, ownHouseAt: () => ownHouseAt(pl), buyHouse, sellHouse, doWave: () => doBusy('wave', 1.6), fx: (p) => heartList.push(...hearts(S, p)), beep, setLiftHandler, avatarCam, G, save, restyle, teleport, spawnForMe, setUIOpen, setShopHandler, net, sendChat: text => { const m = sendChat(G.chars[G.ci].name, text); addChatLine(m); chatBubble(net.id, m.text); }, applyQuality, houses, places, myName: () => G.chars[G.ci].name });
  net.onChat = m => { addChatLine(m); chatBubble(m.id, m.text); beep(660, .06, 'sine', .03); };
  net.onPeers = syncPeers;
  net.onStatus = ok => { refreshHUD(); $('#mic').hidden = !ok; };
  // voice chat: first tap joins and turns the mic on; then taps mute and unmute
  $('#mic').onclick = async () => {
    const mb = $('#mic'), lbl = mb.querySelector('span');
    if (voice.busy) return;
    if (!voice.on) {
      lbl.textContent = '…';
      if (!await joinVoice(net.room, net.id, G.chars[G.ci].name)) { lbl.textContent = 'Voice'; return toast(voice.error === 'Voice is not set up yet' ? 'Voice chat is not set up yet' : 'Could not start voice chat'); }
      await setMic(true);
      toast(voice.mic ? 'Voice on! Everyone in your town can hear you.' : 'Voice on, but the microphone is blocked. You can still listen.');
    } else { await setMic(!voice.mic); toast(voice.mic ? 'Microphone on' : 'Microphone muted. You can still hear others.'); }
    mb.classList.toggle('on', voice.mic); mb.classList.toggle('muted', voice.on && !voice.mic); lbl.textContent = voice.mic ? 'Talking' : voice.on ? 'Muted' : 'Voice';
  };
  progress(1, 'Ready!');
  R.compile(S, cam);
  $('#play').disabled = false;
  const roomIn = $('#room'); roomIn.value = (location.hash.replace(/^#/, '') || '').replace(/[^a-z0-9-]/gi, '').slice(0, 20);
  $('#play').onclick = () => {
    const room = (roomIn.value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '') || 'main');
    $('#start').remove(); $('#hud').hidden = false; refreshHUD();
    try { AC = new AudioContext(); } catch (e) { }
    connect(room, info).then(ok => { refreshHUD(); $('#mic').hidden = !ok; toast(ok ? 'Online! Friends with town code "' + room + '" can join you' : 'Playing offline'); });
    last = performance.now(); requestAnimationFrame(loop);
  };
}
window.LT = { get dive() { return dive; }, things, npcs, useThing, G, animals, petAPI, colliders, get pl() { return pl; }, teleport, houses, places, vehicles, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, set pitch(v) { pitch = v; }, set dist(v) { dist = v; } };
start().catch(e => { console.error(e); $('#loadtxt').textContent = 'Something went wrong: ' + e.message; });
export { me, pl, vehicles, remote };
