const crypto = require('crypto');
const { get, put } = require('@vercel/blob');

/* Vercel deployment of the private wedding dashboard.
   Guest data lives in a private Vercel Blob store, so it survives redeploys. */

const PASSWORD = process.env.DASH_PASSWORD || '';
const SECRET = process.env.DASH_SECRET || (PASSWORD ? crypto.createHash('sha256').update(PASSWORD).digest('hex') : '');
const EVENTS_PATH = 'sham-srija/events.json';
const FAILS_PATH = 'sham-srija/login-fails.json';

/* ---------- helpers ---------- */
function header(req, name) {
  const h = req.headers || {};
  const key = Object.keys(h).find(k => k.toLowerCase() === String(name).toLowerCase());
  return key ? h[key] : '';
}
function endpointOf(req) {
  if (req.query && req.query.endpoint) {
    const v = req.query.endpoint;
    return String(Array.isArray(v) ? v[0] : v);
  }
  try {
    const u = new URL(req.url || '/', 'http://localhost');
    const q = u.searchParams.get('endpoint');
    if (q) return q;
    const m = u.pathname.match(/^\/api\/([^/]+)\/?$/);
    return m ? decodeURIComponent(m[1]) : '';
  } catch (e) { return ''; }
}
function cookies(req) {
  const out = {};
  String(header(req, 'cookie')).split(';').forEach(function (p) {
    const i = p.indexOf('=');
    if (i > 0) {
      const k = p.slice(0, i).trim(), v = p.slice(i + 1).trim();
      try { out[k] = decodeURIComponent(v); } catch (e) { out[k] = v; }
    }
  });
  return out;
}
function norm(s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').slice(0, 60); }
function keyOf(s) { return norm(s).toLowerCase(); }
function clientIp(req) {
  const f = String(header(req, 'x-forwarded-for') || '');
  return f ? f.split(',')[0].trim() : String(header(req, 'x-real-ip') || '');
}
function hashIp(ip) { return crypto.createHash('sha256').update(String(ip || '') + '|' + SECRET).digest('hex').slice(0, 16); }
function proto(req) { return String(header(req, 'x-forwarded-proto') || 'https').split(',')[0].trim(); }
function baseUrl(req) { return proto(req) + '://' + (header(req, 'host') || 'localhost'); }
function secure(req) { return proto(req) === 'https' ? '; Secure' : ''; }
async function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  try { for await (const chunk of req) raw += chunk; } catch (e) {}
  try { return JSON.parse(raw || '{}'); } catch (e) { return {}; }
}
function send(res, status, body, headers) {
  const h = Object.assign({ 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' }, headers || {});
  res.statusCode = status;
  Object.keys(h).forEach(function (k) { res.setHeader(k, h[k]); });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
function json(res, status, obj, headers) { send(res, status, obj, headers); }
function csv(res, status, body, headers) {
  send(res, status, body, Object.assign({ 'Content-Type': 'text/csv; charset=utf-8' }, headers || {}));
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
function isAuthed(req) { return !!SECRET && validToken(cookies(req).ss_admin); }
function setCookie(req, res, token, maxAge) {
  res.setHeader('Set-Cookie', 'ss_admin=' + token + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' + maxAge + secure(req));
}

/* ---------- private blob storage ---------- */
function blobConfigured() {
  return !!(process.env.BLOB_READ_WRITE_TOKEN ||
    (process.env.VERCEL_OIDC_TOKEN && process.env.BLOB_STORE_ID));
}
async function readBlob(path, fallback) {
  if (!blobConfigured()) return fallback;
  try {
    const blob = await get(path, { access: 'private' });
    if (!blob || !blob.stream) return fallback;
    const t = await new Response(blob.stream).text();
    return t ? JSON.parse(t) : fallback;
  } catch (e) { return fallback; }
}
async function writeBlob(path, value) {
  if (!blobConfigured()) return false;
  await put(path, JSON.stringify(value), {
    access: 'private', allowOverwrite: true, contentType: 'application/json'
  });
  return true;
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
    if (!map.has(key)) map.set(key, { key: key, name: name || key, visits: 0, opened: false, scratch: false, lastSeen: 0 });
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
    const endpoint = endpointOf(req);
    const method = String(req.method || 'GET').toUpperCase();
    const ip = clientIp(req);

    if (endpoint === 'session' && method === 'GET') return json(res, 200, { auth: isAuthed(req) });

    if (endpoint === 'login' && method === 'POST') {
      if (!PASSWORD) return json(res, 503, { error: 'Set the DASH_PASSWORD environment variable in Vercel.' });
      const fails = await readBlob(FAILS_PATH, {});
      const ipKey = hashIp(ip);
      const rec = fails[ipKey] || { count: 0, until: 0 };
      if (rec.until > Date.now() && rec.count >= 5) return json(res, 429, { error: 'Too many attempts. Try again in 10 minutes.' });
      const body = await parseBody(req);
      if (String(body.password || '') !== PASSWORD) {
        if (!rec.until || rec.until < Date.now()) { rec.count = 0; rec.until = Date.now() + 10 * 60 * 1000; }
        rec.count++;
        fails[ipKey] = rec;
        await writeBlob(FAILS_PATH, fails);
        return json(res, 401, { error: 'Incorrect password' });
      }
      delete fails[ipKey];
      await writeBlob(FAILS_PATH, fails);
      setCookie(req, res, makeToken(), 86400);
      return json(res, 200, { ok: true });
    }

    if (endpoint === 'logout' && method === 'POST') {
      setCookie(req, res, '', 0);
      return json(res, 200, { ok: true });
    }

    if (endpoint === 'stats' && method === 'GET') {
      if (!isAuthed(req)) return json(res, 401, { error: 'Sign in required' });
      return json(res, 200, buildStats(await getEvents(), baseUrl(req)));
    }

    if (endpoint === 'export.csv' && method === 'GET') {
      if (!isAuthed(req)) return csv(res, 401, 'Sign in required');
      return csv(res, 200, buildCsv(await getEvents(), baseUrl(req)), {
        'Content-Disposition': 'attachment; filename="sham-srija-guests.csv"'
      });
    }

    if (endpoint === 'guests' && method === 'POST') {
      if (!isAuthed(req)) return json(res, 401, { error: 'Sign in required' });
      const name = norm((await parseBody(req)).name);
      if (!name) return json(res, 400, { error: 'Enter a guest name' });
      await append('guest', { guest: name, name: name }, ip);
      return json(res, 200, { ok: true, name: name, link: baseUrl(req) + '/?to=' + encodeURIComponent(name) });
    }

    if (endpoint === 'event' && method === 'POST') {
      const body = await parseBody(req), type = String(body.type || '');
      if (['visit', 'opened', 'scratch'].indexOf(type) < 0) return json(res, 400, { error: 'Unknown event' });
      const extra = {}, name = norm(body.guest);
      if (name) { extra.guest = name; extra.name = name; }
      if (body.lang === 'en' || body.lang === 'ta') extra.lang = body.lang;
      await append(type, extra, ip);
      return json(res, 200, { ok: true });
    }

    return json(res, 404, { error: 'Not found' });
  } catch (err) {
    return json(res, 500, { error: 'Server error: ' + String(err && err.message ? err.message : err) });
  }
};
