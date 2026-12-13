// Vehicles: shiny cars with real shapes, bikes, boards and a yacht.
import * as THREE from 'three';

export const COLORS = ['#e53950', '#ff4f9a', '#ff9ec9', '#7a4cff', '#38b6e8', '#1d3e8a', '#1a9e4b', '#b5ead7', '#ffd23f', '#ff7a3d', '#ffffff', '#c0c4ca', '#2a2d33', '#8e6c4a'];
// prof: side profile [length, height] points, front is +x. cab: cabin outline. seat: driver seat (x=side, z=front/back)
export const TYPES = [
  { id: 'family', n: 'Family car', L: 4.4, W: 1.85, max: 24, acc: 9, body: [[-2.2, .3], [2.2, .3], [2.2, .7], [1.9, .9], [.8, .98], [-1.9, 1], [-2.2, .85]], cab: [[.75, .97], [.05, 1.48], [-1.4, 1.48], [-1.9, 1]], seat: [-.42, -.2] },
  { id: 'sports', n: 'Super sports car', L: 4.6, W: 1.95, max: 46, acc: 16, body: [[-2.3, .26], [2.3, .26], [2.3, .52], [1.6, .72], [.5, .8], [-2.2, .86], [-2.3, .7]], cab: [[.45, .79], [-.25, 1.18], [-1.2, 1.16], [-2.0, .86]], seat: [-.4, -.4], low: 1 },
  { id: 'limo', n: 'Limo', L: 8.2, W: 2, max: 22, acc: 7, body: [[-4.1, .3], [4.1, .3], [4.1, .72], [3.8, .92], [2.7, 1], [-3.8, 1.02], [-4.1, .86]], cab: [[2.6, .99], [1.9, 1.5], [-3.3, 1.5], [-3.8, 1.02]], seat: [-.45, 1.4] },
  { id: 'suv', n: 'Big SUV', L: 4.8, W: 2, max: 26, acc: 9, body: [[-2.4, .42], [2.4, .42], [2.4, .95], [2.0, 1.15], [1.1, 1.2], [-2.4, 1.2]], cab: [[1.05, 1.19], [.45, 1.85], [-2.35, 1.85], [-2.4, 1.2]], seat: [-.45, -.1], tall: 1 },
  { id: 'jeep', n: 'Safari jeep', L: 4.1, W: 1.95, max: 25, acc: 10, body: [[-2.05, .45], [2.05, .45], [2.05, 1.05], [1.0, 1.12], [-2.05, 1.12]], cab: [[.95, 1.12], [.75, 1.75], [-1.8, 1.75], [-1.8, 1.12]], seat: [-.45, -.2], tall: 1, open: 1 },
  { id: 'pickup', n: 'Pickup truck', L: 5.4, W: 2, max: 25, acc: 9, body: [[-2.7, .42], [2.7, .42], [2.7, .95], [2.3, 1.12], [1.3, 1.16], [-2.7, 1.16]], cab: [[1.25, 1.15], [.7, 1.85], [-.6, 1.85], [-.6, 1.15]], seat: [-.45, .2], tall: 1, bed: 1 },
  { id: 'van', n: 'Camper van', L: 5.2, W: 2.05, max: 20, acc: 7, body: [[-2.6, .38], [2.6, .38], [2.6, 1.0], [2.3, 1.1], [-2.6, 1.1]], cab: [[2.25, 1.1], [1.7, 2.3], [-2.6, 2.3], [-2.6, 1.1]], seat: [-.45, 1.3], tall: 1, box: 1 },
  { id: 'police', n: 'Police car', L: 4.7, W: 1.9, max: 34, acc: 12, body: [[-2.35, .3], [2.35, .3], [2.35, .7], [2.0, .9], [.85, .98], [-2.0, 1], [-2.35, .85]], cab: [[.8, .97], [.1, 1.48], [-1.45, 1.48], [-2.0, 1]], seat: [-.42, -.2], siren: 1, fixed: '#ffffff', stripe: '#1d3e8a' },
  { id: 'fire', n: 'Fire truck', L: 8.4, W: 2.45, max: 24, acc: 7, body: [[-4.2, .5], [4.2, .5], [4.2, 1.5], [-4.2, 1.5]], cab: [[4.1, 1.5], [3.9, 2.8], [2.2, 2.8], [2.2, 1.5]], seat: [-.5, 3.0], siren: 1, fixed: '#d32f2f', box: 1, ladder: 1 },
  { id: 'amb', n: 'Ambulance', L: 5.8, W: 2.2, max: 28, acc: 9, body: [[-2.9, .45], [2.9, .45], [2.9, 1.05], [2.5, 1.2], [-2.9, 1.2]], cab: [[2.45, 1.2], [1.9, 2.5], [-2.9, 2.5], [-2.9, 1.2]], seat: [-.5, 1.4], siren: 1, fixed: '#ffffff', stripe: '#e53950', box: 1 },
  { id: 'bus', n: 'School bus', L: 10, W: 2.5, max: 20, acc: 6, body: [[-5, .5], [5, .5], [5, 1.4], [-5, 1.4]], cab: [[4.9, 1.4], [4.8, 2.9], [-5, 2.9], [-5, 1.4]], seat: [-.7, 4.0], fixed: '#ffc400', box: 1, windows: 1 },
  { id: 'taxi', n: 'Taxi', L: 4.5, W: 1.85, max: 26, acc: 10, body: [[-2.25, .3], [2.25, .3], [2.25, .7], [1.95, .9], [.8, .98], [-1.95, 1], [-2.25, .85]], cab: [[.75, .97], [.05, 1.48], [-1.4, 1.48], [-1.95, 1]], seat: [-.42, -.2], fixed: '#ffc400', taxi: 1 },
  { id: 'icecream', n: 'Ice cream truck', L: 5.4, W: 2.1, max: 18, acc: 6, body: [[-2.7, .45], [2.7, .45], [2.7, 1.1], [2.3, 1.2], [-2.7, 1.2]], cab: [[2.25, 1.2], [1.6, 2.5], [-2.7, 2.5], [-2.7, 1.2]], seat: [-.45, 1.3], fixed: '#ffffff', stripe: '#ff9ec9', box: 1, cone: 1 },
  { id: 'golf', n: 'Golf cart', L: 2.5, W: 1.3, max: 12, acc: 6, body: [[-1.25, .3], [1.25, .3], [1.25, .65], [-1.25, .7]], cab: null, seat: [-.25, -.2], open: 1, roof: 1 },
  { id: 'bike', n: 'Bicycle', kind: 'bike', max: 12, acc: 6 },
  { id: 'scooter', n: 'Kick scooter', kind: 'scooter', max: 15, acc: 7 },
  { id: 'moto', n: 'Motorbike', kind: 'moto', max: 36, acc: 14 },
  { id: 'hover', n: 'Hoverboard', kind: 'hover', max: 16, acc: 8 },
  { id: 'skate', n: 'Skateboard', kind: 'skate', max: 13, acc: 6 },
  { id: 'yacht', n: 'Yacht', kind: 'boat', max: 26, acc: 6 },
  { id: 'jetski', n: 'Jet ski', kind: 'jetski', max: 30, acc: 12 },
];
export const typeById = id => TYPES.find(t => t.id === id);

