// Houses you can walk into: rooms, furniture, stairs, opening front door.
import { reg } from './interact.js';
import * as THREE from 'three';
import { Builder, wall, addCollider, mat } from './build.js';

// Moves/rotates (quarter turns) everything a builder receives.
export class X {
  constructor(parent, ox = 0, oz = 0, rot = 0, oy = 0) { this.p = parent; this.ox = ox; this.oz = oz; this.oy = oy; this.r = rot; this.c = Math.cos(rot); this.s = Math.sin(rot); }
  pt(x, z) { return [this.ox + x * this.c + z * this.s, this.oz - x * this.s + z * this.c]; }
  box(w, h, d, key, x, y, z, o = {}) { const [a, b] = this.pt(x, z); return this.p.box(w, h, d, key, a, y + this.oy, b, { ...o, ry: (o.ry || 0) + this.r }); }
  cyl(rt, rb, h, key, x, y, z, o = {}) { const [a, b] = this.pt(x, z); return this.p.cyl(rt, rb, h, key, a, y + this.oy, b, o); }
  sphere(r, key, x, y, z, o = {}) { const [a, b] = this.pt(x, z); return this.p.sphere(r, key, a, y + this.oy, b, o); }
  at(x, z, r = 0) { return new X(this, x, z, r); }
}

