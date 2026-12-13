// Menus and the on-screen display.
import { TYPES, COLORS } from './veh.js';
import { SKIN, HAIR, CLOTH, HAIRSTYLES, OUTFITS } from './char.js';
import { JOBS, SHOPS, DEFAULT_CHARS, BUILD, RECIPES, housePrice } from './data.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let A; // app hooks from main.js
let carColor = COLORS[0];

export function initUI(app) {
  A = app;
  document.querySelectorAll('.big').forEach(b => b.onclick = () => P[b.dataset.p]());
  $('#stats').onclick = () => P.settings();
  $('#panel').addEventListener('pointerdown', e => { if (e.target.id === 'panel') close(); });
  addEventListener('keydown', e => { if (e.code === 'Escape') { close(); $('#chatbar').hidden = true; } });
  $('#chatbar').addEventListener('submit', e => {
    e.preventDefault(); const t = $('#chatin').value.trim();
    if (t) A.sendChat(t);
    $('#chatin').value = ''; $('#chatbar').hidden = true; $('#chatin').blur(); A.setUIOpen(false);
  });
  $('#chatin').addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== $('#chatin')) { $('#chatbar').hidden = true; A.setUIOpen(false); } }, 150));
  A.setShopHandler(openShop);
  A.setAnimalHandler(openAnimal);
  A.setNPCHandler(openNPC, done => {
    show(`<h2>Cook</h2><p>What do you want to make?</p><div class="grid">${RECIPES.map((r, i) => `<button class="card" data-r="${i}">${esc(r[0])}</button>`).join('')}</div>`);
    on('[data-r]', el => { close(); done(RECIPES[+el.dataset.r]); });
  }, text => show(`<h2>📖 You read a book</h2><p style="font-size:1.25em">Did you know? ${esc(text)}</p>`));
  A.setLiftHandler((here, all) => {
    show(`<h2>Lift</h2><p>${esc(here.b)}: which floor?</p><div class="grid">${all.map((l, i) => `<button class="card${l === here ? ' sel' : ''}" data-f="${i}">Floor ${l.k + 1}<small>${l === here ? 'You are here' : ''}</small></button>`).join('')}</div>`);
    on('[data-f]', el => { const l = all[+el.dataset.f]; close(); A.teleport({ x: l.x, z: l.z }, l.y); toast('Floor ' + (l.k + 1)); });
  });
}

function openAnimal(a) {
  const P = A.petAPI, mine = a.mine, has = !!P.mine;
  const what = a.kind === 'dog' ? 'dog' : 'cat';
  show(`<h2>${esc(a.name)} the ${what}</h2><p>${mine ? `Your ${what}. ${esc(a.name)} follows you everywhere.` : `A friendly ${what} at the animal shelter.${has ? ` You already have ${esc(P.mine.name)}. Adopting ${esc(a.name)} sends ${esc(P.mine.name)} back to the shelter.` : ''}`}</p>
    <div class="grid"><button class="card" id="aPet">Pet<small>Give a cuddle</small></button><button class="card" id="aFeed">Feed<small>Pet food $5</small></button>
    ${mine ? `<button class="card" id="aGo">Let go<small>Back to the shelter</small></button>` : `<button class="card" id="aAdopt">Adopt<small>Free! Pick a name below</small></button>`}</div>
    <p><label>Name <input id="aName" maxlength="16" value="${esc(a.name)}" style="font:inherit;padding:6px 10px;border-radius:10px;border:1px solid #ccc;width:60%"></label></p>
    ${mine ? '<button class="card" id="aRename">Save name</button>' : ''}`);
  $('#aPet').onclick = () => { close(); P.pet(a); };
  $('#aFeed').onclick = () => { close(); P.feed(a); };
  if ($('#aAdopt')) $('#aAdopt').onclick = () => { const n = $('#aName').value; close(); P.adopt(a, n); };
  if ($('#aGo')) $('#aGo').onclick = () => { close(); P.letGo(); };
  if ($('#aRename')) $('#aRename').onclick = () => { P.rename($('#aName').value); close(); toast('Name saved!'); };
}

