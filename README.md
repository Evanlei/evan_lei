# Evan Lei — Portfolio

A personal site on a koi pond. The page sits over a painted pond seen from above that moves live: the cursor pushes waves through the water, koi swim under the cards, and maple leaves fall from the banks. Scrolling moves down the pond at half speed.

Built with Next.js (App Router), TypeScript, and plain CSS. Deployed on Vercel. The name, headings, nav, and buttons use Gochi Hand; body text uses Nunito.

## What's in the pond

- **Art:** the pond (day and night), koi and plants are AI-generated paintings in [`public/pond/`](public/pond/), loaded by [`lib/pond/art.ts`](lib/pond/art.ts). Until they load, a code-drawn pond shows.
- **Water:** a WebGL shader draws the painted pond at half resolution, bent by a slow flowing wobble and a wave simulation that the cursor, clicks, swimming koi and falling leaves push into, with drifting caustics, sliding shadows and light on the wave crests. See [`lib/pond/water.ts`](lib/pond/water.ts).
- **Koi:** each painted koi is cut into strips that follow a bending spine, so it swims. They wander, come over to look at the cursor, and scatter when you scroll hard. Click the water to drop food and they race for it. See [`lib/pond/koi.ts`](lib/pond/koi.ts).
- **Garden:** lily pads with lotus flowers, petals, maple leaves that fall and land with a ripple, and a dragonfly that darts around by day. See [`lib/pond/garden.ts`](lib/pond/garden.ts).
- **The light follows New York time:** dawn, day, dusk, or night. At night the water goes dark and floating lanterns and fireflies come out. Preview one with `?sky=night` (or `dawn`, `day`, `dusk`).
- **Light on the machine:** shapes are painted once into sprites, shadows are blurred by CSS instead of per frame, and drawing stops while the tab is hidden.
- **Reduced motion:** the pond holds still.
- **Spotify:** a note in the corner shows what's playing (or the last track played).

## Editing content

All text, links, dates, and images live in [`lib/content.ts`](lib/content.ts). Project images go in `public/images/`.

## Run it locally

Requires Node.js 20.9 or newer.

```sh
npm install
npm run dev
```

Then open http://localhost:3000. `npm run build` makes a production build; `npm run typecheck` checks types.

## Spotify setup

The note stays hidden until these environment variables are set (locally in `.env.local`, and in Vercel → Project → Settings → Environment Variables). See [`.env.example`](.env.example).

1. Create an app at https://developer.spotify.com/dashboard and add a redirect URI (for example `http://127.0.0.1:3000/callback`).
2. Copy the **Client ID** and **Client Secret** into `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`.
3. Get a refresh token with the scopes `user-read-currently-playing user-read-recently-played`. Open this URL in your browser, sign in, and copy the `code` from the address you land on:
   `https://accounts.spotify.com/authorize?client_id=YOUR_CLIENT_ID&response_type=code&redirect_uri=http%3A%2F%2F127.0.0.1%3A3000%2Fcallback&scope=user-read-currently-playing%20user-read-recently-played`
4. Exchange the code for tokens and put the `refresh_token` into `SPOTIFY_REFRESH_TOKEN`:
   ```sh
   curl -X POST https://accounts.spotify.com/api/token \
     -u "YOUR_CLIENT_ID:YOUR_CLIENT_SECRET" \
     -d grant_type=authorization_code -d code=THE_CODE \
     -d redirect_uri=http://127.0.0.1:3000/callback
   ```

The token is only used on the server, in [`app/api/spotify/now-playing`](app/api/spotify/now-playing/route.ts).

## Analytics

Uses Vercel Web Analytics. Turn it on in the Vercel project's **Analytics** tab; it does nothing locally.

## Files

- `app/page.tsx` — the page: nav, intro, experience, projects, contact
- `app/globals.css` — all styles
- `components/Pond.tsx`, `lib/pond/` — the pond background (water, koi, garden, draw loop and input)
- `lib/sky.ts`, `components/NycClock.tsx` — New York time of day
- `components/NowPlaying.tsx` — the Spotify note
- `lib/content.ts` — everything a visitor reads
- `lib/spotify.ts`, `app/api/spotify/now-playing/route.ts` — now playing
- `app/opengraph-image.tsx` — the link-preview image
- `app/not-found.tsx` — the 404 page