const paintCache = new Map();
function paint(c) {
  if (!paintCache.has(c)) paintCache.set(c, new THREE.MeshPhysicalMaterial({ color: c, metalness: .35, roughness: .32, clearcoat: 1, clearcoatRoughness: .08 }));
  return paintCache.get(c);
}
const M = {
  glass: new THREE.MeshPhysicalMaterial({ color: '#1b2633', metalness: .1, roughness: .04, transparent: true, opacity: .62 }),
  tire: new THREE.MeshStandardMaterial({ color: '#1b1b1d', roughness: .9 }),
  rim: new THREE.MeshStandardMaterial({ color: '#d8dbe0', metalness: 1, roughness: .2 }),
  black: new THREE.MeshStandardMaterial({ color: '#202226', roughness: .6 }),
  chrome: new THREE.MeshStandardMaterial({ color: '#e8e8e8', metalness: 1, roughness: .12 }),
  head: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6d8', emissiveIntensity: 1.2 }),
  tail: new THREE.MeshStandardMaterial({ color: '#c01020', emissive: '#ff1030', emissiveIntensity: .8 }),
  red: new THREE.MeshStandardMaterial({ color: '#ff2030', emissive: '#ff0018', emissiveIntensity: 1 }),
  blue: new THREE.MeshStandardMaterial({ color: '#2050ff', emissive: '#1030ff', emissiveIntensity: 1 }),
  wood: new THREE.MeshStandardMaterial({ color: '#b07a4a', roughness: .6 }),
  white: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .4 }),
  seat: new THREE.MeshStandardMaterial({ color: '#3a3330', roughness: .8 }),
};
function profileGeo(pts, width, bevel = .07) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 4 });
  g.rotateY(-Math.PI / 2); // profile x -> world z, extrude -> world x
  g.translate(width / 2 - bevel, 0, 0);
  g.computeVertexNormals();
  return g;
}
const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; p && p.add(o); return o; };