function openNPC(n) {
  const R = n.R, line = R.lines[Math.floor(Math.random() * R.lines.length)];
  const acts = [];
  if (n.shop) acts.push(['shop', n.shop === 'realestate' ? 'Buy or sell a house' : n.shop === 'hardware' ? 'Buy building stuff' : 'Shop here']);
  if (R.act === 'checkup') acts.push(['checkup', 'Get a check-up']);
  if (R.act === 'xray') acts.push(['xray', 'Get an X-ray']);
  if (R.act === 'lesson') acts.push(['lesson', 'Learn something']);
  acts.push(['wave', 'Wave hello']);
  show(`<h2>${esc(n.name)}</h2><p><b>${esc(R.title)}</b></p><p style="font-size:1.2em">"${esc(line)}"</p>
    <div class="grid">${acts.map(([k, l]) => `<button class="card" data-a="${k}">${esc(l)}</button>`).join('')}</div>`);
  on('[data-a]', el => {
    const k = el.dataset.a; close();
    if (k === 'shop') openShop(n.shop);
    if (k === 'checkup') { A.fx(n.c.g.position); toast(`${n.name}: You are healthy and strong! Here is a sticker.`); A.G.bag.push('Brave sticker'); A.save(); }
    if (k === 'xray') toast(`${n.name}: Your bones look great! No broken bones today.`);
    if (k === 'lesson') show(`<h2>${esc(n.name)} says</h2><p style="font-size:1.25em">${esc(A.fact())}</p>`);
    if (k === 'wave') { A.doWave(); n.wave = 1.6; }
  });
}

let toastT;
export function toast(t) { const e = $('#toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => e.style.opacity = 0, 2600); }
let whereT;
export function showWhere(t) { const e = $('#where'); if (!t) { e.style.opacity = 0; return; } e.textContent = t; e.style.opacity = 1; clearTimeout(whereT); whereT = setTimeout(() => e.style.opacity = 0, 3000); }
export function refreshHUD() {
  if (!A) return;
  const c = A.G.chars[A.G.ci], j = JOBS.find(j => j.id === c.job);
  $('#who').textContent = c.name; $('#job').textContent = j ? j.n : 'No job'; $('#money').textContent = '$' + A.G.money;
  const n = A.net.peers.size;
  $('#online').textContent = A.net.online ? (n ? `${n + 1} players in town "${A.net.room}"` : `Online in town "${A.net.room}"`) : 'Playing alone';
}
export function addChatLine(m) {
  const d = document.createElement('div'); const b = document.createElement('b'); b.textContent = m.name + ': '; d.append(b, document.createTextNode(m.text));
  const log = $('#chatlog'); log.append(d); while (log.children.length > 5) log.firstChild.remove();
  setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 1000); }, 12000);
}

function show(html, side = false) { const sc = $('#sheet').scrollTop; $('#sheet').innerHTML = '<button id="close" aria-label="Close">×</button>' + html; $('#panel').style.display = 'flex'; $('#panel').classList.toggle('side', side); if (side) $('#sheet').scrollTop = sc; $('#close').onclick = close; A.setUIOpen(true); A.avatarCam(side); }
function close() { $('#panel').style.display = 'none'; A.setUIOpen(false); A.avatarCam(false); }
const on = (sel, fn) => $('#sheet').querySelectorAll(sel).forEach(el => el.onclick = () => fn(el));

