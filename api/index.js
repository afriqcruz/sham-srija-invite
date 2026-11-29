const crypto = require('crypto');
const { get, put } = require('@vercel/blob');

/* Vercel deployment of the wedding dashboard.
   Create a private Blob store and connect it to the Vercel project.
   Guest data lives in Vercel Blob, so it survives redeploys. */

const PASSWORD = process.env.DASH_PASSWORD || '';
const SECRET = process.env.DASH_SECRET || (PASSWORD ? crypto.createHash('sha256').update(PASSWORD).digest('hex') : '');
const EVENTS_PATH = 'sham-srija/events.json';
const FAILS_PATH = 'sham-srija/login-fails.json';

/* ---------- small helpers ---------- */
function header(req, name) { return (req.headers && req.headers[name.toLowerCase()]) || ''; }
function norm(s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').slice(0, 60); }
function keyOf(s) { return norm(s).toLowerCase(); }
function hashIp(ip) { return crypto.createHash('sha256').update(String(ip || '') + '|' + SECRET).digest('hex').slice(0, 16); }
function clientIp(req) {
  const f = header(req, 'x-forwarded-for');
  return f ? f.split(',')[0].trim() : header(req, 'x-real-ip');
}
function proto(req) { return (header(req, 'x-forwarded-proto') || 'https').split(',')[0].trim(); }
function baseUrl(req) { return proto(req) + '://' + (header(req, 'host') || 'localhost'); }
function secure(req) { return proto(req) === 'https' ? '; Secure' : ''; }
function parseBody(req) {
  try { return (req.body && typeof req.body === 'object') ? req.body : {}; }
  catch (e) { return {}; }
}
function isoDate(ts) {
  const d = new Date(ts), p = n => (n < 10 ? '0' : '') + n;
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function cell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }

/* ---------- signed session cookie ---------- */
function b64url(s) { return Buffer.from(s).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
function unb64url(s) { return Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'); }
function sign(exp) {
  return crypto.createHmac('sha256', SECRET).update(String(exp)).digest('base64')
    .replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function makeToken() { const exp = Date.now() + 24 * 60 * 60 * 1000; return b64url(String(exp)) + '.' + sign(exp); }
function validToken(token) {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  let exp;
  try { exp = Number(unb64url(parts[0])); } catch (e) { return false; }
  if (!exp || exp < Date.now()) return false;
  const a = Buffer.from(sign(exp)), b = Buffer.from(parts[1]);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function isAuthed(req) { return !!SECRET && validToken(req.cookies && req.cookies.ss_admin); }
function setCookie(req, res, token, maxAge) {
  res.setHeader('Set-Cookie', 'ss_admin=' + token + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' + maxAge + secure(req));
}

/* ---------- blob storage ---------- */
async function readBlob(path, fallback) {
  try {
    const blob = await get(path, { access: 'private' });
    if (!blob) return fallback;
    const text = await new Response(blob.stream).text();
    return text ? JSON.parse(text) : fallback;
  } catch (e) { return fallback; }
}
async function writeBlob(path, value) {
  await put(path, JSON.stringify(value), {
    access: 'private', allowOverwrite: true, contentType: 'application/json'
  });
}
async function getEvents() {
  const v = await readBlob(EVENTS_PATH, []);
  return Array.isArray(v) ? v : [];
}
async function append(type, extra, ip) {
  const events = await getEvents();
  events.push(Object.assign({ ts: Date.now(), type: type, ip: hashIp(ip) }, extra || {}));
  if (events.length > 20000) events.splice(0, events.length - 20000);
  await writeBlob(EVENTS_PATH, events);
}

/* ---------- stats ---------- */
function buildStats(events, base) {
  const map = new Map(), daily = {}, today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    daily[isoDate(d)] = 0;
  }
  let visits = 0, anonymous = 0;
  const recent = [];
  function record(key, name) {
    if (!key) return null;
    if (!map.has(key)) map.set(key, {
      key: key, name: name || key, visits: 0, opened: false, scratch: false, lastSeen: 0
    });
    const r = map.get(key);
    if (name && r.name === r.key) r.name = name;
    return r;
  }
  events.forEach(function (ev) {
    const name = norm(ev.guest || ev.name), key = keyOf(name), r = record(key, name), ts = Number(ev.ts) || 0;
    if (ev.type === 'visit') {
      visits++;
      const day = isoDate(ts);
      if (day in daily) daily[day]++;
      if (r) { r.visits++; r.lastSeen = Math.max(r.lastSeen, ts); } else anonymous++;
    } else if (ev.type === 'opened') {
      if (r) { r.opened = true; r.lastSeen = Math.max(r.lastSeen, ts); }
    } else if (ev.type === 'scratch') {
      if (r) { r.scratch = true; r.lastSeen = Math.max(r.lastSeen, ts); }
    }
    if (['visit', 'opened', 'scratch', 'guest'].indexOf(ev.type) >= 0) recent.push({ type: ev.type, guest: name, ts: ts });
  });
  const guests = Array.from(map.values()).filter(r => r.key);
  guests.forEach(function (g) {
    g.link = base + '/?to=' + encodeURIComponent(g.name);
    g.lastSeenISO = g.lastSeen ? new Date(g.lastSeen).toISOString() : null;
  });
  guests.sort((a, b) => b.lastSeen - a.lastSeen || a.name.localeCompare(b.name));
  const dailyList = Object.keys(daily).sort().map(function (k) {
    const d = new Date(k + 'T12:00:00');
    return { date: k, label: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }), count: daily[k] };
  });
  return {
    title: 'Sham & Srija',
    totals: {
      visits: visits, anonymous: anonymous, invited: guests.length,
      openedLinks: guests.filter(g => g.visits > 0 || g.opened).length,
      opened: guests.filter(g => g.opened).length,
      scratched: guests.filter(g => g.scratch).length
    },
    daily: dailyList,
    guests: guests,
    recent: recent.reverse().slice(0, 8)
  };
}
function buildCsv(events, base) {
  const s = buildStats(events, base);
  const rows = [['Guest', 'Invite link', 'Visits', 'Opened', 'Date revealed', 'Last seen']];
  s.guests.forEach(g => rows.push([
    g.name, g.link, g.visits, g.opened ? 'yes' : 'no', g.scratch ? 'yes' : 'no', g.lastSeenISO || ''
  ]));
  return '\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/* ---------- handler ---------- */
module.exports = async function (req, res) {
  try {
    const clientIpArg = clientIp(req);
    const endpoint = String((req.query && req.query.endpoint) || '');
    const method = req.method || 'GET';

    if (endpoint === 'session' && method === 'GET') return res.status(200).json({ auth: isAuthed(req) });

    if (endpoint === 'login' && method === 'POST') {
      if (!PASSWORD) return res.status(503).json({ error: 'Set the DASH_PASSWORD environment variable in Vercel.' });
      const fails = await readBlob(FAILS_PATH, {});
      const ipKey = hashIp(clientIpArg);
      const rec = fails[ipKey] || { count: 0, until: 0 };
      if (rec.until > Date.now() && rec.count >= 5) return res.status(429).json({ error: 'Too many attempts. Try again in 10 minutes.' });
      if (String(parseBody(req).password || '') !== PASSWORD) {
        if (!rec.until || rec.until < Date.now()) { rec.count = 0; rec.until = Date.now() + 10 * 60 * 1000; }
        rec.count++;
        fails[ipKey] = rec;
        await writeBlob(FAILS_PATH, fails);
        return res.status(401).json({ error: 'Incorrect password' });
      }
      delete fails[ipKey];
      await writeBlob(FAILS_PATH, fails);
      setCookie(req, res, makeToken(), 86400);
      return res.status(200).json({ ok: true });
    }

    if (endpoint === 'logout' && method === 'POST') {
      setCookie(req, res, '', 0);
      return res.status(200).json({ ok: true });
    }

    if (endpoint === 'stats' && method === 'GET') {
      if (!isAuthed(req)) return res.status(401).json({ error: 'Sign in required' });
      return res.status(200).json(buildStats(await getEvents(), baseUrl(req)));
    }

    if (endpoint === 'export.csv' && method === 'GET') {
      if (!isAuthed(req)) return res.status(401).send('Sign in required');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="sham-srija-guests.csv"');
      return res.status(200).send(buildCsv(await getEvents(), baseUrl(req)));
    }

    if (endpoint === 'guests' && method === 'POST') {
      if (!isAuthed(req)) return res.status(401).json({ error: 'Sign in required' });
      const name = norm(parseBody(req).name);
      if (!name) return res.status(400).json({ error: 'Enter a guest name' });
      await append('guest', { guest: name, name: name }, clientIpArg);
      return res.status(200).json({ ok: true, name: name, link: baseUrl(req) + '/?to=' + encodeURIComponent(name) });
    }

    if (endpoint === 'event' && method === 'POST') {
      const body = parseBody(req), type = String(body.type || '');
      if (['visit', 'opened', 'scratch'].indexOf(type) < 0) return res.status(400).json({ error: 'Unknown event' });
      const extra = {}, name = norm(body.guest);
      if (name) { extra.guest = name; extra.name = name; }
      if (body.lang === 'en' || body.lang === 'ta') extra.lang = body.lang;
      await append(type, extra, clientIpArg);
      return res.status(200).json({ ok: true });
    }

    return res.status(404).json({ error: 'Not found' });
  } catch (err) {
    return res.status(500).json({ error: 'Server error: ' + String(err && err.message ? err.message : err) });
  }
};