const NC = { col: false };
// ---------- furniture (each faces local +z) ----------
export const F = {
  sofa(B, c) { B.box(2.2, .42, .9, 'fabric|' + c, 0, 0, 0); B.box(2.2, .5, .22, 'fabric|' + c, 0, .42, -.34, NC); B.box(.2, .25, .9, 'fabric|' + c, -1.0, .42, 0, NC); B.box(.2, .25, .9, 'fabric|' + c, 1.0, .42, 0, NC); B.box(.55, .3, .12, 'fabric|#fff4d6', -.5, .45, -.2, NC); },
  armchair(B, c) { B.box(1, .42, .9, 'fabric|' + c, 0, 0, 0); B.box(1, .5, .22, 'fabric|' + c, 0, .42, -.34, NC); },
  coffee(B) { B.box(1.1, .08, .6, 'wood|#8a5a35', 0, .36, 0); B.box(1, .36, .5, 'wood|#6b4226', 0, 0, 0, NC); B.box(.25, .1, .2, 'plastic|#ff4f9a', .2, .44, 0, NC); },
  tv(B) { reg(B, 'tv', 0, 1.1); B.box(1.8, .5, .45, 'wood|#3b2a20', 0, 0, 0); B.box(1.6, .9, .06, 'plastic|#111111', 0, .7, 0, NC); B.box(1.5, .8, .02, 'glow|#1d2a4a', 0, .75, .04, NC); B.box(.3, .2, .2, 'plastic|#222', 0, .5, 0, NC); },
  rug(B, w, d, c) { B.box(w, .02, d, 'carpet|' + c, 0, 0, 0, NC); },
  lamp(B) { B.cyl(.18, .22, .05, 'metal|#333', 0, 0, 0, { col: true }); B.cyl(.03, .03, 1.4, 'metal|#333', 0, .05, 0); B.cyl(.15, .25, .3, 'glow|#fff1c4', 0, 1.4, 0); },
  plant(B) { B.cyl(.22, .17, .45, 'plastic|#c0623b', 0, 0, 0, { col: true }); B.sphere(.38, 'paint|#3f8f3a', 0, .8, 0, { sy: 1.2 }); B.sphere(.25, 'paint|#4fa847', .15, 1.15, .05); },
  shelf(B) { reg(B, 'books', 0, .75); B.box(1.6, 1.9, .4, 'wood|#8a5a35', 0, 0, 0); const cols = ['#e53950', '#38b6e8', '#ffd23f', '#1a9e4b', '#7a4cff', '#ff7a3d']; for (let r = 0; r < 4; r++) { B.box(1.5, .03, .02, 'wood|#5b3a29', 0, .1 + r * .45, .21, NC); for (let i = 0; i < 7; i++) if ((i + r) % 3) B.box(.12, .32, .26, 'paint|' + cols[(i * 3 + r) % 6], -.6 + i * .2, .13 + r * .45, .1, NC); } },
  dining(B) { B.box(1.6, .06, .9, 'wood|#a0703f', 0, .72, 0); [[-.7, -.35], [.7, -.35], [-.7, .35], [.7, .35]].forEach(([x, z]) => B.box(.07, .72, .07, 'wood|#6b4226', x, 0, z, NC)); addColl(B, 1.6, .78, .9); [[-.4, -.75, 0], [.4, -.75, 0], [-.4, .75, Math.PI], [.4, .75, Math.PI]].forEach(([x, z, r]) => F.chair(B.at(x, z, r))); B.box(.3, .08, .3, 'plastic|#ffffff', 0, .78, 0, NC); B.sphere(.08, 'paint|#e53950', -.05, .9, 0); B.sphere(.08, 'paint|#ffd23f', .08, .9, .05); },
  chair(B) { B.box(.45, .05, .45, 'wood|#8a5a35', 0, .45, 0, NC); B.box(.45, .5, .05, 'wood|#8a5a35', 0, .5, -.2, NC); [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].forEach(([x, z]) => B.box(.05, .45, .05, 'wood|#6b4226', x, 0, z, NC)); },
  counter(B, len) {
    reg(B, 'cook', len / 4, .75); reg(B, 'dishes', -len / 4, .75);
    B.box(len, .88, .62, 'paint|#ffffff', 0, 0, 0); B.box(len + .02, .05, .66, 'metal|#2b2b2f', 0, .88, .02, NC);
    for (let i = 0; i < Math.floor(len / .6); i++) B.box(.56, .7, .02, 'paint|#f1ece4', -len / 2 + .3 + i * .6, .1, .32, NC);
    B.box(.6, .02, .4, 'chrome|#d8d8d8', -len / 4, .91, 0, NC); B.cyl(.02, .02, .3, 'chrome|#ccc', -len / 4, .93, -.2);
    B.box(.6, .02, .5, 'plastic|#111111', len / 4, .91, 0, NC); [[-.15, -.12], [.15, -.12], [-.15, .12], [.15, .12]].forEach(([x, z]) => B.cyl(.08, .08, .01, 'glow|#552222', len / 4 + x, .93, z));
    B.box(len, .7, .35, 'paint|#ffffff', 0, 1.5, -.13, NC);
  },
  fridge(B) { reg(B, 'fridge', 0, .95); B.box(.8, 1.9, .7, 'metal|#d9dde2', 0, 0, 0); B.box(.04, .6, .04, 'chrome|#aaa', -.3, 1.1, .36, NC); B.box(.04, .4, .04, 'chrome|#aaa', -.3, .5, .36, NC); B.box(.78, .02, .02, 'metal|#999', 0, 1.0, .36, NC); },
  bed(B, c, w = 1.6) { reg(B, 'bed', w / 2 + .45, .3); B.box(w + .1, .3, 2.15, 'wood|#8a5a35', 0, 0, 0); B.box(w, .22, 2, 'fabric|#ffffff', 0, .3, .03, NC); B.box(w + .02, .1, 1.4, 'fabric|' + c, 0, .48, .33, NC); B.box(w + .1, .9, .1, 'wood|#6b4226', 0, 0, -1.07, NC); for (let i = 0; i < (w > 1.2 ? 2 : 1); i++) B.box(.6, .15, .4, 'fabric|#fff8ee', w > 1.2 ? (i ? .4 : -.4) : 0, .52, -.75, NC); },
  night(B) { B.box(.5, .55, .45, 'wood|#a0703f', 0, 0, 0); B.cyl(.06, .06, .25, 'metal|#333', 0, .55, 0); B.cyl(.1, .15, .18, 'glow|#fff1c4', 0, .8, 0); },
  wardrobe(B, c = '#f1ece4') { reg(B, 'wardrobe', 0, .95, { color: c }); B.box(1.6, 2.1, .6, 'wood|' + c, 0, 0, 0); B.box(.02, 2, .02, 'wood|#8a7a6a', 0, .05, .31, NC); B.box(.04, .3, .04, 'chrome|#aaa', -.1, 1, .32, NC); B.box(.04, .3, .04, 'chrome|#aaa', .1, 1, .32, NC); },
  desk(B) { B.box(1.3, .05, .6, 'wood|#f1ece4', 0, .74, 0); B.box(.05, .74, .58, 'wood|#f1ece4', -.6, 0, 0, NC); B.box(.05, .74, .58, 'wood|#f1ece4', .6, 0, 0, NC); addColl(B, 1.3, .79, .6); B.box(.4, .02, .28, 'metal|#bbbbbb', 0, .79, .05, NC); B.box(.4, .26, .02, 'glow|#a9d4ff', 0, .8, -.09, NC); F.chair(B.at(0, .65, Math.PI)); },
  tub(B) { reg(B, 'bath', 0, .8); B.box(1.7, .55, .08, 'plastic|#ffffff', 0, 0, -.36); B.box(1.7, .55, .08, 'plastic|#ffffff', 0, 0, .36); B.box(.08, .55, .8, 'plastic|#ffffff', -.81, 0, 0); B.box(.08, .55, .8, 'plastic|#ffffff', .81, 0, 0); B.box(1.6, .3, .66, 'water|#7fd3ff', 0, .1, 0, NC); B.cyl(.02, .02, .3, 'chrome|#ccc', .75, .55, 0); },
  toilet(B) { B.box(.4, .4, .55, 'plastic|#ffffff', 0, 0, .05); B.box(.42, .45, .2, 'plastic|#ffffff', 0, .4, -.2, NC); B.box(.4, .03, .5, 'plastic|#f0f0f0', 0, .41, .07, NC); },
  sink(B) { reg(B, 'wash', 0, .65); B.box(.8, .8, .5, 'wood|#ffffff', 0, 0, 0); B.box(.5, .04, .35, 'plastic|#f6f6f6', 0, .8, 0, NC); B.cyl(.02, .02, .2, 'chrome|#ccc', 0, .82, -.18); B.box(.7, .9, .03, 'chrome|#cfe8ff', 0, 1.2, -.23, NC); },
  washer(B) { reg(B, 'laundry', 0, .75); B.box(.6, .85, .6, 'plastic|#f4f4f4', 0, 0, 0); B.cyl(.2, .2, .02, 'glass|#9fc7e8', 0, .4, .3, { rx: Math.PI / 2 }); },
  light(B, y) { B.cyl(.25, .25, .05, 'glow|#fff8e0', 0, y - .06, 0); },
  bunk(B, c) { F.bed(B, c, 1); B.box(1.1, .3, 2.15, 'wood|#8a5a35', 0, 1.3, 0, NC); B.box(1, .2, 2, 'fabric|#ffffff', 0, 1.6, .03, NC); B.box(1.02, .1, 1.4, 'fabric|#38b6e8', 0, 1.78, .33, NC); [[-.55, -1.05], [.55, -1.05], [-.55, 1.05], [.55, 1.05]].forEach(([x, z]) => B.box(.08, 1.9, .08, 'wood|#6b4226', x, 0, z, NC)); },
  broom(B) { reg(B, 'broom', 0, .5); },
  toys(B) { B.box(.5, .4, .35, 'plastic|#ffd23f', 0, 0, 0); B.sphere(.15, 'plastic|#e53950', .45, .15, .2); B.box(.25, .25, .25, 'plastic|#38b6e8', -.4, 0, .3); },
};
function addColl(B, w, h, d) { B.box(w, h, d, 'paint|#000', 0, 0, 0, { invisible: true }); }

