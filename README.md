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
netlify/functions/api.js            Same APIs running as one Netlify Function
netlify.toml                        Netlify publish/functions/redirect config
package.json                        @netlify/blobs dependency for Netlify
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
**Dashboard** button sits below the language selector. It opens a dialog asking for the password
and your email, then sends a one-time code from your Gmail to your Gmail. Entering the correct
code sets the signed cookie and opens `/dashboard` in the same tab. No password or code is stored
in the frontend.

Locally the code is printed to the server terminal instead of being emailed. On Netlify it is
sent through Gmail SMTP and stored only as a short-lived hash in Netlify Blobs. Codes expire in
5 minutes; five wrong attempts trigger a 10-minute lockout.

## Deploy to Netlify

1. Create a GitHub repository from this folder (the `public/` folder is what Netlify publishes).
2. In Netlify → **Add new site** → **Import an existing project**, choose that repository.
3. Netlify reads `netlify.toml` automatically: publish = `public`, functions = `netlify/functions`.
4. Go to **Environment variables** and add:
   - `DASH_PASSWORD` = `Sham&Srija-2027`
   - `DASH_SECRET` = a long random string (recommended; optional)
   - `ADMIN_EMAIL` = `afriqcruz03@gmail.com`
   - `GMAIL_USER` = `afriqcruz03@gmail.com`
   - `GMAIL_APP_PASSWORD` = a 16-character Google App Password (enable Google 2-Step
     Verification, then generate an App Password for Mail). Never paste this into a file or chat.
5. Click **Deploy site**. Your invitation will be at `https://<site>.netlify.app` and the private
   dashboard at `https://<site>.netlify.app/dashboard`.

Important: the Netlify function refuses to send a code until `DASH_PASSWORD`, `GMAIL_USER` and
`GMAIL_APP_PASSWORD` are set, so the dashboard can never fall back to password-only login.
`admin-config.json` and `data/events.jsonl` stay outside `public/` and are not uploaded.

Alternative without GitHub: install the Netlify CLI (`npm install -g netlify-cli`), run
`npm install` in this folder, then `netlify deploy --prod`.

## Still to confirm before the big day

1. Exact Google Maps share links for both venues (search links are in place for now).
2. Real event end times — the calendar links currently use 1 hour for Mass and 2 hours for the Reception.
3. Change the dashboard password if you want a different one (update both `admin-config.json`
   locally and `DASH_PASSWORD` on Netlify).

## Design notes

- Palette: ivory `#FDFBF6`, beige `#F3EADA`, deep warm brown `#3E3428`, champagne gold
  `#C2A266` / `#B08D57`.
- `images/floral-sprig.svg` adds the subtle repeated flourishes; butterflies appear on the cover,
  scratch reveal.
- The `SS` monogram uses **Great Vibes**.
