// Proximity voice chat with LiveKit. You hear players near you; the further away they are,
// the quieter they get, and past 30 m you can't hear them. Tokens come from a Supabase Edge Function.
const TOKEN_URL = 'https://ijesdwkjeddqfendieih.supabase.co/functions/v1/livekit-token';
const NEAR = 4, FAR = 30;

export const voice = { on: false, mic: false, busy: false, room: null, speaking: new Set(), error: '' };
const audios = new Map(); // player id -> <audio>

export async function joinVoice(townCode, myId, myName) {
  if (voice.on || voice.busy) return voice.on;
  voice.busy = true; voice.error = '';
  try {
    const r = await fetch(TOKEN_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ room: townCode, id: myId, name: myName }) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || 'no token');
    const LK = await import('livekit-client');
    const room = new LK.Room({ adaptiveStream: true, dynacast: true, audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    room.on(LK.RoomEvent.TrackSubscribed, (track, pub, p) => {
      if (track.kind !== 'audio') return;
      const el = track.attach(); el.volume = 0; document.body.appendChild(el); audios.set(p.identity, el);
    });
    room.on(LK.RoomEvent.TrackUnsubscribed, (track, pub, p) => { track.detach().forEach(e => e.remove()); audios.delete(p.identity); });
    room.on(LK.RoomEvent.ActiveSpeakersChanged, list => { voice.speaking = new Set(list.map(p => p.identity)); });
    room.on(LK.RoomEvent.Disconnected, () => { voice.on = voice.mic = false; audios.forEach(e => e.remove()); audios.clear(); });
    await room.connect(j.url, j.token);
    await room.startAudio();
    voice.room = room; voice.on = true;
  } catch (e) { voice.error = e.message; console.warn('voice off:', e.message); }
  voice.busy = false; return voice.on;
}
export async function setMic(on) {
  if (!voice.room) return false;
  try { await voice.room.localParticipant.setMicrophoneEnabled(on); voice.mic = on; }
  catch (e) { voice.error = 'Microphone blocked'; voice.mic = false; }
  return voice.mic;
}
export function leaveVoice() { if (voice.room) voice.room.disconnect(); voice.room = null; voice.on = voice.mic = false; }

// every frame: set each player's volume by how far away they are
export function updateVoice(me, players) {
  if (!voice.on) return;
  for (const [id, el] of audios) {
    const p = players.get(id);
    if (!p) { el.volume = 0; continue; }
    const d = Math.hypot(p.x - me.x, p.z - me.z, (p.y - me.y) * 2);
    el.volume = d <= NEAR ? 1 : d >= FAR ? 0 : Math.pow(1 - (d - NEAR) / (FAR - NEAR), 1.6);
  }
}