// invisible collider: intercept in Builder via a wrapper
const origBox = Builder.prototype.box;
Builder.prototype.box = function (w, h, d, key, x, y, z, o = {}) {
  if (o.invisible) {
    const swap = o.ry && Math.abs(Math.sin(o.ry)) > .7, hw = (swap ? d : w) / 2, hd = (swap ? w : d) / 2;
    addCollider({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, y0: y, y1: y + h });
    return null;
  }
  return origBox.call(this, w, h, d, key, x, y, z, o);
};

export const doors = [];
// A front door that swings open when someone walks up to it.
function makeDoor(scene, wx, wz, rot, color, y = 0) {
  const pivot = new THREE.Group();
  const w = 1.05, h = 2.2;
  const c = Math.cos(rot), s = Math.sin(rot);
  // hinge at the door's local left edge (x=-w/2)
  pivot.position.set(wx + (-w / 2) * c, y, wz - (-w / 2) * s);
  pivot.rotation.y = rot;
  const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h, .07), mat('paint|' + color));
  panel.position.set(w / 2, h / 2, 0); panel.castShadow = true;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), mat('chrome|#d4af37'));
  knob.position.set(w - .12, 1.05, .07);
  pivot.add(panel, knob);
  for (let i = 0; i < 2; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.7, .7, .02), mat('plastic|' + color)); p.position.set(w / 2, .5 + i * .95, .045); pivot.add(p); }
  scene.add(pivot);
  const swap = Math.abs(s) > .7;
  const col = addCollider({ x0: wx - (swap ? .1 : w / 2), x1: wx + (swap ? .1 : w / 2), z0: wz - (swap ? w / 2 : .1), z1: wz + (swap ? w / 2 : .1), y0: y, y1: y + h });
  const d = { pivot, col, x: wx, z: wz, open: 0, target: 0, base: rot };
  doors.push(d);
  return d;
}
export function updateDoors(dt, people) {
  for (const d of doors) {
    let near = false;
    for (const p of people) if (Math.abs(p.x - d.x) < 2.2 && Math.abs(p.z - d.z) < 2.2 && Math.abs(p.y - d.pivot.position.y) < 2) { near = true; break; }
    d.target = near ? 1 : 0;
    d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * 3);
    d.pivot.rotation.y = d.base + d.open * 1.6;
    d.col.off = d.open > .5;
  }
}

