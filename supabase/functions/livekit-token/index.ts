// Gives a player a LiveKit voice token for their town. Players can only talk and listen in
// rooms named "lianes-town-<town code>", and can only send audio.
import { AccessToken, TrackSource } from 'npm:livekit-server-sdk@2.9.7';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const key = Deno.env.get('LIVEKIT_API_KEY'), secret = Deno.env.get('LIVEKIT_API_SECRET'), url = Deno.env.get('LIVEKIT_URL');
  if (!key || !secret || !url) return json({ error: 'Voice is not set up yet' }, 503);
  let body: { room?: string; id?: string; name?: string };
  try { body = await req.json(); } catch { return json({ error: 'bad request' }, 400); }
  const room = String(body.room || '').toLowerCase();
  const id = String(body.id || '');
  if (!/^[a-z0-9-]{1,20}$/.test(room) || !/^[a-z0-9]{4,16}$/.test(id)) return json({ error: 'bad room or id' }, 400);
  const at = new AccessToken(key, secret, { identity: id, name: String(body.name || 'Player').slice(0, 24), ttl: '4h' });
  at.addGrant({ room: 'lianes-town-' + room, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: false, canPublishSources: [TrackSource.MICROPHONE] });
  return json({ token: await at.toJwt(), url });
});