// white foam where the hull meets the water, so boats look like they float
const foamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55, depthWrite: false });
function foam(g, rx, rz, y, zc) {
  const r = new THREE.Mesh(new THREE.RingGeometry(.86, 1.08, 40), foamMat); r.rotation.x = -Math.PI / 2; r.scale.set(rx, rz, 1); r.position.set(0, y, zc); r.renderOrder = 3; g.add(r);
}
function wheel(p, x, z, r, w = .26) {
  const g = new THREE.Group(); g.position.set(x, r, z); p.add(g);
  const spin = new THREE.Group(); g.add(spin);
  const tire = mesh(new THREE.CylinderGeometry(r, r, w, 18), M.tire, 0, 0, 0, spin); tire.rotation.z = Math.PI / 2;
  const rim = mesh(new THREE.CylinderGeometry(r * .62, r * .62, w + .02, 12), M.rim, 0, 0, 0, spin); rim.rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i++) { const sp = mesh(new THREE.BoxGeometry(w + .04, r * 1.1, .05), M.black, 0, 0, 0, spin); sp.rotation.x = i / 5 * Math.PI; }
  return { g, spin };
}

export function makeVehicle(t, color) {
  const g = new THREE.Group(), v = { t, g, wheels: [], front: [], sirens: [], seat: new THREE.Vector3(), sit: true, rad: 1.3, h: 0, spd: 0, steer: 0 };
  const k = t.kind || 'car';
  const col = t.fixed || color;
  if (k === 'car') {
    const W = t.W, L = t.L, wr = t.tall ? .42 : t.low ? .34 : .36;
    const body = mesh(profileGeo(t.body, W), paint(col), 0, 0, 0, g);
    if (t.cab) {
      if (t.open) {
        // open top: windscreen + roll bar
        const [fx] = t.cab[0];
        mesh(new THREE.BoxGeometry(W - .1, .55, .05), M.glass, 0, t.cab[0][1] + .27, fx - .05, g).rotation.x = -.25;
        mesh(new THREE.BoxGeometry(W - .1, .06, .06), M.black, 0, t.cab[1][1], t.cab[2][0], g);
        for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.06, t.cab[1][1] - t.cab[0][1], .06), M.black, s * (W / 2 - .1), (t.cab[1][1] + t.cab[0][1]) / 2, t.cab[2][0], g);
      } else {
        mesh(profileGeo(t.cab, W - .14, .05), M.glass, 0, 0, 0, g);
        // roof + pillars in body colour
        const top = t.cab[1][1], zf = t.cab[1][0], zb = t.cab[2][0];
        mesh(new THREE.BoxGeometry(W - .1, .07, zf - zb + .1), paint(col), 0, top + .02, (zf + zb) / 2, g);
        if (t.box) {
          const span = zf - zb;
          for (let i = 1; i < (t.windows ? 7 : 3); i++) for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.04, top - t.cab[0][1], .12), paint(col), s * (W / 2 - .05), (top + t.cab[0][1]) / 2, zb + span * i / (t.windows ? 7 : 3), g);
          if (!t.windows) for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.03, top - t.cab[0][1] - .05, span * .62), paint(col), s * (W / 2 - .04), (top + t.cab[0][1]) / 2, zb + span * .31, g);
        }
      }
    }
    if (t.roof) { mesh(new THREE.BoxGeometry(W, .05, 1.7), M.white, 0, 1.85, -.2, g); for (const [a, b] of [[-1, .5], [1, .5], [-1, -.9], [1, -.9]]) mesh(new THREE.CylinderGeometry(.025, .025, 1.15), M.chrome, a * (W / 2 - .08), 1.27, b, g); }
    if (t.stripe) mesh(new THREE.BoxGeometry(W + .02, .18, L * .7), paint(t.stripe), 0, t.box ? 1.7 : .62, 0, g);
    if (t.taxi) { mesh(new THREE.BoxGeometry(.5, .16, .25), M.head, 0, 1.6, -.6, g); for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(W + .02, .08, .16), i % 2 ? M.black : paint('#ffffff'), 0, .7, -1 + i * .16, g); }
    if (t.cone) { mesh(new THREE.ConeGeometry(.3, .8, 12), new THREE.MeshStandardMaterial({ color: '#f3d29b' }), 0, 2.9, .8, g).rotation.x = Math.PI; mesh(new THREE.SphereGeometry(.34, 12, 8), paint('#ff9ec9'), 0, 3.4, .8, g); }
    if (t.bed) mesh(new THREE.BoxGeometry(W - .3, .1, 2.2), M.black, 0, 1.12, -1.5, g);
    if (t.ladder) { mesh(new THREE.BoxGeometry(.7, .12, 6), M.chrome, 0, 1.75, -.9, g); for (let i = 0; i < 14; i++) mesh(new THREE.BoxGeometry(.7, .05, .05), M.chrome, 0, 1.8, -3.7 + i * .42, g); }
    if (t.siren) { const bar = mesh(new THREE.BoxGeometry(1.1, .14, .3), M.black, 0, (t.cab ? t.cab[1][1] : 1.5) + .1, t.cab ? (t.cab[1][0] + t.cab[2][0]) / 2 + (t.box ? t.cab[1][0] - (t.cab[1][0] + t.cab[2][0]) / 2 - .3 : 0) : 0, g); v.sirens.push(mesh(new THREE.BoxGeometry(.48, .16, .28), M.red.clone(), -.28, .04, 0, bar), mesh(new THREE.BoxGeometry(.48, .16, .28), M.blue.clone(), .28, .04, 0, bar)); }
    // lights, grille, bumpers, mirrors, plates
    const fz = t.body[1][0], fy = t.body[2][1];
    for (const s of [-1, 1]) {
      mesh(new THREE.BoxGeometry(.34, .14, .06), M.head, s * (W / 2 - .3), fy - .12, fz + .02, g);
      mesh(new THREE.BoxGeometry(.3, .12, .06), M.tail, s * (W / 2 - .28), t.body[t.body.length - 1][1] - .15, t.body[0][0] - .02, g);
      if (t.cab && !t.open) mesh(new THREE.BoxGeometry(.18, .1, .08), paint(col), s * (W / 2 + .08), t.cab[0][1] + .1, t.cab[0][0] - .2, g);
    }
    mesh(new THREE.BoxGeometry(W * .45, .16, .04), M.black, 0, fy - .25, fz + .03, g);
    mesh(new THREE.BoxGeometry(W - .1, .12, .1), M.black, 0, .34, fz + .02, g); mesh(new THREE.BoxGeometry(W - .1, .12, .1), M.black, 0, .34, t.body[0][0] - .02, g);
    mesh(new THREE.BoxGeometry(.5, .12, .02), M.white, 0, .5, t.body[0][0] - .05, g);
    // interior: seats + steering wheel (right-hand drive, like South Africa)
    const sx = t.seat[0], sz = t.seat[1], sy = t.box ? t.body[2][1] - .3 : .45;
    for (const s of [sx, -sx]) { mesh(new THREE.BoxGeometry(.5, .14, .5), M.seat, s, sy + .2, sz, g); mesh(new THREE.BoxGeometry(.5, .6, .12), M.seat, s, sy + .5, sz - .25, g); }
    const sw = mesh(new THREE.TorusGeometry(.17, .025, 6, 16), M.black, sx, sy + .55, sz + .55, g); sw.rotation.x = -.5;
    v.seat.set(sx, sy + .3, sz); v.sit = true; v.hide = !!t.cab && !t.open;
    // passenger seats: next to the driver, then rows behind (lots on the bus)
    v.seats = [new THREE.Vector3(-sx, sy + .3, sz)];
    const rows = t.id === 'bus' ? 6 : t.id === 'limo' ? 3 : t.cab && !t.open && (t.L || 0) >= 4 ? 1 : 0;
    for (let r = 1; r <= rows; r++) for (const s of [sx, -sx]) v.seats.push(new THREE.Vector3(s, sy + .3, sz - r * 1.15));
    // wheels
    const ax = L / 2 - Math.max(.75, L * .17);
    for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const w = wheel(g, a * (W / 2 - .12), b * ax, wr); v.wheels.push(w); if (b > 0) v.front.push(w); }
    if (L > 7) for (const a of [-1, 1]) v.wheels.push(wheel(g, a * (W / 2 - .12), -ax + 1.3, wr));
    v.rad = Math.max(1.1, W / 2 + .15); v.len = L; v.wid = W;
  } else if (k === 'bike' || k === 'moto' || k === 'scooter') {
    const r = k === 'scooter' ? .12 : k === 'moto' ? .34 : .36, wb = k === 'scooter' ? .45 : .55;
    const tor = (x, z) => { const w = new THREE.Group(); w.position.set(0, r, z); g.add(w); const sp = new THREE.Group(); w.add(sp); const tr = mesh(new THREE.TorusGeometry(r, k === 'moto' ? .08 : .03, 8, 24), M.tire, 0, 0, 0, sp); tr.rotation.y = Math.PI / 2; if (k !== 'scooter') for (let i = 0; i < 6; i++) { const s = mesh(new THREE.BoxGeometry(.01, r * 2, .01), M.chrome, 0, 0, 0, sp); s.rotation.x = i / 6 * Math.PI; } return { g: w, spin: sp }; };
    const wf = tor(0, wb), wbk = tor(0, -wb); v.wheels.push(wf, wbk); v.front.push(wf);
    const bar = (a, b, rad = .025, m = paint(color)) => { const d = new THREE.Vector3().subVectors(b, a); const o = mesh(new THREE.CylinderGeometry(rad, rad, d.length(), 6), m, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, g); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };
    const V = (y, z) => new THREE.Vector3(0, y, z);
    if (k === 'bike') { bar(V(r, -wb), V(.75, -.1)); bar(V(.75, -.1), V(r, .1)); bar(V(r, -wb), V(r, .1)); bar(V(.8, .45), V(r, wb)); bar(V(.75, -.1), V(.8, .45)); bar(V(.75, -.15), V(.95, -.18), .02, M.black); mesh(new THREE.BoxGeometry(.18, .06, .3), M.black, 0, .97, -.2, g); bar(V(1.05, .42), V(.8, .45), .02, M.black); mesh(new THREE.BoxGeometry(.6, .03, .03), M.black, 0, 1.05, .42, g); v.seat.set(0, 1.0, -.2); v.sit = 'bike'; }
    else if (k === 'scooter') { mesh(new THREE.BoxGeometry(.16, .05, .8), paint(color), 0, .16, 0, g); bar(V(.16, .4), V(1.05, .45), .025, M.chrome); mesh(new THREE.BoxGeometry(.5, .04, .04), M.black, 0, 1.05, .45, g); v.seat.set(0, .2, -.05); v.sit = false; }
    else { mesh(new THREE.BoxGeometry(.38, .4, 1.0), paint(color), 0, .55, 0, g); mesh(new THREE.BoxGeometry(.3, .12, .6), M.seat, 0, .8, -.3, g); mesh(new THREE.BoxGeometry(.3, .35, .4), paint(color), 0, .85, .3, g); mesh(new THREE.BoxGeometry(.7, .04, .04), M.black, 0, 1.05, .45, g); mesh(new THREE.CylinderGeometry(.08, .08, .5), M.chrome, .18, .4, -.5, g).rotation.x = Math.PI / 2; mesh(new THREE.BoxGeometry(.14, .1, .05), M.head, 0, .9, .52, g); v.seat.set(0, .86, -.3); v.sit = 'bike'; }
    v.rad = .6; v.len = 1.6; v.wid = .6;
  } else if (k === 'hover') {
    mesh(new THREE.BoxGeometry(.9, .1, .3), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .25, roughness: .3 }), 0, .22, 0, g);
    for (const s of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(.14, .14, .16, 14), M.tire, s * .5, .14, 0, g); w.rotation.z = Math.PI / 2; }
    mesh(new THREE.BoxGeometry(.85, .02, .25), new THREE.MeshStandardMaterial({ color: '#7ff', emissive: '#4ff', emissiveIntensity: 1 }), 0, .16, 0, g);
    g.rotation.order = 'YXZ'; v.seat.set(0, .28, 0); v.sit = false; v.side = true; v.rad = .55;
  } else if (k === 'skate') {
    mesh(new THREE.BoxGeometry(.24, .04, .85), paint(color), 0, .13, 0, g);
    for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const w = mesh(new THREE.CylinderGeometry(.04, .04, .04, 10), M.white, a * .1, .05, b * .3, g); w.rotation.z = Math.PI / 2; }
    v.seat.set(0, .16, 0); v.sit = false; v.side = true; v.rad = .5;
  } else if (k === 'boat') {
    const sh = new THREE.Shape(); sh.moveTo(-2, -5); sh.lineTo(2, -5); sh.lineTo(2, 2.5); sh.quadraticCurveTo(1.8, 5, 0, 6.5); sh.quadraticCurveTo(-1.8, 5, -2, 2.5); sh.closePath();
    // a proper V-shaped hull: white topsides, navy stripe, dark red bottom under the water
    const halfW = z => z < 2.5 ? 2.05 : 2.05 * Math.sqrt(Math.max(0, 1 - ((z - 2.5) / 4.1) ** 2));
    const keel = z => z < 1 ? -1.05 : -1.05 + (z - 1) / 5.6 * 2.1, top = z => 1.2 + Math.max(0, z - 1) * .07;
    const xf = (y, k) => y >= .2 ? 1 : y >= -.75 ? .55 + .45 * (y + .75) / .95 : .55 * Math.max(0, (y - k) / (-.75 - k));
    const band = (y0, y1, m, off = 0) => {
      const pos = [], idx = [], N = 30, M = 4;
      for (let i = 0; i <= N; i++) {
        const z = -5 + i / N * 11.6, w = halfW(z) + off, k = keel(z), tp = top(z);
        for (let j = 0; j <= M; j++) { const y = Math.min(tp, Math.max(k, y0 + (y1 - y0) * j / M)); const x = w * xf(y, k); pos.push(x, y, z, -x, y, z); }
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = (i * (M + 1) + j) * 2, b = a + 2, c = a + (M + 1) * 2, d = c + 2; idx.push(a, c, b, b, c, d, a + 1, b + 1, c + 1, b + 1, d + 1, c + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const o = mesh(g, m, 0, 0, 0, g0); o.material.side = THREE.DoubleSide; return o;
    };
    const g0 = g;
    band(-.15, 1.4, M.white); band(.25, .5, paint('#1d3e8a'), .015); band(-1.2, -.62, new THREE.MeshStandardMaterial({ color: '#7a1f24', roughness: .6, side: THREE.DoubleSide }), .015);
    // flat stern (transom) and a swim platform
    { const pts = []; for (let j = 0; j <= 8; j++) { const y = -1.05 + j / 8 * 2.25; pts.push(new THREE.Vector2(2.05 * xf(y, -1.05), y)); } const shp = new THREE.Shape([...pts, ...pts.slice().reverse().map(p => new THREE.Vector2(-p.x, p.y))]); const tg = new THREE.ShapeGeometry(shp); mesh(tg, M.white, 0, 0, -5, g).rotation.y = Math.PI; }
    mesh(new THREE.BoxGeometry(3.6, .12, .9), M.wood, 0, -.75, -5.4, g);
    for (const s2 of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -3.6 + i * 1.1, ph = mesh(new THREE.CircleGeometry(.13, 12), M.black, s2 * (halfW(z) + .03), .85, z, g); ph.rotation.y = s2 * Math.PI / 2; }
    for (const s2 of [-1, 1]) { const rr = mesh(new THREE.BoxGeometry(.08, .1, 8.2), paint('#c9ced6'), 0, 1.22, -1.2, g); rr.position.x = s2 * 2.08; }
    const deck = new THREE.ShapeGeometry(sh); deck.rotateX(-Math.PI / 2); deck.scale(.95, 1, -.95); mesh(deck, M.wood, 0, 1.16, 0, g);
    mesh(new THREE.BoxGeometry(3, 1.5, 4), M.white, 0, 1.05, -1.6, g); mesh(new THREE.BoxGeometry(3.02, .55, 3.6), M.glass, 0, 1.75, -1.4, g); mesh(new THREE.BoxGeometry(3.4, .12, 4.6), M.white, 0, 2.55, -1.7, g);
    mesh(new THREE.BoxGeometry(2.2, .9, 1.8), M.white, 0, 2.6, -2.4, g); mesh(new THREE.BoxGeometry(2.22, .4, 1.2), M.glass, 0, 2.95, -2.1, g);
    mesh(new THREE.CylinderGeometry(.04, .04, 2), M.chrome, 0, 4, -2.4, g);
    for (let i = 0; i < 14; i++) { const z = -4.6 + i * .7; for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(.02, .02, .6), M.chrome, s * (z > 2.5 ? 1.9 - (z - 2.5) * .45 : 1.95), 1.35, z, g); }
    const ws = mesh(new THREE.TorusGeometry(.25, .03, 6, 14), M.black, 0, 1.75, .6, g); ws.rotation.x = -.6;
    foam(g, 1.35, 5.6, -.73, .3);
    v.seat.set(0, 1.17, .1); v.sit = false; v.rad = 3; v.len = 11; v.wid = 4.2; v.boat = true;
  } else if (k === 'jetski') {
    // pointed hull in the paint colour, white deck, padded seat, handlebars and footwells
    const sh = new THREE.Shape(); sh.moveTo(-.52, -1.35); sh.lineTo(.52, -1.35); sh.lineTo(.6, .3); sh.quadraticCurveTo(.5, 1.25, 0, 1.75); sh.quadraticCurveTo(-.5, 1.25, -.6, .3); sh.closePath();
    const hull = new THREE.ExtrudeGeometry(sh, { depth: .42, bevelEnabled: true, bevelSize: .1, bevelThickness: .12, bevelSegments: 3 }); hull.rotateX(-Math.PI / 2); hull.scale(1, 1, -1); hull.translate(0, -.12, 0);
    mesh(hull, paint(color), 0, 0, 0, g);
    const top = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: true, bevelSize: .06, bevelThickness: .04, bevelSegments: 2 }); top.rotateX(-Math.PI / 2); top.scale(.92, 1, -.92); top.translate(0, .38, 0);
    mesh(top, M.white, 0, 0, 0, g);
    mesh(new THREE.BoxGeometry(.42, .24, 1.1), M.seat, 0, .6, -.45, g); mesh(new THREE.BoxGeometry(.5, .3, .55), paint(color), 0, .62, .45, g);
    mesh(new THREE.BoxGeometry(.8, .05, .05), M.black, 0, .95, .5, g); mesh(new THREE.CylinderGeometry(.04, .04, .3), M.black, 0, .8, .5, g);
    for (const s2 of [-1, 1]) mesh(new THREE.BoxGeometry(.2, .05, 1.2), M.black, s2 * .45, .45, -.4, g);
    mesh(new THREE.BoxGeometry(.9, .06, .06), paint('#1d3e8a'), 0, .2, 1.0, g);
    foam(g, .72, 1.75, -.22, .2);
    v.seat.set(0, .7, -.4); v.sit = 'bike'; v.rad = .9; v.boat = true;
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  if (!v.seats) { // passenger spots for bikes and boats
    const k = t.kind;
    v.seats = k === 'moto' ? [new THREE.Vector3(0, v.seat.y + .04, v.seat.z - .42)]
      : k === 'jetski' ? [new THREE.Vector3(0, .72, -.92)]
      : k === 'boat' ? [[-1, -1.6], [1, -1.6], [-1, -3.2], [1, -3.2], [0, 2.4], [-1, 3.4], [1, 3.4], [0, -4.4]].map(([x, z]) => new THREE.Vector3(x, 1.17, z))
      : [];
  }
  v.seatPose = k => (v.t.kind === 'boat' ? 'stand' : v.sit === 'bike' || v.t.kind === 'moto' ? 'ride' : v.sit === true ? 'sit' : 'stand');
  return v;
}

export function animateVehicle(v, dt, t) {
  for (const w of v.wheels) w.spin.rotation.x += v.spd * dt / .36;
  for (const w of v.front) w.g.rotation.y = v.steer * .45;
  if (v.sirens.length && v.sirenOn) { const on = Math.floor(t * 6) % 2; v.sirens[0].material.emissiveIntensity = on ? 2 : .1; v.sirens[1].material.emissiveIntensity = on ? .1 : 2; }
}