const WALLC = ['#fbf6ee', '#f3e9dc', '#eaf4f4', '#fdf0f5', '#f0f4e8'];
// ---------- the house ----------
// spec: {name,x,z,rot,W,D,floors,ext:'siding|#hex', roof:'#hex', door:'#hex', trim}
export function buildHouse(scene, spec) {
  const { x, z, rot = 0, W = 12, D = 10, floors = 1 } = spec;
  const H = 3.2, t = .2, hw = W / 2, hd = D / 2;
  const levels = [], roofB = new Builder();
  const mk = () => new Builder();
  const ext = spec.ext || 'siding|#ffffff', inside = 'plaster|' + (spec.wall || WALLC[(Math.abs(x * 7 + z * 3) | 0) % WALLC.length]);
  const sx = hw - 2; // stairwell x start (local), stairs use x sx..hw, z .6..4.2
  const SZ0 = .6, SZ1 = Math.min(4.2, hd - .7);

  for (let k = 0; k < floors; k++) {
    const B = mk(), L = new X(B, x, z, rot), y = k * H;
    // floor
    const fy = k === 0 ? 0 : y - .2, ft = k === 0 ? .15 : .2;
    const holeX0 = k === 0 ? 0 : (k % 2 ? sx : sx + 1), holeX1 = holeX0 + 1;
    const floorRect = (x0, x1, z0, z1, key) => {
      // floor tile minus stair hole
      const parts = k === 0 ? [[x0, x1, z0, z1]] : cutHole([x0, x1, z0, z1], [holeX0, holeX1, SZ0, SZ1]);
      for (const [a, b, c, d] of parts) if (b - a > .01 && d - c > .01) {
        L.box(b - a, ft, d - c, key, (a + b) / 2, fy, (c + d) / 2, { kind: 'floor' });
        if (k > 0) L.box(b - a, .02, d - c, 'plaster|#ffffff', (a + b) / 2, fy - .02, (c + d) / 2, NC);
      }
    };
    const upper = k > 0;
    floorRect(-hw + t, 0, -hd + t, hd - t, upper ? 'carpet|' + ['#c9b8e8', '#a8d8ea', '#f6c6d0'][k % 3] : 'wood|#c79a6a');
    floorRect(0, hw - t, -hd + t, 0, upper ? 'tile|#d8eef7' : 'tile|#f2efe9');
    floorRect(0, hw - t, 0, hd - t, upper ? 'wood|#d8b48a' : 'wood|#c79a6a');
    if (k === 0) L.box(W + .4, .13, D + .4, 'brick|#b7aa98', 0, 0, 0, NC); // foundation strip

    const top = (k === 0 ? .15 : y);
    const wh = H - (top - y);
    // exterior walls with windows; the front (+z) has the door on the ground floor
    const winY0 = .9, winY1 = 2.3;
    const front = [{ at: -hw / 2, w: 2, y0: winY0, y1: winY1, glass: 1 }];
    if (k === 0) front.push({ at: hw / 2 - 1, w: 1.1, y0: 0, y1: 2.25 });
    else front.push({ at: hw / 2 - .5, w: 1.6, y0: winY0, y1: winY1, glass: 1 });
    if (k === 0 && W > 13) front.push({ at: hw - 1.2, w: 1.2, y0: winY0, y1: winY1, glass: 1 });
    wall(L, 'x', -hw, hw, hd - t / 2, top, wh, t, ext, front, inside, 1);
    wall(L, 'x', -hw, hw, -hd + t / 2, top, wh, t, ext, [{ at: -hw / 2, w: 2, y0: winY0, y1: winY1, glass: 1 }, { at: hw / 2 - .5, w: 1.4, y0: 1.3, y1: 2.2, glass: 1 }], inside, -1);
    wall(L, 'z', -hd + t, hd - t, -hw + t / 2, top, wh, t, ext, [{ at: hd / 2, w: 1.6, y0: winY0, y1: winY1, glass: 1 }, ...(k ? [{ at: -hd / 2, w: 1.6, y0: winY0, y1: winY1, glass: 1 }] : [])], inside, -1);
    wall(L, 'z', -hd + t, hd - t, hw - t / 2, top, wh, t, ext, [{ at: -hd / 2, w: 1.6, y0: winY0, y1: winY1, glass: 1 }], inside, 1);
    // interior walls with doorways
    wall(L, 'z', -hd + t, hd - t, 0, top, wh, .12, 'plaster|#f6f1ea', [{ at: 1.5, w: 1.3, y0: 0, y1: 2.2 }]);
    wall(L, 'x', .06, k === 0 ? sx - .05 : hw - t, 0, top, wh, .12, 'plaster|#f6f1ea', [{ at: 1.3, w: 1.2, y0: 0, y1: 2.2 }]);
    // ceiling lights
    for (const [lx, lz] of [[-hw / 2, -hd / 2 + 1], [hw / 2, -hd / 2], [hw / 2 - 1, hd / 2]]) F.light(L.at(lx, lz), y + H);

    // stairs going up from this floor
    if (k < floors - 1) {
      const laneX = (k % 2 ? sx + 1 : sx) + .5, up = k % 2 === 0; // even floors climb toward -z
      const n = 12, rise = (y + H - top) / n, run = (SZ1 - SZ0) / n;
      for (let i = 0; i < n; i++) {
        const zz = up ? SZ1 - (i + .5) * run : SZ0 + (i + .5) * run;
        L.box(.95, rise, run + .01, 'wood|#a8774a', laneX, top + i * rise, zz, { kind: 'stair' });
        L.box(.95, top + i * rise - fy, run, 'plaster|#efe8dc', laneX, fy, zz, { col: false });
      }
      L.box(.05, 1, SZ1 - SZ0, 'wood|#6b4226', laneX - .5, top + 0, (SZ0 + SZ1) / 2, { col: false });
    }
    // railing around the hole you arrive through
    if (k > 0) {
      const rx = (holeX0 + holeX1) / 2, cameFromEnd = (k - 1) % 2 === 0 ? SZ0 : SZ1; // open end
      const closedEnd = cameFromEnd === SZ0 ? SZ1 : SZ0;
      L.box(1, 1, .05, 'wood|#6b4226', rx, top, closedEnd, {});
      const side = holeX0 === sx ? holeX1 : holeX0; // side facing the other lane
      L.box(.05, 1, SZ1 - SZ0, 'wood|#6b4226', side, top, (SZ0 + SZ1) / 2, {});
    }

    // ---------- furniture (FL puts things on this floor) ----------
    { const L = new X(B, x, z, rot, top);
    if (k === 0) {
      F.rug(L.at(-hw / 2, -1.5), 3.2, 2.4, '#e8d5b7');
      F.sofa(L.at(-hw + .7, -1.5, Math.PI / 2), spec.sofa || '#6c8fbf');
      F.coffee(L.at(-hw / 2 - .2, -1.5, Math.PI / 2));
      F.tv(L.at(-.5, -1.5, -Math.PI / 2));
      F.armchair(L.at(-hw / 2, -hd + .9, 0), '#d9a066');
      F.lamp(L.at(-hw + .5, -hd + .5));
      F.shelf(L.at(-.5 - .9, hd - .45, Math.PI));
      F.plant(L.at(-hw + .55, hd - .55));
      F.dining(L.at(-hw / 2 - .6, hd / 2 - .2));
      F.counter(L.at((.3 + hw - t - .95) / 2, -hd + t + .32), hw - t - 1.25);
      F.fridge(L.at(hw - t - .45, -hd + t + .4, -Math.PI / 2));
      F.broom(L.at(hw - t - .12, -hd + t + 1.15, -Math.PI / 2));
      F.plant(L.at(.45, -.5));
      F.chair(L.at(hw / 2 - .4, -1.4, Math.PI)); F.chair(L.at(hw / 2 + .5, -1.4, Math.PI));
      L.box(1.6, .06, .8, 'wood|#ffffff', hw / 2, .75, -2.1); L.box(1.4, .75, .6, 'paint|#ffffff', hw / 2, 0, -2.1, NC); addColl(L.at(hw / 2, -2.1), 1.6, .8, .8);
    } else {
      const kid = k % 2 === 0;
      F.rug(L.at(-hw / 2, -.5), 2.6, 2.2, kid ? '#ffd6a5' : '#ffffff');
      if (kid) { F.bunk(L.at(-hw + .65, -hd + 1.3, 0), '#ff9ec9'); F.toys(L.at(-hw / 2, 1)); }
      else { F.bed(L.at(-hw + 1.2, -1.0, Math.PI / 2), spec.bed || '#ff9ec9'); F.night(L.at(-hw + .45, -2.4)); F.night(L.at(-hw + .45, .4)); }
      F.wardrobe(L.at(-hw / 2 - .3, -hd + t + .35, 0), kid ? '#ffe7f1' : '#f1ece4');
      F.desk(L.at(-hw / 2, hd - t - .35, Math.PI));
      F.plant(L.at(-.5, hd - .55));
      // bathroom
      F.tub(L.at(hw - t - .9, -hd + t + .45));
      F.toilet(L.at(.55, -hd + t + .35));
      F.sink(L.at(1.5, -hd + t + .3));
      F.washer(L.at(hw - t - .35, -1, -Math.PI / 2));
    }
    decorate(L, k, { hw, hd, t, W, D, H, sx, floors, spec, kid: k % 2 === 0 });
    }
    levels.push(B);
  }

  // ---------- roof ----------
  const RL = new X(roofB, x, z, rot), top = floors * H, rh = Math.min(3.2, D * .3), ov = .5;
  const ang = Math.atan2(rh, hd), sl = (hd + ov) / Math.cos(ang) + .1;
  for (const sgn of [1, -1]) {
    const g = new THREE.BoxGeometry(W + .9, .16, sl);
    g.translate(0, .08, 0);
    g.rotateX(sgn * ang);
    g.translate(0, top + rh - Math.tan(ang) * (hd + ov) / 2, sgn * (hd + ov) / 2);
    const m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z);
    roofB.geo(g, 'roof|' + (spec.roof || '#a33a32'), m);
  }
  for (const sgn of [1, -1]) {
    const sh = new THREE.Shape([new THREE.Vector2(-hd, 0), new THREE.Vector2(hd, 0), new THREE.Vector2(0, rh)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(sgn * (hw - t / 2) - t / 2, top, 0);
    const m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z);
    roofB.geo(g, ext, m);
  }
  RL.box(W, .1, D, 'plaster|#ffffff', 0, top - .05, 0, NC);
  RL.box(.7, 2.2, .7, 'brick|#9b5a4a', -hw / 2, top + rh * .4, -hd / 3, NC); // chimney

  // ---------- outside: porch, path, garden, fence, mailbox ----------
  const O = mk(), OL = new X(O, x, z, rot), dx = hw / 2 - 1;
  OL.box(2.6, .15, 1.8, 'wood|#b08060', dx, 0, hd + .9, { kind: 'floor' });
  OL.box(3, .12, 2, 'paint|#ffffff', dx, 2.75, hd + .9, NC);
  OL.box(.12, 2.75, .12, 'paint|#ffffff', dx - 1.3, 0, hd + 1.75); OL.box(.12, 2.75, .12, 'paint|#ffffff', dx + 1.3, 0, hd + 1.75);
  const yard = spec.yard ?? 8.6;
  OL.box(1.4, .03, yard - 1.6, 'sidewalk|#d9d5cc', dx, 0, hd + 1.8 + (yard - 1.6) / 2, NC);
  OL.box(3.2, .03, yard + 3, 'sidewalk|#cfcac0', hw + 2.4, 0, hd + yard / 2 - 1.5, NC); // driveway
  for (let j = 0; j < 3; j++) OL.sphere(.6, 'paint|#3f8f3a', -hw + .8 + j * 1.6, .45, hd + .7, { sy: .8 });
  for (let j = 0; j < 2; j++) OL.sphere(.25, 'paint|' + ['#ff7eb6', '#ffd23f'][j], -hw + 1.6 + j * 1.6, .7, hd + .9);
  // fence along the front of the lot with a gap for the path and the driveway
  const fz = hd + yard;
  for (let fx = -hw - 2; fx < hw + 4; fx += .5) {
    if (Math.abs(fx - dx) < 1 || (fx > hw + .6 && fx < hw + 4.2)) continue;
    OL.box(.08, .9, .08, 'paint|#ffffff', fx, 0, fz, { col: false });
  }
  OL.box(dx + hw + 1, .08, .05, 'paint|#ffffff', (-hw - 2 + dx - 1) / 2, .7, fz, {}); OL.box(hw + .6 - dx - 1, .08, .05, 'paint|#ffffff', (dx + 1 + hw + .6) / 2, .7, fz, {});
  OL.box(dx + hw + 1, .08, .05, 'paint|#ffffff', (-hw - 2 + dx - 1) / 2, .35, fz, { col: false }); OL.box(hw + .6 - dx - 1, .08, .05, 'paint|#ffffff', (dx + 1 + hw + .6) / 2, .35, fz, { col: false });
garden(OL, hw, hd, Math.abs(Math.round(x * 3 + z)) % 7);
  OL.box(.1, 1.1, .1, 'wood|#6b4226', dx + 1.3, 0, fz + .3, {}); OL.box(.35, .3, .5, 'metal|' + (spec.door || '#1d3e8a'), dx + 1.3, 1.1, fz + .3, { col: false });

  const root = new THREE.Group(); scene.add(root);
  const detail = new THREE.Group(); root.add(detail);
  const lv = levels.map(b => b.build(detail));
  const roof = roofB.build(detail); O.build(root);
  // cheap stand-in used when the house is far away
  const PB = new Builder(), PL = new X(PB, x, z, rot);
  PL.box(W, top, D, ext, 0, 0, 0, NC);
  for (const sgn of [1, -1]) {
    const g = new THREE.BoxGeometry(W + .9, .16, sl); g.translate(0, .08, 0); g.rotateX(sgn * ang);
    g.translate(0, top + rh - Math.tan(ang) * (hd + ov) / 2, sgn * (hd + ov) / 2);
    PB.geo(g, 'roof|' + (spec.roof || '#a33a32'), new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z));
  }
  { const sh = new THREE.Shape([new THREE.Vector2(-hd, 0), new THREE.Vector2(hd, 0), new THREE.Vector2(0, rh)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-hw, top, 0);
    PB.geo(g, ext, new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z)); }
  const proxy = PB.build(root); proxy.visible = false;
  // door
  const [dwx, dwz] = new X(null, x, z, rot).pt(dx, hd - t / 2);
  const door = makeDoor(scene, dwx, dwz, rot, spec.door || '#1d3e8a', .15);
  const [ox, oz] = new X(null, x, z, rot).pt(dx, hd + 3);
  const [lx0, lz0] = new X(null, x, z, rot).pt(-hw, -hd), [lx1, lz1] = new X(null, x, z, rot).pt(hw, hd);
  return {
    ...spec, H, levels: lv, roof, door, detail, proxy, spawn: { x: ox, z: oz },
    box: { x0: Math.min(lx0, lx1), x1: Math.max(lx0, lx1), z0: Math.min(lz0, lz1), z1: Math.max(lz0, lz1) },
  };
}
export function cutHole([x0, x1, z0, z1], [hx0, hx1, hz0, hz1]) {
  if (hx1 <= x0 || hx0 >= x1 || hz1 <= z0 || hz0 >= z1) return [[x0, x1, z0, z1]];
  const a = Math.max(z0, hz0), b = Math.min(z1, hz1);
  return [[x0, x1, z0, a], [x0, x1, b, z1], [x0, Math.max(x0, hx0), a, b], [Math.min(x1, hx1), x1, a, b]]
    .filter(([p, q, r, t]) => q - p > .01 && t - r > .01);
}

