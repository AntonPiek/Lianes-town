// Multiplayer over Supabase Realtime (broadcast + presence). No database tables needed.
// The URL and publishable key below are meant to be public: they only allow realtime messages.
const SUPABASE_URL = 'https://ijesdwkjeddqfendieih.supabase.co';
const SUPABASE_KEY = 'sb_publishable_kP39MhZ7qSGtxC7ZC88-WQ_VLNEkYAK';

export const net = { online: false, id: Math.random().toString(36).slice(2, 10), room: 'main', peers: new Map(), onChat: null, onPeers: null, onStatus: null };

let sb = null, channel = null, lastSend = 0, lastState = '', getMe = null, joining = false, retryT = 0;

function setOnline(v) { if (net.online !== v) { net.online = v; net.onStatus && net.onStatus(v); } }

// join the town's channel; if the connection drops (phone locked, bad signal), join again by itself
async function join() {
  if (joining) return net.online; joining = true;
  try {
    if (channel) { try { await sb.removeChannel(channel); } catch (e) { } channel = null; }
    const ch = sb.channel('lianes-town:' + net.room, { config: { presence: { key: net.id }, broadcast: { self: false } } });
    ch.on('broadcast', { event: 'p' }, ({ payload }) => {
      const p = peer(payload.id); const isNew = !p.t; Object.assign(p.state, payload); p.t = performance.now();
      if (isNew) net.onPeers && net.onPeers(); // show players as soon as we hear from them
    });
    ch.on('broadcast', { event: 'c' }, ({ payload }) => net.onChat && net.onChat(payload));
    ch.on('broadcast', { event: 'hi' }, () => { lastState = ''; track(); }); // a new player asked everyone to say hello
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState();
      for (const [key, metas] of Object.entries(st)) { if (key !== net.id) peer(key).info = metas[metas.length - 1]; }
      net.onPeers && net.onPeers();
    });
    ch.on('presence', { event: 'leave' }, ({ key }) => { const p = net.peers.get(key); if (p && !ch.presenceState()[key]) { p.gone = true; net.onPeers && net.onPeers(); } });
    channel = ch;
    await new Promise((res, rej) => {
      const to = setTimeout(() => rej(new Error('timeout')), 12000);
      ch.subscribe(async s => {
        if (ch !== channel) return;
        if (s === 'SUBSCRIBED') {
          clearTimeout(to); setOnline(true); await track(); lastState = '';
          ch.send({ type: 'broadcast', event: 'hi', payload: { id: net.id } }); res();
        } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { clearTimeout(to); setOnline(false); rej(new Error(s)); scheduleRetry(); }
      });
    });
  } catch (e) { console.warn('multiplayer off:', e.message); setOnline(false); scheduleRetry(); }
  joining = false; return net.online;
}
function scheduleRetry() { clearTimeout(retryT); retryT = setTimeout(() => { if (!net.online) join(); }, 5000); }
async function track() { if (channel && getMe) try { await channel.track(getMe()); } catch (e) { } }

export async function connect(room, me) {
  net.room = room; getMe = me;
  try {
    const { createClient } = await import('@supabase/supabase-js');
    sb = createClient(SUPABASE_URL, SUPABASE_KEY, { realtime: { params: { eventsPerSecond: 20 } } });
  } catch (e) { console.warn('multiplayer off:', e.message); return false; }
  // drop players we have not heard from for a while, and check our own connection
  setInterval(() => {
    const now = performance.now(); let changed = false;
    for (const p of net.peers.values()) if (p.t && now - p.t > 15000 && !(channel && channel.presenceState()[p.id])) { p.gone = true; changed = true; }
    if (changed && net.onPeers) net.onPeers();
    if (channel && channel.state !== 'joined' && !joining) { setOnline(false); join(); }
    else track(); // keeps our name and look fresh for everyone
  }, 10000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && channel && channel.state !== 'joined') join(); });
  return join();
}
function peer(id) {
  if (!net.peers.has(id)) net.peers.set(id, { id, state: {}, info: {}, t: 0 });
  const p = net.peers.get(id); p.gone = false; return p;
}
// called every frame; sends ~10 times a second, and only when something changed
export function sendState(s) {
  if (!net.online || !channel || channel.state !== 'joined') return;
  const now = performance.now();
  const key = JSON.stringify(s);
  if (now - lastSend < 100 || (key === lastState && now - lastSend < 2000)) return;
  lastSend = now; lastState = key;
  channel.send({ type: 'broadcast', event: 'p', payload: { id: net.id, ...s } });
}
export function updateInfo(info) { if (net.online) track(); }
export function sendChat(name, text) {
  const msg = { id: net.id, name, text: String(text).slice(0, 120) };
  if (net.online && channel) channel.send({ type: 'broadcast', event: 'c', payload: msg });
  return msg;
}
