(function () {
  var $ = function (id) { return document.getElementById(id); };
  var loginView = $('loginView'), appView = $('appView'), loginError = $('loginError');
  var guestBody = $('guestBody'), search = $('guestSearch'), rows = [];
  var poll = null;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function copy(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
    function fallback() {
      var t = document.createElement('textarea');
      t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(t);
    }
  }
  function setLogin(msg) {
    loginView.hidden = false; appView.hidden = true;
    loginError.hidden = !msg; loginError.textContent = msg || '';
    if (poll) { clearInterval(poll); poll = null; }
  }
  function setApp() {
    loginView.hidden = true; appView.hidden = false;
    if (!poll) poll = setInterval(load, 30000);
  }

  async function request(url, options) {
    var r = await fetch(url, Object.assign({ cache: 'no-store' }, options || {}));
    var data = null;
    try { data = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, data: data };
  }
  async function load() {
    try {
      var session = await request('/api/session?endpoint=session');
      if (!session.ok || !session.data || !session.data.auth) { setLogin(); return; }
      var r = await request('/api/stats?endpoint=stats');
      if (!r.ok) return;
      render(r.data);
      setApp();
    } catch (e) { console.warn('Dashboard refresh failed', e); }
  }

  function render(s) {
    var t = s.totals;
    $('kInvited').textContent = t.invited;
    $('kVisits').textContent = t.visits;
    $('kVisitPill').textContent = t.visits;
    $('kOpenedLinks').textContent = t.openedLinks;
    $('kScratched').textContent = t.scratched;
    $('extraStats').textContent =
      t.anonymous + ' unattributed visit' + (t.anonymous === 1 ? '' : 's');

    var max = Math.max.apply(null, s.daily.map(function (d) { return d.count; }).concat([1]));
    $('chart').innerHTML = s.daily.map(function (d) {
      var h = Math.max(3, Math.round(d.count / max * 100));
      return '<div class="bar" title="' + esc(d.count + ' visits on ' + d.date) + '">' +
        '<b>' + d.count + '</b><i style="height:' + h + '%"></i><span>' + esc(d.label) + '</span></div>';
    }).join('');

    var labels = { visit: 'Opened link', opened: 'Invitation', scratch: 'Date revealed', guest: 'Added guest' };
    var recent = s.recent.filter(function (a) { return a.type !== 'rsvp'; });
    $('activity').innerHTML = recent.length ? recent.map(function (a) {
      var when = a.ts ? new Date(a.ts).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
      return '<li><span class="tag">' + esc(labels[a.type] || a.type) + '</span>' +
        '<span class="who">' + esc(a.guest || 'Anonymous') + '</span><time>' + esc(when) + '</time></li>';
    }).join('') : '<li><span class="who">No activity yet.</span></li>';

    rows = s.guests;
    drawRows();
  }

  function drawRows() {
    var q = search.value.trim().toLowerCase();
    var list = rows.filter(function (g) { return !q || g.name.toLowerCase().indexOf(q) >= 0; });
    $('emptyGuests').hidden = rows.length > 0;
    guestBody.innerHTML = list.map(function (g) {
      var when = g.lastSeen ? new Date(g.lastSeen).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
      return '<tr>' +
        '<td class="name">' + esc(g.name) + '</td>' +
        '<td>' + g.visits + '</td>' +
        '<td class="' + (g.opened ? 'yes' : 'pending') + '">' + (g.opened ? 'Yes' : '—') + '</td>' +
        '<td class="' + (g.scratch ? 'yes' : 'pending') + '">' + (g.scratch ? 'Seen' : '—') + '</td>' +
        '<td>' + esc(when) + '</td>' +
        '<td><button class="ghost copy" type="button" data-copy="' + esc(g.link) + '">Copy link</button></td>' +
        '</tr>';
    }).join('');
  }

  function loginErrorFrom(status, data) {
    if (status === 429) return 'Too many attempts. Try again in 10 minutes.';
    if (status === 503) return 'Email is not configured yet.';
    var msg = (data && data.error) || '';
    if (/expired/i.test(msg)) return 'The code expired. Request a new one.';
    if (/email/i.test(msg)) return 'Check the email and try again.';
    if (/password/i.test(msg)) return 'Incorrect password';
    if (/code/i.test(msg)) return 'Incorrect code';
    return 'Could not sign in. Please try again.';
  }
  async function sendOtp() {
    loginError.hidden = true;
    var pwd = $('pwd').value, email = $('email').value;
    if (!pwd) { setLogin('Enter the password'); return; }
    if (!email) { setLogin('Check the email and try again.'); return; }
    var btn = $('sendOtpBtn'); btn.disabled = true; btn.textContent = 'Sending…';
    try {
      var r = await request('/api/send-otp?endpoint=send-otp', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pwd, email: email })
      });
      if (!r.ok) { setLogin(loginErrorFrom(r.status, r.data)); return; }
      $('otpWrap').hidden = false; $('verifyBtn').hidden = false;
      if (r.data && r.data.devOtp) $('otp').value = r.data.devOtp;
      $('otp').focus();
    } catch (err) { setLogin('Could not reach the server'); }
    finally { btn.disabled = false; btn.textContent = 'Send OTP'; }
  }
  $('sendOtpBtn').addEventListener('click', sendOtp);
  $('resendOtpBtn').addEventListener('click', sendOtp);

  $('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    if ($('verifyBtn').hidden) return;
    loginError.hidden = true;
    try {
      var r = await request('/api/verify-otp?endpoint=verify-otp', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: $('otp').value })
      });
      if (r.ok) { $('otp').value = ''; $('pwd').value = ''; load(); }
      else { $('otp').value = ''; setLogin(loginErrorFrom(r.status, r.data)); }
    } catch (err) { setLogin('Could not reach the server'); }
  });

  $('refreshBtn').addEventListener('click', load);
  $('logoutBtn').addEventListener('click', async function () {
    try { await request('/api/logout?endpoint=logout', { method: 'POST' }); } catch (e) {}
    rows = [];
    $('otpWrap').hidden = true; $('verifyBtn').hidden = true; $('otp').value = ''; $('email').value = '';
    setLogin();
  });

  $('addGuestForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var name = $('newGuest').value.trim(), msg = $('addGuestMsg');
    msg.textContent = '';
    if (!name) return;
    try {
      var r = await request('/api/guests?endpoint=guests', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name })
      });
      if (r.ok) { $('newGuest').value = ''; msg.textContent = 'Added. Link is in the list below.'; load(); }
      else msg.textContent = (r.data && r.data.error) || 'Could not add guest';
    } catch (err) { msg.textContent = 'Could not reach the server'; }
  });

  search.addEventListener('input', drawRows);
  guestBody.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b) return;
    var old = b.textContent;
    copy(b.getAttribute('data-copy'), function () {
      b.textContent = 'Copied';
      setTimeout(function () { b.textContent = old; }, 1400);
    });
  });

  load();
})();
