/* Links Study Grove to Deskpet, the pet on your old phone, both ways.
   Does nothing unless this browser was opened once with ?deskpet=1 at the end of the address, or the link was switched on in Settings.
   It only ever talks to this same computer (127.0.0.1). When the link is off it sends nothing, asks nothing and runs no timers. */
(function () {
  var KEY = 'deskpet-link', DATA = 'linh-command-center:v1', TIMER = 'linh-command-center:timer', TO = 'http://127.0.0.1:8778/study';
  var G = window.grove, on = false, lead = false, stopLead = null, offs = [], ctl = null, soonT = 0, laterT = 0, turnNo = 0;
  var done = [], bad = [], raw = null, sum = {}, last = '', info = { state: 'off', at: 0, n: 0, games: true }, tell = {};
  function saved() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function two(n) { return ('0' + n).slice(-2); }
  function day(d) { return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function list(x) { return Array.isArray(x) ? x.filter(function (i) { return i && typeof i === 'object' && !i.sample; }) : []; }
  function byDate(a, b) { return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0; }

  /* ---- what Deskpet gets to know: numbers, dates and short titles ---- */
  function tree() {      /* the name of the tree you have now, so the pet's hill can grow the same one */
    try { var L = window.look, d = G.store.getState(), n = new Date(), f = L.forest(d, G.state(d, n), day(n)); return f.id === 'valley' ? 'young' + Math.min(12, f.lv) : f.id + (f.awake ? '' : '0'); } catch (e) { return ''; }
  }
  /* today and the next three days with a time on them, so the phone can show your morning even before this page is open */
  function ahead(data) {
    var out = {}, i, d, k, n = 4, first = new Date(), last = new Date(), map, kinds = { 'class': 1, session: 1, exam: 1, google: 1 };
    if (!G || !G.events) return out;
    last.setDate(last.getDate() + n - 1);
    try { map = G.events(data, (data.settings || {}).showGoogleEvents ? G.cal.getState().events : [], day(first), day(last), new Set(Object.keys(kinds))); } catch (e) { return out; }
    for (i = 0; i < n; i++) {
      d = new Date(); d.setDate(d.getDate() + i); k = day(d);
      out[k] = (map.get(k) || []).slice(0, 10).map(function (e) { return { a: e.start ? two(e.start.getHours()) + ':' + two(e.start.getMinutes()) : e.time || '', b: e.end ? two(e.end.getHours()) + ':' + two(e.end.getMinutes()) : '', t: String(e.kind === 'session' ? e.title.split(' — ').slice(1).join(' ') || e.title : e.title || '').replace(' — ', ': ').slice(0, 70), c: String(e.course || '').slice(0, 30), k: e.kind, m: Math.round(e.duration || 0), x: e.kind === 'session' && !!e.done, id: e.kind === 'session' ? String(e.refId) : '' }; });
    }
    return out;
  }
  function longest(days) { var best = 0, run = 0, was = 0; Object.keys(days).sort().forEach(function (k) { var t = Math.round(Date.parse(k + 'T12:00:00Z') / 864e5); run = t === was + 1 ? run + 1 : 1; was = t; if (run > best) best = run; }); return best; }
  function summary(data, today) {
    var ok = list(data.sessions).filter(function (s) { return (s.status || 'completed') === 'completed'; }), days = {}, mins = 0, streak = 0, d = new Date();
    ok.forEach(function (s) { var k = day(new Date(s.startTime)); days[k] = 1; if (k === today) mins += +s.duration || 0; });
    if (!days[today]) d.setDate(d.getDate() - 1);
    while (days[day(d)]) { streak++; d.setDate(d.getDate() - 1); }
    var open = list(data.tasks).filter(function (t) { return t.status !== 'done'; }), tasks = open.filter(function (t) { return t.dueDate && t.dueDate <= today; }).sort(byDate);
    var some = open.filter(function (t) { return !t.dueDate; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var week = new Date(); week.setDate(week.getDate() - 7);
    var due = list(data.deadlines).filter(function (x) { return x.status !== 'done' && x.dueDate && x.dueDate >= day(week); }).sort(byDate);
    var real = !(data.ib && data.ib.sample), ticked = list(data.tasks).filter(function (t) { return t.status === 'done'; });
    return {
      days: ahead(data), did: ticked.filter(function (t) { return t.completedAt && day(new Date(t.completedAt)) === today; }).length,
      tot: real ? { mins: Math.round(ok.reduce(function (n, s) { return n + (+s.duration || 0); }, 0)), tasks: ticked.length, best: longest(days) } : {},
      day: today, tree: tree(), mins: mins, goal: (data.settings || {}).dailyStudyGoalMinutes || 0, streak: streak,
      count: tasks.length, late: tasks.filter(function (t) { return t.dueDate < today; }).length,
      tasks: tasks.concat(some).slice(0, 12).map(function (t) { return { id: String(t.id), t: String(t.title || '').slice(0, 70), c: String(t.category || '').slice(0, 30), d: t.dueDate || '' }; }),
      due: due.slice(0, 4).map(function (x) { return { t: String(x.title || '').slice(0, 70), c: String(x.course || '').slice(0, 30), d: x.dueDate }; })
    };
  }
  function timer(t) {
    if (!t || !t.open) return { stage: 'off' };
    var run = t.stage === 'focus' && t.startedAt, gone = run ? (t.pausedAt || Date.now()) - t.startedAt - (t.pausedTotal || 0) : 0, g = t.target || {};
    return { stage: String(t.stage), id: String(t.focusStartISO || ''), what: String(g.topic && g.topic !== g.subject ? (g.subject ? g.subject + ': ' : '') + g.topic : g.subject || '').slice(0, 70), min: t.focusMinutes || 0, left: Math.max(0, Math.round((t.focusMinutes || 0) * 60 - gone / 1000)), paused: !!t.pausedAt, done: t.focusedMinutes || 0 };
  }
  function post(path, body) {
    return fetch(TO + path, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined });
  }
  function send() {
    if (!on || !lead || info.state === 'game') return;
    try {
      var today = day(new Date()), text = localStorage.getItem(DATA);
      if (text !== raw || sum.day !== today) { raw = text; sum = summary(JSON.parse(text || '{}') || {}, today); }
      var t = timer(JSON.parse(localStorage.getItem(TIMER) || 'null')), same = JSON.stringify([sum, t.stage, t.id, t.what, t.min, t.paused, t.done]);
      if (same === last) return;
      last = same; var body = { timer: t }; for (var k in sum) body[k] = sum[k];
      post('', body).then(function (r) { if (!r.ok) throw 0; info.at = Date.now(); draw(); }).catch(function () { last = ''; });
    } catch (e) { }
  }
  function soon() { if (on && lead && !soonT) soonT = setTimeout(function () { soonT = 0; send(); }, 300); }

  /* ---- what Deskpet may ask for. Nothing outside this list can happen ---- */
  function act(c) {
    var s = G.store.getState(), t = G.timer.getState(), mine = String(t.focusStartISO || '') === c.timer;
    if (c.k === 'tick') { if (s.tasks.some(function (x) { return x.id === c.task && x.status !== 'done'; })) s.toggleTask(c.task); }
    else if (c.k === 'session') {
      var id = 'ss_dp' + c.id, name = String(c.sub || ''), course = s.courses.filter(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })[0];
      if (s.sessions.some(function (x) { return x.id === id && x.status === 'completed'; })) return;      /* saved already */
      var v = { subject: course ? course.name : name || 'Personal', topic: String(c.what || 'Focus session') }, how = c.rate === 'easy' || c.rate === 'okay' || c.rate === 'difficult' ? c.rate : undefined;
      if (c.plan && s.sessions.some(function (x) { return x.id === c.plan && x.status !== 'completed'; })) id = c.plan;      /* it was already in the plan */
      if (!s.sessions.some(function (x) { return x.id === id; })) s.addSession({ id: id, subject: v.subject, topic: v.topic, startTime: c.start, duration: c.min, studyMethod: 'active-recall', status: 'planned' });
      s.completeSession({ sessionId: id, subject: v.subject, topic: v.topic, method: 'active-recall', minutes: c.min, startedAt: c.start, difficulty: how });
    }
    else if (c.k === 'pause') { if (mine && t.stage === 'focus') t.pause(); }
    else if (c.k === 'resume') { if (mine && t.stage === 'focus') t.resume(); }
    else if (c.k === 'finish') { if (mine && t.stage === 'focus') t.finish(); }
    else if (c.k === 'rate') { if (mine && t.stage === 'rating' && /^(easy|okay|difficult)$/.test(c.v)) t.rate(c.v, ''); }
  }
  /* one request that Deskpet keeps open until there is something to do, so nothing has to be checked every few seconds */
  function wait(hi) {
    if (!on || !lead) return;
    clearTimeout(laterT); var me = ++turnNo, a = done, b = bad, body = { done: a, bad: b }, k; done = []; bad = []; if (hi) body.hi = true; for (k in tell) body[k] = tell[k]; tell = {};
    post('/wait', body).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (r) {
      if (!on || me !== turnNo) return;
      if (r.off) { turn(false, true); return; }
      info.games = r.games; info.n = r.n; if (r.fed >= 100) fed(); cards(r); info.at = Date.now();
      if (r.rest) { info.state = 'game'; draw(); later(r.rest * 1000); return; }
      if (info.state !== 'on') { info.state = 'on'; last = ''; }
      (r.do || []).forEach(function (c) { try { act(c); done.push(c.id); } catch (e) { bad.push(c.id); } });
      draw(); send();
      /* say "done" only after the page has written it down */
      if (done.length || bad.length) setTimeout(function () { if (me === turnNo) wait(); }, 250); else wait();
    }).catch(function () {
      done = a.concat(done); bad = b.concat(bad); for (k in body) if (k === 'games' || k === 'on') if (!(k in tell)) tell[k] = body[k];
      if (!on || me !== turnNo) return; info.state = 'gone'; last = ''; draw(); later(45000);
    });
  }
  function fed() { var g = G.store.getState().ib.grove; if (!(g.berries >= 100)) G.patch('grove', { berries: 100 }); }      /* a hundred berries for the pet: that grows a tree */
  /* flashcards: how many you did in Anki on each day. They count as work, so the tree grows. Saved every tenth card or every few minutes, not on each one */
  var cardsAt = 0;
  function cards(r) {
    var c = r.cards && typeof r.cards === 'object' ? r.cards : null, now = JSON.stringify(c), have = G.store.getState().ib.grove.anki || {}, a = r.anki || {}, add = {}, big = false, some = false;
    if (now !== JSON.stringify(window.deskpetCards || null)) { window.deskpetCards = c; window.dispatchEvent(new Event('deskpet-cards')); }
    Object.keys(a).forEach(function (d) { var n = Math.min(9999, Math.floor(+a[d] || 0)), was = +have[d] || 0; if (!/^\d{4}-\d\d-\d\d$/.test(d) || n <= was) return; add[d] = n; some = true; if (Math.floor(n / 10) > Math.floor(was / 10)) big = true; });
    if (!some || !big && Date.now() - cardsAt < 240000 || !(window.look && window.look.ready && window.look.ready(G.cloud.getState()))) return;
    cardsAt = Date.now(); G.patch('grove', { anki: Object.assign({}, have, add) });
  }
  function later(ms) { clearTimeout(laterT); laterT = setTimeout(function () { laterT = 0; wait(true); }, ms); }

  /* ---- switching on and off ---- */
  function heard(e) {      /* another tab saved something: take it over, so two open tabs never undo each other */
    if (e.key === KEY) { turn(e.newValue === '1', true); return; }
    if (e.key !== DATA && e.key !== TIMER || !e.newValue) return;
    try {
      var d = JSON.parse(e.newValue);
      if (e.key === TIMER) G.timer.setState(d);
      else if (Array.isArray(d.tasks) && Array.isArray(d.sessions)) G.store.setState(d);
    } catch (x) { }
    soon();
  }
  function turn(v, quiet) {
    if (v === on) { draw(); return; }
    on = v; turnNo++; try { v ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch (e) { }
    if (v) {
      ctl = new AbortController(); info.state = 'start'; last = ''; raw = null; if (!quiet) tell.on = true;
      if (!G) { info.state = 'old'; lead = true; var iv = setInterval(send, 3000); offs = [function () { clearInterval(iv); }]; send(); draw(); return; }
      offs = [G.store.subscribe(soon), G.timer.subscribe(soon)]; window.addEventListener('storage', heard);
      /* only one tab talks to Deskpet; the next one takes over when it closes */
      var go = function () { lead = true; send(); wait(true); return new Promise(function (r) { stopLead = r; }); };
      if (navigator.locks) navigator.locks.request('deskpet-link', { signal: ctl.signal }, go).catch(function () { }); else go();
    } else {
      offs.forEach(function (f) { f(); }); offs = []; window.removeEventListener('storage', heard); clearTimeout(soonT); clearTimeout(laterT); soonT = laterT = 0;
      window.deskpetCards = null; window.dispatchEvent(new Event('deskpet-cards')); ctl.abort(); ctl = null; if (stopLead) stopLead(); stopLead = null; lead = false; info.state = 'off';
      if (!quiet) fetch(TO + '/wait', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ on: false, done: done }) }).catch(function () { });      /* one goodbye, so the phone knows */
      done = [];
    }
    draw();
  }

  /* ---- Settings > Deskpet ---- */
  var box = null, seen = null;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function tick(text, change) {
    var l = el('label', 'flex items-center gap-2 text-sm'), i = el('input', 'h-4 w-4 accent-[rgb(var(--forest))]'); i.type = 'checkbox'; i.onchange = function () { change(i.checked); }; l.appendChild(i); l.appendChild(document.createTextNode(text)); l.input = i; return l;
  }
  function build() {
    var card = el('section', 'card grid gap-5 p-5 md:grid-cols-[220px_1fr] md:gap-8 md:p-6'), a = el('div'), b = el('div', 'min-w-0 space-y-4'), ref = document.querySelector('main h2.font-semibold');
    if (ref && ref.parentNode && ref.parentNode.parentNode) card.className = ref.parentNode.parentNode.className;
    card.id = 'deskpet-settings'; a.appendChild(el('h2', 'font-semibold', 'Deskpet')); a.appendChild(el('p', 'mt-1 text-sm text-ink-3', 'Links this page to the pet on your phone. Works in the browser on the PC that runs Deskpet.'));
    box = { card: card, on: tick('Link with Deskpet', function (v) { turn(v); }), games: tick('Pause the link while a game is open', function (v) { info.games = v; tell.games = v; if (on && lead) wait(true); draw(); }), note: el('p', 'text-sm text-ink-2'), wait: el('p', 'text-sm text-ink-2') };
    [box.on, box.games, box.note, box.wait].forEach(function (x) { b.appendChild(x); }); box.note.setAttribute('role', 'status'); card.appendChild(a); card.appendChild(b); return card;
  }
  function draw() {
    if (!box || !box.card.isConnected) return;
    var at = info.at ? new Date(info.at) : null, time = at ? two(at.getHours()) + ':' + two(at.getMinutes()) : '';
    box.on.input.checked = on; box.games.input.checked = info.games; box.games.input.disabled = !on; box.games.style.opacity = on ? '' : '.5';
    box.note.textContent = { off: 'Off. This page sends nothing and checks nothing. Focus sessions from your phone wait in Deskpet until you turn it back on.', start: lead ? 'Connecting…' : 'On. Another open tab is doing the talking.', on: 'Connected. Last heard from Deskpet at ' + time + '.', game: 'Paused while a game is open. It carries on by itself afterwards.', gone: 'Deskpet isn\'t answering on this PC. Trying again every 45 seconds.', old: 'Connected one way only. Your phone can see your tasks but not tick them off.' }[info.state];
    box.wait.textContent = on && info.state !== 'start' && info.state !== 'old' ? info.n ? info.n + (info.n === 1 ? ' focus session is' : ' focus sessions are') + ' waiting to be saved here.' : 'Nothing is waiting.' : '';
  }
  function place() {
    if (seen) { seen.disconnect(); seen = null; }
    if (location.hash !== '#preferences') return;
    function put() {
      var h = document.querySelectorAll('main h2.font-semibold'), last = h[h.length - 1], list = last && last.parentNode.parentNode.parentNode;
      if (h.length < 4 || !list) return false;
      if (!document.getElementById('deskpet-settings')) list.insertBefore(build(), last.parentNode.parentNode.nextSibling);
      draw(); return true;
    }
    if (put()) return;
    seen = new MutationObserver(function () { if (put() && seen) { seen.disconnect(); seen = null; } }); seen.observe(document.body, { childList: true, subtree: true });
  }
  window.addEventListener('hashchange', function () { setTimeout(place, 0); });

  var want = saved();
  try {
    var q = new URLSearchParams(location.search), v = q.get('deskpet');
    if (v) { want = !(v === 'off' || v === '0'); q.delete('deskpet'); history.replaceState(history.state, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); if (!want) localStorage.removeItem(KEY); }
  } catch (e) { }
  if (want) turn(true, true);
  place();
})();