const P = {
  cars() {
    const cols = [...COLORS, ...A.G.paints];
    const groups = [['Cars', TYPES.filter(t => !t.kind && !t.siren && !t.box)], ['Big and work vehicles', TYPES.filter(t => !t.kind && (t.siren || t.box))], ['Bikes and boards', TYPES.filter(t => ['bike', 'scooter', 'moto', 'hover', 'skate'].includes(t.kind))], ['On the water', TYPES.filter(t => ['boat', 'jetski'].includes(t.kind))]];
    show(`<h2>Cars</h2><p>${TYPES.length} models in ${cols.length} colours. All free! Pick a colour, then tap a vehicle to hop in.</p>
      <div>${cols.map(c => `<button class="sw${c === carColor ? ' sel' : ''}" style="background:${c}" data-c="${c}" aria-label="colour ${c}"></button>`).join('')}</div>
      ${groups.map(([g, list]) => `<h3>${g}</h3><div class="grid">${list.map(t => `<button class="card" data-t="${t.id}"><span><span class="dot" style="background:${t.fixed || carColor}"></span>${esc(t.n)}</span><small>Top speed ${t.max * 4} km/h</small></button>`).join('')}</div>`).join('')}`);
    on('[data-c]', el => { carColor = el.dataset.c; P.cars(); });
    on('[data-t]', el => { close(); A.spawnForMe(TYPES.find(t => t.id === el.dataset.t), carColor); });
  },
  houses() {
    const G = A.G, here = A.ownHouseAt();
    const card = (h, i) => { const own = G.owned.includes(i); return `<button class="card${G.house === i ? ' sel' : ''}${own ? '' : ' dim'}" data-h="${i}">${esc(h.name)}<small>${own ? (G.house === i ? 'Your home' : 'Yours') : 'For sale · $' + housePrice(h)}</small></button>`; };
    show(`<h2>Houses</h2><p>You have <b class="money">$${G.money}</b>. Buy houses at the <b>Real Estate</b> office with money from your job. Tap any house to visit it.</p>
      ${here ? `<button class="chip sel" id="bld">Build in ${esc(here.name)}</button>` : ''}
      <div class="grid">${A.houses.map(card).join('')}</div>
      <h3>Go to a place</h3><div class="grid">${A.places.map((p, i) => `<button class="card" data-g="${i}">${esc(p.n)}</button>`).join('')}</div>`);
    on('[data-h]', el => { const i = +el.dataset.h; if (G.owned.includes(i)) { G.house = i; A.save(); A.restyle(); } close(); A.teleport(A.houses[i].spawn); toast(G.owned.includes(i) ? `Welcome home to ${A.houses[i].name}!` : `${A.houses[i].name} is for sale for $${housePrice(A.houses[i])}.`); });
    on('[data-g]', el => { close(); A.teleport(A.places[+el.dataset.g].door); });
    if ($('#bld')) $('#bld').onclick = () => P.build();
  },
  realestate() {
    const G = A.G, list = A.houses.map((h, i) => [h, i]);
    show(`<h2>Real Estate</h2><p>You have <b class="money">$${G.money}</b>. Buy a house, or sell one you own for 90% of the price.</p>
      <h3>Your houses</h3>${G.owned.length ? `<div class="grid">${G.owned.map(i => `<button class="card" data-sell="${i}">${esc(A.houses[i].name)}<small>Sell for $${Math.round(housePrice(A.houses[i]) * .9)}</small></button>`).join('')}</div>` : '<p>None yet. Pick one below!</p>'}
      <h3>For sale</h3><div class="grid">${list.filter(([h, i]) => !G.owned.includes(i)).map(([h, i]) => `<button class="card${G.money < housePrice(h) ? ' dim' : ''}" data-buy="${i}">${esc(h.name)}<small>$${housePrice(h)} · ${h.floors} floor${h.floors > 1 ? 's' : ''}</small></button>`).join('')}</div>`);
    on('[data-buy]', el => { A.buyHouse(+el.dataset.buy); P.realestate(); });
    on('[data-sell]', el => { A.sellHouse(+el.dataset.sell); P.realestate(); });
  },
  hardware() {
    const G = A.G;
    show(`<h2>Hardware Store</h2><p>You have <b class="money">$${G.money}</b>. Buy furniture and building pieces, then go to your house, open <b>Houses</b> and tap <b>Build</b>.</p>
      <div class="grid">${BUILD.map(([id, n, p]) => `<button class="card${G.money < p ? ' dim' : ''}" data-b="${id}">${esc(n)}<small>$${p}${G.build[id] ? ' · you have ' + G.build[id] : ''}</small></button>`).join('')}</div>`);
    on('[data-b]', el => { const it = BUILD.find(b => b[0] === el.dataset.b); if (G.money < it[2]) return toast(`You need $${it[2] - G.money} more`); G.money -= it[2]; G.build[it[0]] = (G.build[it[0]] || 0) + 1; A.save(); refreshHUD(); toast(`You bought a ${it[1].toLowerCase()}!`); P.hardware(); });
  },
  build() {
    const G = A.G, have = BUILD.filter(b => G.build[b[0]] > 0), near = A.placedNear();
    show(`<h2>Build</h2><p>Stand where you want it and face that way, then tap an item to put it down in front of you.</p>
      ${have.length ? `<div class="grid">${have.map(([id, n]) => `<button class="card" data-pl="${id}">${esc(n)}<small>You have ${G.build[id]}</small></button>`).join('')}</div>` : '<p>You have nothing to build yet. Buy things at the <b>Hardware Store</b>.</p>'}
      ${near.length ? `<h3>Pick up</h3><div class="grid">${near.map((o, i) => `<button class="card" data-pu="${i}">${esc(BUILD.find(b => b[0] === o.rec.id)[1])}<small>Put it back in your list</small></button>`).join('')}</div>` : ''}`);
    on('[data-pl]', el => { close(); A.placeItem(el.dataset.pl); });
    on('[data-pu]', el => { A.pickUp(near[+el.dataset.pu]); P.build(); });
  },
  avatar(tab) {
    const G = A.G, c = G.chars[G.ci];
    const sw = (arr, key) => arr.map((col, i) => `<button class="sw${c[key] === i ? ' sel' : ''}" style="background:${col}" data-k="${key}" data-i="${i}" aria-label="${key} ${i + 1}"></button>`).join('');
    const chips = (arr, key) => `<div class="chips">${arr.map((n, i) => `<button class="chip${(c[key] || 0) === i ? ' sel' : ''}" data-k="${key}" data-i="${i}">${n}</button>`).join('')}</div>`;
    show(`<h2>Avatar</h2><p>You have 5 characters. Switch any time, and dress them however you like.</p>
      <div class="grid">${G.chars.map((o, i) => `<button class="card${i === G.ci ? ' sel' : ''}" data-ch="${i}">${esc(o.name)}<small>${o.job ? esc(JOBS.find(j => j.id === o.job)?.n) : 'No job'}</small></button>`).join('')}</div>
      <h3>Name</h3><input id="nm" maxlength="16" value="${esc(c.name)}" style="padding:10px 14px;border-radius:12px;border:2px solid #ddd;width:100%;max-width:300px">
      <h3>Size</h3><div class="chips">${['Grown-up', 'Kid', 'Baby'].map((n, i) => `<button class="chip${(c.small ? 2 : c.kid ? 1 : 0) === i ? ' sel' : ''}" data-size="${i}">${n}</button>`).join('')}</div>
      <h3>Skin</h3>${sw(SKIN, 'skin')}
      <h3>Hair</h3>${chips(HAIRSTYLES, 'style')}<div style="margin-top:6px">${sw(HAIR, 'hair')}</div>
      <h3>Clothes</h3>${chips(OUTFITS, 'outfit')}
      <h3>Top</h3>${sw(CLOTH, 'shirt')}<h3>Bottoms</h3>${sw(CLOTH, 'pants')}<h3>Shoes</h3>${sw(CLOTH, 'shoes')}
      <h3>Face</h3><div class="chips"><button class="chip${c.girl ? ' sel' : ''}" data-girl="1">Long lashes</button><button class="chip${!c.girl ? ' sel' : ''}" data-girl="0">Short lashes</button></div>
      ${G.bag.length ? `<h3>My bag</h3><p>${G.bag.map(esc).join(', ')}</p>` : ''}`, true);
    on('[data-ch]', el => { G.ci = +el.dataset.ch; A.restyle(); P.avatar(); });
    on('[data-k]', el => { c[el.dataset.k] = +el.dataset.i; A.restyle(); P.avatar(); });
    on('[data-size]', el => { const i = +el.dataset.size; c.small = i === 2 ? 1 : 0; c.kid = i === 1 ? 1 : 0; A.restyle(); P.avatar(); });
    on('[data-girl]', el => { c.girl = +el.dataset.girl; A.restyle(); P.avatar(); });
    $('#nm').oninput = e => { c.name = e.target.value.trim() || 'Me'; refreshHUD(); };
    $('#nm').onchange = () => A.restyle();
  },
  jobs() {
    const c = A.G.chars[A.G.ci];
    show(`<h2>Jobs</h2><p>Pick a job and you go straight to work in your uniform. Each job gives you real tasks, like saving a swimmer or catching a thief. Follow the yellow star and finish a task to get paid. Tap the task box to swap it for another one.</p>
      <div class="grid">${JOBS.map(j => `<button class="card${c.job === j.id ? ' sel' : ''}" data-j="${j.id}"><span><span class="dot" style="background:${j.coat}"></span>${esc(j.n)}</span><small>at the ${esc(j.at)}</small></button>`).join('')}
      <button class="card" data-j="">Quit my job<small>Back to free time</small></button></div>
      ${c.job && JOBS.find(j => j.id === c.job)?.car ? `<h3>Work vehicle</h3><button class="card buy" id="wcar">Get my ${esc(TYPES.find(t => t.id === JOBS.find(j => j.id === c.job).car).n)}</button>` : ''}`);
    on('[data-j]', el => {
      c.job = el.dataset.j || null; A.restyle(); close();
      const j = JOBS.find(j => j.id === c.job);
      if (j) { const p = A.places.find(p => p.n === j.at); if (p) A.teleport(p.door); toast(`You are now a ${j.n}!`); }
    });
    const w = $('#wcar'); if (w) w.onclick = () => { const j = JOBS.find(j => j.id === c.job); close(); A.spawnForMe(TYPES.find(t => t.id === j.car), '#ffffff'); };
  },
  chat() {
    close(); $('#chatbar').hidden = false; A.setUIOpen(true); setTimeout(() => $('#chatin').focus(), 30);
  },
  settings() {
    const G = A.G, peers = [...A.net.peers.values()].filter(p => p.info.name);
    const link = location.origin + location.pathname + '#' + A.net.room;
    const hh = h => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`;
    show(`<h2>Settings</h2>
      <h3>Time of day <span id="tShow" style="font-weight:500">${hh(G.hour)}</span></h3>
      <input id="tSlide" type="range" min="0" max="23.99" step="0.25" value="${G.hour}" style="width:100%;accent-color:#7a4cff">
      <div class="chips">${[['Morning', 7], ['Midday', 12], ['Sunset', 18], ['Night', 22]].map(([n, h]) => `<button class="chip" data-h="${h}">${n}</button>`).join('')}</div>
      <p>How fast time goes:</p><div class="chips">${[['normal', '30 min day, 30 min night'], ['fast', '5 min day, 5 min night'], ['stop', 'Stop the clock']].map(([k, n]) => `<button class="chip${G.timeSpeed === k ? ' sel' : ''}" data-ts="${k}">${n}</button>`).join('')}</div>
      <h3>Inside view</h3><div class="chips"><button class="chip${G.fpv ? ' sel' : ''}" data-fp="1">Through my eyes (first person)</button><button class="chip${G.fpv ? '' : ' sel'}" data-fp="0">From above</button></div>
      <h3>Players in town</h3><p>${esc(A.myName())} (you)${peers.map(p => ', ' + esc(p.info.name)).join('')}</p>
      <h3>Play with friends</h3><p>${A.net.online ? `Your town code is <b>${esc(A.net.room)}</b>. Friends type it on the start screen, or open this link:<br><code style="user-select:text;-webkit-user-select:text;word-break:break-all">${esc(link)}</code>` : 'You are playing offline right now. Reload the game to try to connect again.'}</p>
      ${A.net.online ? '<button class="chip" id="copy">Copy invite link</button>' : ''}
      <h3>Graphics</h3><div class="chips"><button class="chip${G.quality === 'high' ? ' sel' : ''}" data-q="high">Sharp (strong devices)</button><button class="chip${G.quality === 'low' ? ' sel' : ''}" data-q="low">Smooth</button><button class="chip${G.quality === 'fast' ? ' sel' : ''}" data-q="fast">Fastest (older phones)</button></div><h3>Battery saver</h3><div class="chips"><button class="chip${G.battery ? ' sel' : ''}" data-bat="1">On (longer battery)</button><button class="chip${!G.battery ? ' sel' : ''}" data-bat="0">Off (smoothest)</button></div>
      <p style="font-size:13px;opacity:.75">${G.qPicked ? 'You picked this yourself.' : 'The game picks this by itself if your phone is slow.'}</p>
      <h3>Start over</h3><button class="chip" id="reset">Reset characters and money</button>`);
    on('[data-bat]', el => { G.battery = el.dataset.bat === '1'; A.save(); P.settings(); });
    on('[data-q]', el => { G.quality = el.dataset.q; G.qPicked = true; A.save(); A.applyQuality(); P.settings(); });
    $('#tSlide').oninput = e => { G.hour = +e.target.value; $('#tShow').textContent = hh(G.hour); A.save(); };
    on('[data-h]', el => { G.hour = +el.dataset.h; A.save(); P.settings(); });
    on('[data-fp]', el => { G.fpv = el.dataset.fp === '1'; A.save(); P.settings(); });
    on('[data-ts]', el => { G.timeSpeed = el.dataset.ts; A.save(); P.settings(); });
    const cp = $('#copy'); if (cp) cp.onclick = () => navigator.clipboard.writeText(link).then(() => toast('Link copied!'), () => toast('Copy the link above'));
    $('#reset').onclick = () => { G.chars = DEFAULT_CHARS.map(c => ({ ...c })); G.ci = 0; G.money = 500; G.bag = []; G.paints = []; G.house = null; A.save(); A.restyle(); close(); toast('Fresh start!'); };
  },
};

function openShop(id) {
  if (id === 'realestate') return P.realestate();
  if (id === 'hardware') return P.hardware();
  const s = SHOPS[id], G = A.G;
  show(`<h2>${esc(s.n)}</h2><p>You have <b>$${G.money}</b> play money. ${id === 'cars' ? 'All cars are free, but here you can buy special paint colours for them.' : 'Get a job to earn more!'}</p>
    <div class="grid">${s.items.map((it, i) => `<button class="card buy" data-i="${i}">${it[2] ? `<span><span class="dot" style="background:${it[2]}"></span>${esc(it[0])}</span>` : esc(it[0])}<small>$${it[1]}${it[2] && G.paints.includes(it[2]) ? ' · owned' : ''}</small></button>`).join('')}</div>`);
  on('[data-i]', el => {
    const it = s.items[+el.dataset.i];
    if (it[2] && G.paints.includes(it[2])) return toast('You already have this paint');
    if (G.money < it[1]) return toast('Not enough play money yet');
    G.money -= it[1];
    if (it[2]) { G.paints.push(it[2]); toast(`${it[0]} unlocked! Find it in Cars.`); } else { G.bag.push(it[0]); toast(`You bought ${it[0]}!`); }
    A.save(); refreshHUD(); openShop(id);
  });
}
