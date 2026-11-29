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
      var session = await request('/api/session');
      if (!session.ok || !session.data || !session.data.auth) { setLogin(); return; }
      var r = await request('/api/stats');
      if (!r.ok) return;
      render(r.data);
      setApp();
    } catch (e) { console.warn('Dashboard refresh failed', e); }
  }

  function render(s) {
    var t = s.totals;
    $('kInvited').textContent = t.invited;
    $('kOpenedLinks').textContent = t.openedLinks;
    $('kComing').textContent = t.coming;
    $('kDeclined').textContent = t.declined;
    $('kPending').textContent = t.pending;
    $('kHeads').textContent = t.heads;
    $('kVisits').textContent = t.visits;
    $('extraStats').textContent =
      t.opened + ' invitation' + (t.opened === 1 ? '' : 's') + ' opened · ' +
      t.scratched + ' date' + (t.scratched === 1 ? '' : 's') + ' revealed · ' +
      t.anonymous + ' unattributed visit' + (t.anonymous === 1 ? '' : 's');

    var max = Math.max.apply(null, s.daily.map(function (d) { return d.count; }).concat([1]));
    $('chart').innerHTML = s.daily.map(function (d) {
      var h = Math.max(3, Math.round(d.count / max * 100));
      return '<div class="bar" title="' + esc(d.count + ' visits on ' + d.date) + '">' +
        '<b>' + d.count + '</b><i style="height:' + h + '%"></i><span>' + esc(d.label) + '</span></div>';
    }).join('');

    var labels = { visit: 'Opened link', opened: 'Invitation', scratch: 'Date revealed', rsvp: 'RSVP', guest: 'Added guest' };
    $('activity').innerHTML = s.recent.length ? s.recent.map(function (a) {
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
      var status = g.rsvp === 'yes' ? 'yes' : g.rsvp === 'no' ? 'no' : 'pending';
      var statusText = g.rsvp === 'yes' ? 'Coming' : g.rsvp === 'no' ? "Can't come" : 'Pending';
      var when = g.lastSeen ? new Date(g.lastSeen).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
      var note = g.note ? '<small class="note">' + esc(g.note) + '</small>' : '';
      return '<tr>' +
        '<td class="name">' + esc(g.name) + note + '</td>' +
        '<td>' + g.visits + '</td>' +
        '<td class="' + (g.opened ? 'yes' : 'pending') + '">' + (g.opened ? 'Yes' : '—') + '</td>' +
        '<td class="' + (g.scratch ? 'yes' : 'pending') + '">' + (g.scratch ? 'Seen' : '—') + '</td>' +
        '<td class="' + status + '">' + statusText + '</td>' +
        '<td>' + (g.heads ? g.heads : '—') + '</td>' +
        '<td>' + esc(when) + '</td>' +
        '<td><button class="ghost copy" type="button" data-copy="' + esc(g.link) + '">Copy link</button></td>' +
        '</tr>';
    }).join('');
  }

  $('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    loginError.hidden = true;
    try {
      var r = await request('/api/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: $('pwd').value })
      });
      if (r.ok) { $('pwd').value = ''; load(); }
      else setLogin((r.data && r.data.error) || 'Could not sign in');
    } catch (err) { setLogin('Could not reach the server'); }
  });

  $('refreshBtn').addEventListener('click', load);
  $('logoutBtn').addEventListener('click', async function () {
    try { await request('/api/logout', { method: 'POST' }); } catch (e) {}
    rows = []; setLogin();
  });

  $('addGuestForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var name = $('newGuest').value.trim(), msg = $('addGuestMsg');
    msg.textContent = '';
    if (!name) return;
    try {
      var r = await request('/api/guests', {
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
