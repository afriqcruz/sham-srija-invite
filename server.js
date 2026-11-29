const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.join(ROOT, 'data');
const EVENTS_FILE = path.join(DATA_DIR, 'events.jsonl');
const CONFIG_FILE = path.join(ROOT, 'admin-config.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.weba': 'audio/webm',
  '.webm': 'audio/webm'
};

/* Admin password lives in a server-side file, never in the public website files.
   Change "password" in admin-config.json before sharing the invite. */
function loadConfig() {
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) || {}; } catch (e) { cfg = {}; }
  if (typeof cfg.password !== 'string' || !cfg.password) cfg.password = 'change-me-2027';
  if (typeof cfg.secret !== 'string' || !cfg.secret) cfg.secret = crypto.randomBytes(32).toString('hex');
  if (typeof cfg.title !== 'string' || !cfg.title) cfg.title = 'Sham & Srija';
  if (typeof cfg.email !== 'string' || !cfg.email) cfg.email = 'afriqcruz03@gmail.com';
  try { fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2) + '\n'); } catch (e) {}
  return cfg;
}
const CFG = loadConfig();
fs.mkdirSync(DATA_DIR, { recursive: true });

/* ---------- small append-only store ---------- */
function norm(s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').slice(0, 60); }
function keyOf(s) { return norm(s).toLowerCase(); }
function hashIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  const ip = (typeof fwd === 'string' ? fwd.split(',')[0].trim() : req.socket.remoteAddress) || '';
  return crypto.createHash('sha256').update(ip + '|' + CFG.secret).digest('hex').slice(0, 16);
}
function logEvent(req, type, extra) {
  const ev = Object.assign({ ts: Date.now(), type: type, ip: hashIp(req) }, extra || {});
  try { fs.appendFileSync(EVENTS_FILE, JSON.stringify(ev) + '\n', 'utf8'); }
  catch (e) { console.warn('Could not write event:', e.message); }
  return ev;
}
function readEvents() {
  try {
    return fs.readFileSync(EVENTS_FILE, 'utf8').split('\n').reduce(function (a, line) {
      if (line.trim()) { try { a.push(JSON.parse(line)); } catch (e) {} }
      return a;
    }, []);
  } catch (e) { return []; }
}
function isoDate(ts) {
  const d = new Date(ts);
  const p = function (n) { return (n < 10 ? '0' : '') + n; };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

/* ---------- session: signed cookie, no dependencies ---------- */
function b64url(s) { return Buffer.from(s).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
function unb64url(s) { return Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'); }
function sign(exp) {
  return crypto.createHmac('sha256', CFG.secret).update(String(exp)).digest('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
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
function cookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach(function (p) {
    const i = p.indexOf('=');
    if (i > 0) {
      const k = p.slice(0, i).trim(), v = p.slice(i + 1).trim();
      try { out[k] = decodeURIComponent(v); } catch (e) { out[k] = v; }
    }
  });
  return out;
}
function isAuthed(req) { return validToken(cookies(req).ss_admin); }

const failed = new Map();
function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  return (typeof fwd === 'string' ? fwd.split(',')[0].trim() : req.socket.remoteAddress) || '';
}
function lockedOut(req) {
  const ip = clientIp(req), now = Date.now(), r = failed.get(ip);
  if (!r || r.until < now) { failed.set(ip, { count: 0, until: now + 10 * 60 * 1000 }); return false; }
  return r.count >= 5;
}
function markFail(req) {
  const ip = clientIp(req), now = Date.now(), r = failed.get(ip) || { count: 0, until: now + 10 * 60 * 1000 };
  if (r.until < now) { r.count = 0; r.until = now + 10 * 60 * 1000; }
  r.count++; failed.set(ip, r);
}

/* Local OTP: printed to the terminal instead of emailing, for easy testing. */
const pendingOtps = new Map();
function makeOtp() { return String(crypto.randomInt(0, 1000000)).padStart(6, '0'); }
function otpHash(req, code) {
  return crypto.createHash('sha256').update(String(code) + '|' + clientIp(req) + '|' + CFG.secret).digest('hex');
}

/* ---------- HTTP helpers ---------- */
function send(res, code, body, headers) {
  res.writeHead(code, Object.assign({ 'Cache-Control': 'no-store' }, headers || {}));
  res.end(body);
}
function json(res, code, obj, headers) {
  send(res, code, JSON.stringify(obj), Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, headers || {}));
}
function sendFile(res, file, type) {
  fs.readFile(file, function (err, data) {
    if (err) { send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' }); return; }
    send(res, 200, data, { 'Content-Type': type || MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  });
}
function readJson(req) {
  return new Promise(function (resolve, reject) {
    let size = 0;
    const chunks = [];
    req.on('data', function (c) {
      size += c.length;
      if (size > 16384) { reject(new Error('Request too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', function () {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}
function baseUrl(req) {
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim() || 'http';
  return proto + '://' + (req.headers.host || 'localhost:' + PORT);
}

/* ---------- stats ---------- */
function buildStats(req) {
  const events = readEvents(), map = new Map(), daily = {};
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    daily[isoDate(d)] = 0;
  }
  let visits = 0, anonymous = 0;
  const recent = [];

  function record(key, name) {
    if (!key) return null;
    if (!map.has(key)) map.set(key, {
      key: key, name: name || key, visits: 0, opened: false, scratch: false,
      rsvp: null, heads: 0, note: '', lastSeen: 0
    });
    const r = map.get(key);
    if (name && r.name === r.key) r.name = name;
    return r;
  }

  events.forEach(function (ev) {
    const name = norm(ev.name || ev.guest);
    const key = keyOf(name);
    const r = record(key, name);
    const ts = Number(ev.ts) || 0;

    if (ev.type === 'visit') {
      visits++;
      const day = isoDate(ts);
      if (day in daily) daily[day]++;
      if (r) { r.visits++; r.lastSeen = Math.max(r.lastSeen, ts); } else anonymous++;
    } else if (ev.type === 'opened') {
      if (r) { r.opened = true; r.lastSeen = Math.max(r.lastSeen, ts); }
    } else if (ev.type === 'scratch') {
      if (r) { r.scratch = true; r.lastSeen = Math.max(r.lastSeen, ts); }
    } else if (ev.type === 'rsvp') {
      if (r) {
        r.rsvp = ev.attending ? 'yes' : 'no';
        r.heads = Math.max(0, Math.min(20, Number(ev.heads) || 0));
        r.note = String(ev.note || '').slice(0, 200);
        r.lastSeen = Math.max(r.lastSeen, ts);
      }
    }
    recent.push({ type: ev.type, guest: name, ts: ts });
  });

  const guests = Array.from(map.values()).filter(function (r) { return r.key; });
  guests.forEach(function (r) {
    r.link = baseUrl(req) + '/?to=' + encodeURIComponent(r.name);
    r.lastSeenISO = r.lastSeen ? new Date(r.lastSeen).toISOString() : null;
  });
  guests.sort(function (a, b) { return b.lastSeen - a.lastSeen || a.name.localeCompare(b.name); });

  const dayList = Object.keys(daily).sort().map(function (k) {
    const d = new Date(k + 'T12:00:00');
    return { date: k, label: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }), count: daily[k] };
  });

  return {
    title: CFG.title,
    totals: {
      visits: visits,
      anonymous: anonymous,
      invited: guests.length,
      openedLinks: guests.filter(function (g) { return g.visits > 0 || g.opened; }).length,
      opened: guests.filter(function (g) { return g.opened; }).length,
      scratched: guests.filter(function (g) { return g.scratch; }).length,
      coming: guests.filter(function (g) { return g.rsvp === 'yes'; }).length,
      declined: guests.filter(function (g) { return g.rsvp === 'no'; }).length,
      pending: guests.filter(function (g) { return !g.rsvp; }).length,
      heads: guests.reduce(function (n, g) { return n + (g.rsvp === 'yes' ? g.heads : 0); }, 0)
    },
    daily: dayList,
    guests: guests,
    recent: recent.reverse().slice(0, 8)
  };
}
function csvCell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
function buildCsv(req) {
  const s = buildStats(req);
  const rows = [['Guest', 'Invite link', 'Visits', 'Opened', 'Date revealed', 'Last seen']];
  s.guests.forEach(function (g) {
    rows.push([
      g.name, g.link, g.visits, g.opened ? 'yes' : 'no', g.scratch ? 'yes' : 'no',
      g.lastSeenISO || ''
    ]);
  });
  return '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
}

/* ---------- router ---------- */
const server = http.createServer(async function (req, res) {
  let u;
  try { u = new URL(req.url, 'http://localhost'); }
  catch (e) { send(res, 400, 'Bad request'); return; }

  let urlPath;
  try { urlPath = decodeURIComponent(u.pathname); }
  catch (e) { send(res, 400, 'Bad request'); return; }

  if (urlPath === '/api/send-otp' && req.method === 'POST') {
    if (lockedOut(req)) { json(res, 429, { error: 'Too many attempts. Try again in 10 minutes.' }); return; }
    let body = {};
    try { body = await readJson(req); } catch (e) { json(res, 400, { error: 'Invalid request' }); return; }
    const emailOk = String(body.email || '').trim().toLowerCase() === String(CFG.email || '').trim().toLowerCase();
    if (String(body.password || '') !== CFG.password || !emailOk) {
      markFail(req); json(res, 401, { error: emailOk ? 'Incorrect password' : 'Check the email and try again.' }); return;
    }
    const otp = makeOtp();
    pendingOtps.set(clientIp(req), { hash: otpHash(req, otp), expires: Date.now() + 5 * 60 * 1000, attempts: 0 });
    console.log('\n=== DASHBOARD OTP: ' + otp + ' (expires in 5 minutes) ===\n');
    failed.delete(clientIp(req));
    json(res, 200, { ok: true, devOtp: otp });
    return;
  }

  if (urlPath === '/api/verify-otp' && req.method === 'POST') {
    const ip = clientIp(req), pending = pendingOtps.get(ip);
    if (!pending || pending.expires < Date.now()) {
      pendingOtps.delete(ip); json(res, 401, { error: 'The code expired. Request a new one.' }); return;
    }
    if (pending.attempts >= 5) { json(res, 429, { error: 'Too many attempts. Try again in 10 minutes.' }); return; }
    let body = {};
    try { body = await readJson(req); } catch (e) { json(res, 400, { error: 'Invalid request' }); return; }
    const code = String(body.otp || '').replace(/\D/g, '').slice(0, 6);
    if (otpHash(req, code) !== pending.hash) {
      pending.attempts++;
      if (pending.attempts >= 5) markFail(req);
      json(res, 401, { error: 'Incorrect code' }); return;
    }
    pendingOtps.delete(ip);
    send(res, 200, JSON.stringify({ ok: true }), {
      'Content-Type': 'application/json; charset=utf-8',
      'Set-Cookie': 'ss_admin=' + makeToken() + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400'
    });
    return;
  }

  if (urlPath === '/api/logout' && req.method === 'POST') {
    send(res, 200, JSON.stringify({ ok: true }), {
      'Content-Type': 'application/json; charset=utf-8',
      'Set-Cookie': 'ss_admin=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'
    });
    return;
  }

  if (urlPath === '/api/session' && req.method === 'GET') {
    json(res, 200, { auth: isAuthed(req) });
    return;
  }

  if (urlPath === '/api/stats' && req.method === 'GET') {
    if (!isAuthed(req)) { json(res, 401, { error: 'Sign in required' }); return; }
    json(res, 200, buildStats(req));
    return;
  }

  if (urlPath === '/api/export.csv' && req.method === 'GET') {
    if (!isAuthed(req)) { send(res, 401, 'Sign in required'); return; }
    send(res, 200, buildCsv(req), {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="sham-srija-guests.csv"'
    });
    return;
  }

  if (urlPath === '/api/guests' && req.method === 'POST') {
    if (!isAuthed(req)) { json(res, 401, { error: 'Sign in required' }); return; }
    let body = {};
    try { body = await readJson(req); } catch (e) { json(res, 400, { error: 'Invalid request' }); return; }
    const name = norm(body.name);
    if (!name) { json(res, 400, { error: 'Enter a guest name' }); return; }
    logEvent(req, 'guest', { guest: name, name: name });
    json(res, 200, { ok: true, name: name, link: baseUrl(req) + '/?to=' + encodeURIComponent(name) });
    return;
  }

  if (urlPath === '/api/rsvp' && req.method === 'POST') {
    let body = {};
    try { body = await readJson(req); } catch (e) { json(res, 400, { error: 'Invalid request' }); return; }
    const name = norm(body.name || body.guest);
    if (!name) { json(res, 400, { error: 'Please enter your name' }); return; }
    const attending = body.attending === true || body.attending === 'yes' || body.attending === 'true';
    const heads = attending ? Math.max(1, Math.min(20, Number(body.heads) || 1)) : 0;
    const note = String(body.note || '').slice(0, 200);
    logEvent(req, 'rsvp', { guest: name, name: name, attending: attending, heads: heads, note: note });
    json(res, 200, { ok: true });
    return;
  }

  if (urlPath === '/api/event' && req.method === 'POST') {
    let body = {};
    try { body = await readJson(req); } catch (e) { json(res, 400, { error: 'Invalid request' }); return; }
    const allowed = { visit: 1, opened: 1, scratch: 1 };
    const type = String(body.type || '');
    if (!allowed[type]) { json(res, 400, { error: 'Unknown event' }); return; }
    const extra = { type: type };
    const name = norm(body.guest);
    if (name) { extra.guest = name; extra.name = name; }
    if (body.lang === 'en' || body.lang === 'ta') extra.lang = body.lang;
    logEvent(req, type, extra);
    json(res, 200, { ok: true });
    return;
  }

  if (urlPath === '/dashboard' || urlPath === '/dashboard.html') {
    sendFile(res, path.join(PUBLIC_DIR, 'dashboard.html'), MIME['.html']);
    return;
  }

  if (urlPath.startsWith('/data') || urlPath === '/admin-config.json' || urlPath === '/server.js') {
    send(res, 403, 'Forbidden');
    return;
  }

  if (urlPath === '/') urlPath = '/index.html';
  const filePath = path.join(PUBLIC_DIR, urlPath);
  const relative = path.relative(PUBLIC_DIR, filePath);
  if (relative.startsWith('..') || path.isAbsolute(relative)) { send(res, 403, 'Forbidden'); return; }
  sendFile(res, filePath);
});

server.listen(PORT, function () {
  console.log('Wedding site running at http://localhost:' + PORT);
  console.log('Guest dashboard: http://localhost:' + PORT + '/dashboard');
});
