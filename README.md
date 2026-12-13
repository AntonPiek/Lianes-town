# Liane's Town

A town-life game for phones and computers. Play it in the browser: walk, drive, swim, work at jobs, buy houses and furniture, and play with friends.

- Static files only: no build step. Open `index.html` through any web server.
- Hosted with GitHub Pages.
- Multiplayer: Supabase Realtime (`js/net.js`).
- Voice chat: LiveKit, with tokens from the Supabase Edge Function in `supabase/functions/livekit-token`. It needs the secrets `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`.