// Hide the roof and the floors above you while you're inside (doll-house view).
export function houseView(houses, p, cam, fp = false) {
  let inside = null;
  for (const h of houses) {
    const far = Math.hypot((h.box.x0 + h.box.x1) / 2 - cam.x, (h.box.z0 + h.box.z1) / 2 - cam.z) > 70;
    h.detail.visible = !far; h.proxy.visible = far;
    const b = h.box, isIn = p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && p.y < h.floors * h.H;
    const lvl = isIn ? Math.floor((p.y + .5) / h.H) : 99;
    if (isIn) inside = h;
    h.roof.visible = !isIn || fp;
    h.levels.forEach((g, i) => g.visible = fp || i <= lvl);
  }
  return inside;
}

// ---------- decorations: the little things that make a house feel lived in ----------
const ART = [['#ffd23f', '#ff4f9a', '#38b6e8'], ['#1a9e4b', '#b5ead7', '#ffffff'], ['#ff7a3d', '#ffd6a5', '#7a4cff'], ['#38b6e8', '#ffffff', '#1d3e8a'], ['#ff9ec9', '#ffffff', '#e53950']];
export const D = {
  // picture on a wall; local +z is the room side
  painting(B, w = 1.2, h = .8, n = 0, y = 1.5) {
    const a = ART[n % ART.length];
    B.box(w + .1, h + .1, .04, 'wood|#5b3a29', 0, y - .05, 0, NC);
    B.box(w, h, .02, 'paint|' + a[2], 0, y, .025, NC);
    B.box(w * .4, h * .5, .01, 'paint|' + a[0], -w * .18, y + h * .3, .04, NC);
    B.box(w * .35, h * .35, .01, 'paint|' + a[1], w * .2, y + h * .1, .04, NC);
    B.box(w * .8, .04, .01, 'paint|#2a1b3d', 0, y + h * .15, .045, NC);
  },
  photo(B, c = '#ff9ec9') { B.box(.22, .28, .03, 'wood|#8a5a35', 0, 0, 0, NC); B.box(.18, .22, .01, 'paint|' + c, 0, .03, .02, NC); B.sphere(.04, 'paint|#f2c39b', 0, .16, .03); },
  curtains(B, w, c) { for (const s of [-1, 1]) B.box(.35, 1.9, .05, 'fabric|' + c, s * (w / 2 + .12), .6, 0, NC); B.box(w + .9, .04, .04, 'wood|#6b4226', 0, 2.55, 0, NC); },
  clock(B, y = 2.1) { B.cyl(.18, .18, .04, 'plastic|#ffffff', 0, y, 0, { rx: Math.PI / 2 }); B.box(.02, .12, .01, 'paint|#222', 0, y + .05, .03, NC); B.box(.09, .02, .01, 'paint|#222', .04, y, .03, NC); },
  microwave(B) { B.box(.5, .3, .35, 'metal|#e0e3e8', 0, 0, 0, NC); B.box(.32, .22, .01, 'glass|#2a3442', -.05, .04, .18, NC); },
  kettle(B) { B.cyl(.08, .1, .2, 'chrome|#ddd', 0, 0, 0); B.box(.03, .12, .1, 'plastic|#222', .1, .05, 0, NC); },
  toaster(B) { B.box(.28, .18, .16, 'metal|#ff7a3d', 0, 0, 0, NC); },
  bowl(B) { B.cyl(.18, .1, .08, 'plastic|#ffffff', 0, 0, 0); B.sphere(.06, 'plastic|#e53950', -.05, .1, 0); B.sphere(.06, 'plastic|#ffd23f', .05, .1, .03); B.sphere(.06, 'plastic|#1a9e4b', 0, .11, -.05); },
  plates(B) { for (const [x, z] of [[-.5, -.2], [.5, -.2], [-.5, .2], [.5, .2]]) B.cyl(.12, .12, .02, 'plastic|#ffffff', x, 0, z); },
  vase(B) { B.cyl(.07, .05, .25, 'glass|#a0e7e5', 0, 0, 0); for (let i = 0; i < 5; i++) B.sphere(.05, 'paint|' + ['#ff4f9a', '#ffd23f', '#ffffff', '#7a4cff', '#e53950'][i], Math.cos(i * 1.3) * .07, .32 + (i % 2) * .05, Math.sin(i * 1.3) * .07); },
  books(B, n = 4) { for (let i = 0; i < n; i++) B.box(.2, .04, .28, 'paint|' + ['#e53950', '#38b6e8', '#ffd23f', '#1a9e4b', '#7a4cff'][i % 5], 0, i * .04, 0, NC); },
  cushions(B, c1, c2) { B.box(.4, .38, .14, 'fabric|' + c1, -.6, .45, -.18, NC); B.box(.4, .38, .14, 'fabric|' + c2, .6, .45, -.18, NC); },
  coatrack(B) { B.cyl(.03, .03, 1.8, 'wood|#6b4226', 0, 0, 0, { col: true }); B.cyl(.2, .2, .03, 'wood|#6b4226', 0, 0, 0); B.box(.35, .7, .12, 'fabric|#e53950', .12, 1.0, 0, NC); B.box(.3, .6, .12, 'fabric|#1d3e8a', -.12, 1.1, .05, NC); },
  mat(B, w, d, c) { B.box(w, .02, d, 'carpet|' + c, 0, 0, 0, NC); },
  mirror(B, w = .6, h = 1.2, y = .9) { B.box(w + .08, h + .08, .03, 'wood|#d4af37', 0, y - .04, 0, NC); B.box(w, h, .01, 'chrome|#dff1ff', 0, y, .02, NC); },
  bin(B, c = '#9aa3ad') { B.cyl(.16, .13, .45, 'plastic|' + c, 0, 0, 0, { col: true }); },
  teddy(B, c = '#c98b48') { B.sphere(.14, 'fabric|' + c, 0, .14, 0); B.sphere(.1, 'fabric|' + c, 0, .34, 0); B.sphere(.04, 'fabric|' + c, -.07, .43, 0); B.sphere(.04, 'fabric|' + c, .07, .43, 0); },
  slippers(B) { B.box(.1, .05, .25, 'fabric|#ff9ec9', -.08, 0, 0, NC); B.box(.1, .05, .25, 'fabric|#ff9ec9', .08, 0, 0, NC); },
  basket(B) { B.cyl(.22, .18, .45, 'wood|#d8b48a', 0, 0, 0, { col: true }); B.box(.3, .08, .3, 'fabric|#38b6e8', 0, .42, 0, NC); },
  towels(B) { B.box(.8, .04, .04, 'chrome|#ccc', 0, 1.3, 0, NC); B.box(.35, .6, .04, 'fabric|#ffffff', -.2, .75, .03, NC); B.box(.35, .5, .04, 'fabric|#ff9ec9', .2, .85, .03, NC); },
  showerCurtain(B, len) { B.box(len, .03, .03, 'chrome|#ccc', 0, 2.1, 0, NC); B.box(len * .5, 1.5, .02, 'fabric|#a0e7e5', -len / 4, .6, 0, NC); },
  fan(B, y) { B.cyl(.06, .06, .3, 'metal|#fff', 0, y - .3, 0); for (let i = 0; i < 4; i++) { const g = i * Math.PI / 2; B.box(.9, .02, .16, 'wood|#e8d5b7', Math.cos(g) * .45, y - .32, Math.sin(g) * .45, { ...NC, ry: -g }); } },
  poster(B, c, y = 1.6) { B.box(.6, .8, .01, 'paint|' + c, 0, y, 0, NC); B.sphere(.15, 'paint|#ffffff', 0, y + .5, .01, { sy: .2 }); B.box(.4, .08, .01, 'paint|#ffffff', 0, y + .2, .015, NC); },
  toybox(B) { B.box(.8, .5, .45, 'wood|#38b6e8', 0, 0, 0); B.box(.82, .06, .47, 'wood|#ffd23f', 0, .5, 0, NC); B.sphere(.12, 'plastic|#e53950', .2, .62, 0); },
  fireplace(B) { B.box(1.6, 1.1, .45, 'brick|#e8e0d4', 0, 0, 0); B.box(.9, .6, .05, 'paint|#1b1b1b', 0, .1, .2, NC); B.box(.6, .25, .04, 'glow|#ff7a3d', 0, .12, .21, NC); B.box(1.8, .08, .55, 'wood|#8a5a35', 0, 1.1, 0, NC); },
  umbrellaStand(B) { B.cyl(.12, .12, .5, 'metal|#3a3d44', 0, 0, 0); B.cyl(.02, .02, .8, 'plastic|#e53950', .04, .2, 0); },
};

