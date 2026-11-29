const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { connectLambda, getStore } = require('@netlify/blobs');

/* Netlify deployment of the wedding dashboard.
   Set DASH_PASSWORD in Netlify -> Site configuration -> Environment variables.
   Guest data is stored in Netlify Blobs, so it survives redeploys and restarts. */

const STORE_NAME = 'sham-srija';
const PASSWORD = process.env.DASH_PASSWORD || '';
const SECRET = process.env.DASH_SECRET || (PASSWORD ? crypto.createHash('sha256').update(PASSWORD).digest('hex') : '');
const ADMIN_EMAIL = String(process.env.ADMIN_EMAIL || 'afriqcruz03@gmail.com').trim().toLowerCase();
const GMAIL_USER = String(process.env.GMAIL_USER || '').trim();
const GMAIL_APP_PASSWORD = String(process.env.GMAIL_APP_PASSWORD || '').trim();

function header(headers, name) {
  const h = headers || {};
  const key = Object.keys(h).find(k => k.toLowerCase() === name.toLowerCase());
  return key ? h[key] : '';
}
function resp(statusCode, body, extra) {
  return Object.assign({
    statusCode: statusCode,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra || {}),
    body: typeof body === 'string' ? body : JSON.stringify(body)
  }, {});
}
function json(status, obj, headers) { return resp(status, obj, headers); }
function text(status, body, type, extra) {
  return resp(status, body, Object.assign({ 'Content-Type': type || 'text/plain; charset=utf-8' }, extra || {}));
}
function parseBody(event) {
  let raw = event.body || '';
  if (event.isBase64Encoded) raw = Buffer.from(raw, 'base64').toString('utf8');
  try { return JSON.parse(raw || '{}'); } catch (e) { return {}; }
}
function norm(s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').slice(0, 60); }
function keyOf(s) { return norm(s).toLowerCase(); }
function hashIp(ip) { return crypto.createHash('sha256').update(String(ip || '') + '|' + SECRET).digest('hex').slice(0, 16); }
function clientIp(event) {
  const fwd = header(event.headers, 'x-forwarded-for');
  return fwd ? fwd.split(',')[0].trim() : (event.requestContext && event.requestContext.identity && event.requestContext.identity.sourceIp) || '';
}
function baseUrl(event) {
  const proto = header(event.headers, 'x-forwarded-proto').split(',')[0].trim() || 'https';
  return proto + '://' + (header(event.headers, 'host') || 'localhost');
}
function secureFlag(event) { return header(event.headers, 'x-forwarded-proto').split(',')[0].trim() === 'https' ? '; Secure' : ''; }

/* ---------- signed session cookie ---------- */
function b64url(s) { return Buffer.from(s).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
function unb64url(s) { return Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'); }
function sign(exp) {
  return crypto.createHmac('sha256', SECRET).update(String(exp)).digest('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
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
function cookieValue(event, name) {
  const raw = header(event.headers, 'cookie');
  const part = String(raw).split(';').map(s => s.trim()).find(s => s.startsWith(name + '='));
  if (!part) return '';
  try { return decodeURIComponent(part.slice(name.length + 1)); } catch (e) { return part.slice(name.length + 1); }
}
function isAuthed(event) { return !!SECRET && validToken(cookieValue(event, 'ss_admin')); }

/* ---------- email OTP ---------- */
function makeOtp() { return String(crypto.randomInt(0, 1000000)).padStart(6, '0'); }
function otpHash(code, ip) {
  return crypto.createHash('sha256').update(String(code) + '|' + String(ip) + '|' + SECRET).digest('hex');
}
function sameHash(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
function gmailTransport() {
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) return null;
  return nodemailer.createTransport({
    host: 'smtp.gmail.com', port: 587, secure: false,
    auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD }
  });
}

/* ---------- stats ---------- */
function isoDate(ts) {
  const d = new Date(ts), p = n => (n < 10 ? '0' : '') + n;
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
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
      key: key, name: name || key, visits: 0, opened: false, scratch: false,
      rsvp: null, heads: 0, note: '', lastSeen: 0
    });
    const r = map.get(key);
    if (name && r.name === r.key) r.name = name;
    return r;
  }
  events.forEach(function (ev) {
    const name = norm(ev.name || ev.guest), key = keyOf(name), r = record(key, name), ts = Number(ev.ts) || 0;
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
      scratched: guests.filter(g => g.scratch).length,
      coming: guests.filter(g => g.rsvp === 'yes').length,
      declined: guests.filter(g => g.rsvp === 'no').length,
      pending: guests.filter(g => !g.rsvp).length,
      heads: guests.reduce((n, g) => n + (g.rsvp === 'yes' ? g.heads : 0), 0)
    },
    daily: dailyList,
    guests: guests,
    recent: recent.reverse().slice(0, 8)
  };
}
function cell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
function buildCsv(events, base) {
  const s = buildStats(events, base);
  const rows = [['Guest', 'Invite link', 'Visits', 'Opened', 'Date revealed', 'Last seen']];
  s.guests.forEach(g => rows.push([
    g.name, g.link, g.visits, g.opened ? 'yes' : 'no', g.scratch ? 'yes' : 'no',
    g.lastSeenISO || ''
  ]));
  return '\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/* ---------- handler ---------- */
exports.handler = async function (event) {
  try {
    if (event.blobs) connectLambda(event);
    const store = getStore(STORE_NAME);
    const endpoint = String((event.queryStringParameters || {}).endpoint || '');
    const method = event.httpMethod || 'GET';
    const ip = clientIp(event);
    const getEvents = async () => {
      const v = await store.get('events', { type: 'json' });
      return Array.isArray(v) ? v : [];
    };
    const append = async (type, extra) => {
      const events = await getEvents();
      events.push(Object.assign({ ts: Date.now(), type: type, ip: hashIp(ip) }, extra || {}));
      if (events.length > 20000) events.splice(0, events.length - 20000);
      await store.setJSON('events', events);
    };

    if (endpoint === 'session' && method === 'GET') return json(200, { auth: isAuthed(event) });

    if (endpoint === 'send-otp' && method === 'POST') {
      if (!PASSWORD) return json(503, { error: 'Set the DASH_PASSWORD environment variable in Netlify.' });
      const body = parseBody(event);
      const fails = (await store.get('loginFails', { type: 'json' })) || {};
      const rec = fails[ip] || { count: 0, until: 0 };
      if (rec.until > Date.now() && rec.count >= 5) return json(429, { error: 'Too many attempts. Try again in 10 minutes.' });
      const emailOk = String(body.email || '').trim().toLowerCase() === ADMIN_EMAIL;
      if (String(body.password || '') !== PASSWORD || !emailOk) {
        if (!rec.until || rec.until < Date.now()) { rec.count = 0; rec.until = Date.now() + 10 * 60 * 1000; }
        rec.count++;
        fails[ip] = rec;
        await store.setJSON('loginFails', fails);
        return json(401, { error: emailOk ? 'Incorrect password' : 'Check the email and try again.' });
      }
      const transport = gmailTransport();
      if (!transport) return json(503, { error: 'Email is not configured. Add GMAIL_USER and GMAIL_APP_PASSWORD in Netlify.' });
      const otp = makeOtp(), key = 'otp:' + hashIp(ip);
      await store.setJSON(key, { hash: otpHash(otp, ip), expires: Date.now() + 5 * 60 * 1000, attempts: 0 });
      try {
        await transport.sendMail({
          from: '"Sham & Srija" <' + GMAIL_USER + '>',
          to: ADMIN_EMAIL,
          subject: 'Your dashboard verification code',
          text: 'Your dashboard verification code is ' + otp + '. It expires in 5 minutes.'
        });
      } catch (e) {
        await store.delete(key);
        return json(502, { error: 'Could not send the code. Please try again.' });
      }
      delete fails[ip];
      await store.setJSON('loginFails', fails);
      return json(200, { ok: true });
    }

    if (endpoint === 'verify-otp' && method === 'POST') {
      const key = 'otp:' + hashIp(ip);
      const pending = await store.get(key, { type: 'json' });
      if (!pending || !pending.hash || Number(pending.expires) < Date.now()) {
        if (pending) await store.delete(key);
        return json(401, { error: 'The code expired. Request a new one.' });
      }
      if (Number(pending.attempts) >= 5) return json(429, { error: 'Too many attempts. Try again in 10 minutes.' });
      const otp = String(parseBody(event).otp || '').replace(/\D/g, '').slice(0, 6);
      if (!sameHash(otpHash(otp, ip), pending.hash)) {
        pending.attempts = Number(pending.attempts || 0) + 1;
        await store.setJSON(key, pending);
        if (pending.attempts >= 5) {
          const fails = (await store.get('loginFails', { type: 'json' })) || {};
          fails[ip] = { count: 5, until: Date.now() + 10 * 60 * 1000 };
          await store.setJSON('loginFails', fails);
        }
        return json(401, { error: 'Incorrect code' });
      }
      await store.delete(key);
      const cookie = 'ss_admin=' + makeToken() + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400' + secureFlag(event);
      return json(200, { ok: true }, { 'Set-Cookie': cookie });
    }

    if (endpoint === 'logout' && method === 'POST') {
      const cookie = 'ss_admin=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' + secureFlag(event);
      return json(200, { ok: true }, { 'Set-Cookie': cookie });
    }

    if (endpoint === 'stats' && method === 'GET') {
      if (!isAuthed(event)) return json(401, { error: 'Sign in required' });
      return json(200, buildStats(await getEvents(), baseUrl(event)));
    }

    if (endpoint === 'export.csv' && method === 'GET') {
      if (!isAuthed(event)) return text(401, 'Sign in required');
      return text(200, buildCsv(await getEvents(), baseUrl(event)), 'text/csv; charset=utf-8', {
        'Content-Disposition': 'attachment; filename="sham-srija-guests.csv"'
      });
    }

    if (endpoint === 'guests' && method === 'POST') {
      if (!isAuthed(event)) return json(401, { error: 'Sign in required' });
      const name = norm(parseBody(event).name);
      if (!name) return json(400, { error: 'Enter a guest name' });
      await append('guest', { guest: name, name: name });
      return json(200, { ok: true, name: name, link: baseUrl(event) + '/?to=' + encodeURIComponent(name) });
    }

    if (endpoint === 'rsvp' && method === 'POST') {
      const body = parseBody(event), name = norm(body.name || body.guest);
      if (!name) return json(400, { error: 'Please enter your name' });
      const attending = body.attending === true || body.attending === 'yes' || body.attending === 'true';
      const heads = attending ? Math.max(1, Math.min(20, Number(body.heads) || 1)) : 0;
      await append('rsvp', { guest: name, name: name, attending: attending, heads: heads, note: String(body.note || '').slice(0, 200) });
      return json(200, { ok: true });
    }

    if (endpoint === 'event' && method === 'POST') {
      const body = parseBody(event), type = String(body.type || '');
      if (type !== 'visit' && type !== 'opened' && type !== 'scratch') return json(400, { error: 'Unknown event' });
      const extra = { type: type }, name = norm(body.guest);
      if (name) { extra.guest = name; extra.name = name; }
      if (body.lang === 'en' || body.lang === 'ta') extra.lang = body.lang;
      await append(type, extra);
      return json(200, { ok: true });
    }

    return json(404, { error: 'Not found' });
  } catch (err) {
    return json(500, { error: 'Server error: ' + String(err && err.message ? err.message : err) });
  }
};
