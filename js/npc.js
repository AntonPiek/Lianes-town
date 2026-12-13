// Town people who work in the shops, hospital and other buildings. They look at you, wave, and you can talk to them.
import * as THREE from 'three';
import { makeChar, animate, nameTag } from './char.js';

const FIRST = ['Amara', 'Ben', 'Chloe', 'Dan', 'Emma', 'Femi', 'Grace', 'Hugo', 'Isla', 'Jabu', 'Kira', 'Leo', 'Mandla', 'Nina', 'Omar', 'Priya', 'Quinn', 'Rosa', 'Sipho', 'Tara', 'Uma', 'Vusi', 'Willa', 'Zara'];
export const npcs = [];

// what each kind of worker wears and says
export const ROLES = {
  cashier: { title: 'Cashier', coat: '#1a9e4b', hat: 'cap', lines: ['Hi! Found everything you need?', 'We have fresh bread today!', 'Pay with the money you earn at your job.'] },
  squish: { title: 'Shop helper', coat: '#ff4f9a', lines: ['The squishies are so soft today!', 'Squeeze one, they are fun!'] },
  happy: { title: 'Happy Life worker', coat: '#7a4cff', hat: 'cap', lines: ['Welcome to Happy Life!', 'Want a gift for a friend?'] },
  doctor: { title: 'Doctor', coat: '#ffffff', lines: ['Hello! Let me check you over.', 'Eat your fruit and veg!', 'Remember to drink water.'], act: 'checkup' },
  nurse: { title: 'Nurse', coat: '#7fd3ff', lines: ['How are you feeling today?', 'The doctor will see you soon.'], act: 'checkup' },
  surgeon: { title: 'Surgeon', coat: '#3fb59a', hat: 'cap', lines: ['This is the operating room. We keep it very clean!', 'Wash your hands before you come in.'] },
  midwife: { title: 'Midwife', coat: '#ff9ec9', lines: ['Shh, the babies are sleeping.', 'A new baby was born today!'] },
  xray: { title: 'X-ray helper', coat: '#c9a8ff', lines: ['An X-ray shows the bones inside you!', 'Stand still for a picture of your bones.'], act: 'xray' },
  receptionist: { title: 'Receptionist', coat: '#38b6e8', lines: ['Welcome! Please take a seat.', 'The lift goes to every floor.'] },
  police: { title: 'Police officer', coat: '#1d3e8a', hat: 'cap', lines: ['Stay safe and look both ways!', 'Always wear your seatbelt.'] },
  firefighter: { title: 'Firefighter', coat: '#c8a165', hat: 'helmet', lines: ['If there is smoke, stay low and get out!', 'Our trucks are always ready.'] },
  teacher: { title: 'Teacher', coat: '#8e6c4a', lines: ['Welcome to class!', 'Did you do your homework?'], act: 'lesson' },
  daycare: { title: 'Daycare teacher', coat: '#ffd23f', lines: ['Time for songs and snacks!', 'Gentle hands with the little ones.'] },
  carer: { title: 'Animal carer', coat: '#1a9e4b', hat: 'cap', lines: ['All our pets need a loving home.', 'You can adopt any dog or cat here.'] },
  sales: { title: 'Car seller', coat: '#2a1b3d', lines: ['All cars are free! Paint colours cost money.', 'Take one for a test drive!'] },
  agent: { title: 'Estate agent', coat: '#e07b00', lines: ['Looking for a new home?', 'Buy a house with money from your job!'], act: 'realestate' },
  builder: { title: 'Hardware helper', coat: '#ff7a3d', hat: 'helmet', lines: ['Build your dream home!', 'Buy furniture here and place it in your house.'], act: 'hardware' },
  lifeguard: { title: 'Lifeguard', coat: '#e53950', hat: 'cap', lines: ['Swim safe! Try butterfly, it is hard!', 'Tap Stroke while swimming to change your stroke.'] },
};
const FACTS = [
  'An octopus has three hearts!', 'The sun is a star.', 'Honey never goes bad.', 'A group of flamingos is called a flamboyance.',
  'Bananas are berries, but strawberries are not!', 'Your heart beats about 100,000 times a day.', 'Sharks were around before trees.',
  'Penguins can not fly, but they swim really fast.', 'There are more stars in space than grains of sand on Earth.',
];

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// spots: [{ role, x, y, z, face, shop? }]
export function spawnNPCs(scene, spots) {
  spots.forEach((s, i) => {
    const R = ROLES[s.role] || ROLES.cashier, girl = rnd() < .5;
    const look = {
      name: FIRST[i % FIRST.length], skin: Math.floor(rnd() * 5), hair: Math.floor(rnd() * 8), girl: girl ? 1 : 0,
      style: girl ? [1, 2, 3, 5][Math.floor(rnd() * 4)] : [0, 5, 6, 0][Math.floor(rnd() * 4)],
      outfit: girl && rnd() < .4 ? 1 : 0, shirt: Math.floor(rnd() * 14), pants: [5, 12, 13, 11][Math.floor(rnd() * 4)], shoes: 12,
      coat: R.coat, hat: R.hat, hatColor: R.coat,
    };
    const c = makeChar(look); c.g.position.set(s.x, s.y, s.z); c.g.rotation.y = s.face; scene.add(c.g);
    const tag = nameTag(`${look.name} · ${R.title}`, '#2a1b3d'); tag.position.y = 2.45; tag.scale.multiplyScalar(.8); tag.visible = false; c.g.add(tag);
    npcs.push({ ...s, c, tag, name: look.name, R, t: rnd() * 10, wave: 0 });
  });
}

export function nearNPC(p) {
  let best = null, bd = 2.2;
  for (const n of npcs) { if (Math.abs(n.y - p.y) > 1.2) continue; const d = Math.hypot(n.x - p.x, n.z - p.z); if (d < bd) { bd = d; best = n; } }
  return best;
}
export const fact = () => FACTS[Math.floor(Math.random() * FACTS.length)];

export function updateNPCs(dt, t, p) {
  for (const n of npcs) {
    const d = Math.hypot(n.x - p.x, n.z - p.z), vis = d < 70 && Math.abs(n.y - p.y) < 8;
    n.c.g.visible = vis; if (!vis) continue;
    // turn to look at you when you come close
    const want = d < 6 && Math.abs(n.y - p.y) < 1.5 ? Math.atan2(p.x - n.x, p.z - n.z) : n.face;
    const df = (want - n.c.g.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI; n.c.g.rotation.y += df * Math.min(1, dt * 4);
    n.tag.visible = d < 8;
    if (d < 4 && !n.greeted) { n.greeted = true; n.wave = 1.6; }
    if (d > 9) n.greeted = false;
    n.wave -= dt;
    animate(n.c, n.wave > 0 ? 'wave' : 'idle', t + n.t);
  }
}