function decorate(L, k, I) {
  const { hw, hd, t, H, spec } = I, n = Math.abs(Math.round(spec.x * 3 + spec.z)) % 5;
  const wallIn = t + .02;
  const cur = ['#ffd6e8', '#cde8f6', '#fff0c9', '#d7f0d2', '#e6dcff'][n];
  // curtains at the windows (matching the window spots in buildHouse)
  D.curtains(L.at(-hw / 2, hd - wallIn, Math.PI), 2, cur);
  D.curtains(L.at(-hw / 2, -hd + wallIn, 0), 2, cur);
  D.curtains(L.at(-hw + wallIn, hd / 2, Math.PI / 2), 1.6, cur);
  D.curtains(L.at(hw - wallIn, -hd / 2, -Math.PI / 2), 1.6, cur);
  if (k > 0) { D.curtains(L.at(hw / 2 - .5, hd - wallIn, Math.PI), 1.6, cur); D.curtains(L.at(-hw + wallIn, -hd / 2, Math.PI / 2), 1.6, cur); }
  if (k === 0) {
    D.painting(L.at(-hw + wallIn, -1.5, Math.PI / 2), 1.4, .9, n, 1.55);
    D.painting(L.at(-hw / 2, -hd + wallIn, 0), .9, .6, n + 1, 1.7);
    D.cushions(L.at(-hw + .7, -1.5, Math.PI / 2), '#ffd23f', '#ff9ec9');
    D.books(new X(L, -hw / 2 - .2, -1.2, 0, .44), 3);
    D.plates(new X(L, -hw / 2 - .6, hd / 2 - .2, 0, .78));
    D.vase(new X(L, -hw / 2 - .6, hd / 2 - .2, 0, .78));
    for (let i = 0; i < 3; i++) D.photo(new X(L, -1.9 + i * .35, hd - .3, Math.PI, 1.92), ['#ff9ec9', '#9fd3ff', '#ffd23f'][i]);
    D.clock(L.at(hw / 2, -.08, Math.PI));
    D.microwave(new X(L, hw - t - 1.6, -hd + t + .3, 0, .93)); D.kettle(new X(L, 1.2, -hd + t + .3, 0, .93)); D.toaster(new X(L, 1.8, -hd + t + .3, 0, .93));
    D.bowl(new X(L, hw / 2, -2.1, 0, .81));
    D.mat(L.at(hw / 2 - 1, hd - .9), 1.2, .7, '#8a5a35');
    D.coatrack(L.at(hw / 2 - 2.2, hd - .5)); D.umbrellaStand(L.at(hw / 2 + .1, hd - .4));
    D.mirror(L.at(.08, 3.2, Math.PI / 2), .7, 1.3, .9);
    D.bin(L.at(hw - t - .3, -1.4));
    D.fan(L, H - .15 + 0);
    if (spec.floors >= 3) D.fireplace(L.at(-hw / 2 - .6, hd - t - .25, Math.PI));
  } else {
    const kid = I.kid;
    D.painting(L.at(-hw + wallIn, -1, Math.PI / 2), 1.2, .8, n + k, 1.7);
    D.teddy(new X(L, -hw + 1.6, -.6, Math.PI / 2, .58), ['#c98b48', '#ff9ec9', '#ffffff'][k % 3]);
    D.slippers(L.at(-hw + 2.5, -1.4, Math.PI / 2));
    D.mirror(L.at(-hw / 2 + .9, -hd + wallIn, 0), .5, 1.4, .5);
    D.basket(L.at(-.5, -hd + .6));
    D.books(new X(L, -hw / 2 + .4, hd - t - .35, 0, .79), 5);
    if (kid) { D.poster(L.at(-hw / 2, hd - wallIn, Math.PI), '#7a4cff'); D.poster(L.at(-hw / 2 - 1, hd - wallIn, Math.PI), '#ff4f9a', 1.4); D.toybox(L.at(-hw / 2 + 1.2, .6)); }
    else D.painting(L.at(-.08, -2, -Math.PI / 2), .8, .6, n + 2, 1.6);
    D.towels(L.at(hw - t - .1, -2.2, -Math.PI / 2));
    D.showerCurtain(L.at(hw - t - .9, -hd + t + .88), 1.7);
    D.mat(L.at(hw - t - 1, -hd + 1.3), 1, .6, '#a0e7e5');
    D.bin(L.at(1.1, -hd + .35), '#ffffff');
    D.painting(L.at(hw / 2 - .5, .08, 0), .7, .5, n + 3, 1.6);
    D.fan(L, H - .15);
  }
}

