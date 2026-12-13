// Multiplayer over Supabase Realtime (broadcast + presence). No database tables needed.
// The URL and publishable key below are meant to be public: they only allow realtime messages.
const SUPABASE_URL = 'https://ijesdwkjeddqfendieih.supabase.co';
const SUPABASE_KEY = 'sb_publishable_kP39MhZ7qSGtxC7ZC88-WQ_VLNEkYAK';

export const net = { online: false, id: Math.random().toString(36).slice(2, 10), room: 'main', peers: new Map(), onChat: null, onPeers: null };

let channel = null, lastSend = 0, lastState = '';

export async function connect(room, me) {
  net.room = room;
  try {
    const { createClient } = await import('@supabase/supabase-js');
    const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { realtime: { params: { eventsPerSecond: 20 } } });
    channel = sb.channel('lianes-town:' + room, { config: { presence: { key: net.id }, broadcast: { self: false } } });
    channel.on('broadcast', { event: 'p' }, ({ payload }) => {
      const p = peer(payload.id); Object.assign(p.state, payload); p.t = performance.now();
    });
    channel.on('broadcast', { event: 'c' }, ({ payload }) => net.onChat && net.onChat(payload));
    channel.on('presence', { event: 'sync' }, () => {
      const st = channel.presenceState(), seen = new Set();
      for (const [key, metas] of Object.entries(st)) {
        if (key === net.id) continue; seen.add(key);
        const p = peer(key); p.info = metas[metas.length - 1];
      }
      for (const k of [...net.peers.keys()]) if (!seen.has(k)) { const p = net.peers.get(k); p.gone = true; }
      net.onPeers && net.onPeers();
    });
    await new Promise((res, rej) => {
      const to = setTimeout(() => rej(new Error('timeout')), 12000);
      channel.subscribe(async s => {
        if (s === 'SUBSCRIBED') { clearTimeout(to); net.online = true; await channel.track(me()); res(); }
        else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { clearTimeout(to); rej(new Error(s)); }
      });
    });
  } catch (e) { console.warn('multiplayer off:', e.message); net.online = false; }
  return net.online;
}
function peer(id) {
  if (!net.peers.has(id)) net.peers.set(id, { id, state: {}, info: {}, t: 0 });
  const p = net.peers.get(id); p.gone = false; return p;
}
// called every frame; sends ~10 times a second, and only when something changed
export function sendState(s) {
  if (!net.online) return;
  const now = performance.now();
  const key = JSON.stringify(s);
  if (now - lastSend < 100 || (key === lastState && now - lastSend < 2000)) return;
  lastSend = now; lastState = key;
  channel.send({ type: 'broadcast', event: 'p', payload: { id: net.id, ...s } });
}
export function updateInfo(info) { if (net.online) channel.track(info); }
export function sendChat(name, text) {
  const msg = { id: net.id, name, text: String(text).slice(0, 120) };
  if (net.online) channel.send({ type: 'broadcast', event: 'c', payload: msg });
  return msg;
}
