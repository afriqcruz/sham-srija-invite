# Srija & Sham Wedding Invitation

A bilingual (English + Tamil) Christian wedding invitation with a private guest dashboard:

**J. Srija Peeris ♡ G. Sham Rayen** — Wednesday, 6 January 2027.

## Run locally

```powershell
cd "C:\Users\afraa\Downloads\Sham&Srija-E.invite"
node server.js
```

- Invitation: <http://localhost:3000>
- Dashboard: <http://localhost:3000/dashboard>
- Local dashboard password: `Sham&Srija-2027` (in `admin-config.json`)

No build step is needed locally. Verify with `node --check server.js`,
`node --check public/app.js`, `node --check public/dashboard.js`, `node --check api/index.js`.

## Files

```text
public/
  index.html / style.css / app.js   Invitation pages, theme and behaviour
  dashboard.html/css/js             Password-protected dashboard UI
  images/                           Photographs and floral sprig
  audio/bg-audio.weba               Background music
api/index.js                        All dashboard APIs as one Vercel Function
vercel.json                         Vercel output folder, rewrites and cache headers
server.js                           Local Node server (static files + APIs)
package.json                        @vercel/blob dependency for persistent storage
admin-config.json                   Local password + session secret (never published)
data/events.jsonl                   Local event log (created at runtime, never published)
```

## Languages

`en` (English) and `ta` (தமிழ்). Both dictionaries live in `I18N` in `public/app.js` and fill the
`<x-t data-k>` slots. Force a language with `?lang=ta`; personalise a greeting with
`?to=Ravi%20Uncle%20%26%20Family`.

## Guest dashboard

Sign in at `/dashboard`. Add guests to generate personal links like
`/?to=Ravi%20Uncle%20%26%20Family`, then copy and send them on WhatsApp. The dashboard is
password-protected and shows only visit data: invited guests, site visits, opened invitations,
date reveals, a 7-day visit chart, recent activity, a guest table and CSV export. Reply and
headcount data are no longer collected or shown.

Guests never log in. The invitation records visits, invitation opens and date reveals. There is
deliberately **no link to the dashboard from the invitation**.

Locally, data is stored in `data/events.jsonl` with hashed IPs. On Vercel it is stored in a
private **Vercel Blob** store, which survives redeploys. Five wrong passwords trigger a 10-minute
lockout.

## Deploy to Vercel

1. Push this folder to GitHub (`afriqcruz/sham-srija-invite`).
2. In Vercel → **Add New → Project**, import that repository. Vercel reads `vercel.json`:
   publish folder `public`, one function at `api/index.js`.
3. Create a **private Blob store**: Vercel dashboard → **Storage → Blob → Create Store**, then
   **Connect to Project**. Vercel adds `BLOB_STORE_ID` and a rotating OIDC token automatically.
4. Add environment variables under **Project Settings → Environment Variables**:
   - `DASH_PASSWORD` = `Sham&Srija-2027`
   - `DASH_SECRET` = a long random string (recommended; optional)
5. Deploy. Invitation: `https://<project>.vercel.app`; dashboard: `https://<project>.vercel.app/dashboard`.

The function refuses login until `DASH_PASSWORD` is set, so the dashboard can never be left with
a default password in production. `admin-config.json` and `data/events.jsonl` stay outside
`public/` and are not uploaded. Vercel Blob is free within the Hobby limits, which this tiny
JSON log will never approach.

## Still to confirm before the big day

1. Exact Google Maps share links for both venues (search links are in place for now).
2. Real event end times — the calendar links currently use 1 hour for Mass and 2 hours for the Reception.
3. Change the dashboard password if you want a different one (update both `admin-config.json`
   locally and `DASH_PASSWORD` on Vercel).

## Design notes

- Palette: ivory `#FDFBF6`, beige `#F3EADA`, deep warm brown `#3E3428`, champagne gold
  `#C2A266` / `#B08D57`.
- `images/floral-sprig.svg` adds the subtle repeated flourishes; butterflies appear on the cover
  and scratch reveal.
- The `SS` monogram uses **Great Vibes**.