// back garden: something different at each house
export function garden(OL, hw, hd, n) {
  const z0 = -hd - 4.5;
  if (n % 3 === 0) { // swing set
    for (const s of [-1, 1]) { OL.box(.1, 2.4, .1, 'metal|#e53950', -1.6 * s, 0, z0 - .5); OL.box(.1, 2.4, .1, 'metal|#e53950', -1.6 * s, 0, z0 + .5); }
    OL.box(3.4, .1, .1, 'metal|#e53950', 0, 2.4, z0, NC);
    for (const sx of [-.7, .7]) { OL.box(.02, 1.7, .02, 'metal|#999', sx - .2, .7, z0, NC); OL.box(.02, 1.7, .02, 'metal|#999', sx + .2, .7, z0, NC); OL.box(.5, .05, .25, 'plastic|#ffd23f', sx, .65, z0, NC); }
  } else if (n % 3 === 1) { // trampoline
    OL.cyl(1.7, 1.7, .08, 'fabric|#1b1b1b', 0, .8, z0, { seg: 24 }); OL.cyl(1.85, 1.85, .1, 'plastic|#38b6e8', 0, .75, z0, { seg: 24 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; OL.cyl(.04, .04, .8, 'metal|#666', Math.cos(a) * 1.75, 0, z0 + Math.sin(a) * 1.75); }
    OL.box(3.7, .85, 3.7, 'paint|#000', 0, 0, z0, { invisible: true });
  } else { // table, sun umbrella and barbecue
    OL.cyl(.6, .6, .05, 'plastic|#ffffff', 0, .72, z0); OL.cyl(.05, .05, .72, 'metal|#888', 0, 0, z0, { col: true });
    OL.cyl(.03, .03, 2.4, 'metal|#ddd', 0, .72, z0); OL.cyl(0, 1.4, .5, 'fabric|#ff7a3d', 0, 2.6, z0, { seg: 10 });
    for (const a of [0, 2.1, 4.2]) F.chair(OL.at(Math.cos(a) * 1, z0 + Math.sin(a) * 1, -a - Math.PI / 2));
    OL.box(.7, .8, .5, 'metal|#2a2d33', 2.8, 0, z0); OL.box(.6, .05, .4, 'metal|#555', 2.8, .85, z0, NC);
  }
  // flower bed and a dog house
  for (let i = 0; i < 6; i++) OL.sphere(.18, 'paint|' + ['#ff4f9a', '#ffd23f', '#ffffff', '#7a4cff', '#e53950', '#ff7a3d'][(i + n) % 6], -hw + .6 + i * .5, .25, -hd - 1, { seg: 6 });
  OL.box(3.2, .2, .6, 'wood|#6b4226', -hw + 1.85, 0, -hd - 1, NC);
  if (n % 2) { OL.box(1, .8, 1.2, 'wood|#c08850', hw - 1, 0, z0 - 1.5); OL.box(.5, .5, .02, 'paint|#2a1b3d', hw - 1, 0, z0 - .89, NC); OL.box(1.2, .1, 1.4, 'roof|#a33a32', hw - 1, .8, z0 - 1.5, NC); }
}
