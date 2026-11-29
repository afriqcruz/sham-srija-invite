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
`node --check public/app.js`, `node --check public/dashboard.js`.

## Files

```text
public/
  index.html / style.css / app.js   Invitation pages, theme and behaviour
  dashboard.html/css/js             Password-protected dashboard UI
  images/                           Photographs and floral sprig
  audio/bg-audio.weba               Background music
server.js                           Local Node server (static files + APIs)
api/index.js                        Same APIs as one Vercel Serverless Function
vercel.json                         Vercel output folder, rewrites and headers
netlify/functions/api.js            Legacy Netlify version (ignored by Vercel)
netlify.toml                        Legacy Netlify config (ignored by Vercel)
package.json                        @vercel/blob and legacy @netlify/blobs dependencies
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

Guests never log in. The invitation records visits, invitation opens and date reveals. A small
**Dashboard** button sits below the language selector on the invitation. It opens a password
dialog; only the correct password calls `/api/login` and opens `/dashboard` in the same tab. The
password is never stored in the frontend code, and guests cannot see any counts.

Locally, data is stored in `data/events.jsonl` with hashed IPs. On Vercel it is stored in a
private Vercel Blob store, which survives redeploys. Five wrong passwords trigger a 10-minute
lockout.

## Deploy to Vercel

1. Push this folder to GitHub.
2. In Vercel → **Add New → Project** → import the repository.
3. Vercel reads `vercel.json` automatically: `public/` is the static site, `api/index.js` is the
   single API function. No build command is needed.
4. Create a Blob store: **Storage → Blob → Create a store**, then connect it to the project. This
   adds `BLOB_READ_WRITE_TOKEN` automatically.
5. In **Project Settings → Environment Variables** add:
   - `DASH_PASSWORD` = `Sham&Srija-2027`
   - `DASH_SECRET` = a long random string (recommended; optional)
6. Click **Deploy**. The invitation will be at `https://<project>.vercel.app` and the private
   dashboard at `https://<project>.vercel.app/dashboard`.

Important: the Vercel function refuses login until `DASH_PASSWORD` is set, so the dashboard can
never be left with an old default password in production. Guest data is private; only the signed
admin cookie can read it. `admin-config.json`, `data/events.jsonl`, `.env` and `.vercel/` are not
uploaded. If `BLOB_READ_WRITE_TOKEN` is missing, login still works but visit data is not saved.

## Still to confirm before the big day

1. Exact Google Maps share links for both venues (search links are in place for now).
2. Real event end times — the calendar links currently use 1 hour for Mass and 2 hours for the Reception.
3. Change the dashboard password if you want a different one (update both `admin-config.json`
   locally and `DASH_PASSWORD` on Vercel).

## Design notes

- Palette: ivory `#FDFBF6`, beige `#F3EADA`, deep warm brown `#3E3428`, champagne gold
  `#C2A266` / `#B08D57`.
- `images/floral-sprig.svg` adds the subtle repeated flourishes; butterflies appear on the cover,
  scratch reveal.
- The `SS` monogram uses **Great Vibes**.
