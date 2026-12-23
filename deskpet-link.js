/* Shows your studying on Deskpet, the pet on your old phone.
   Does nothing unless this browser was opened once with ?deskpet=1 at the end of the address (?deskpet=off stops it).
   It only reads, never changes, what Study Grove saved, and only sends to this same computer (127.0.0.1). */
(function () {
  var KEY = 'deskpet-link', TO = 'http://127.0.0.1:8778/study';
  try {
    var q = new URLSearchParams(location.search), v = q.get('deskpet');
    if (v) {
      if (v === 'off' || v === '0') localStorage.removeItem(KEY); else localStorage.setItem(KEY, '1');
      q.delete('deskpet');
      history.replaceState(history.state, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
    }
    if (localStorage.getItem(KEY) !== '1') return;
  } catch (e) { return; }

  var raw = null, sum = {}, last = '', sentAt = 0, wait = 0;
  function two(n) { return ('0' + n).slice(-2); }
  function day(d) { return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function list(x) { return Array.isArray(x) ? x.filter(function (i) { return i && typeof i === 'object' && !i.sample; }) : []; }
  function byDate(a, b) { return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0; }

  function summary(data, today) {
    var done = list(data.sessions).filter(function (s) { return (s.status || 'completed') === 'completed'; }), days = {}, mins = 0, streak = 0, d = new Date();
    done.forEach(function (s) { var k = day(new Date(s.startTime)); days[k] = 1; if (k === today) mins += +s.duration || 0; });
    if (!days[today]) d.setDate(d.getDate() - 1);
    while (days[day(d)]) { streak++; d.setDate(d.getDate() - 1); }
    var tasks = list(data.tasks).filter(function (t) { return t.status !== 'done' && t.dueDate && t.dueDate <= today; }).sort(byDate);
    var week = new Date(); week.setDate(week.getDate() - 7);
    var due = list(data.deadlines).filter(function (x) { return x.status !== 'done' && x.dueDate && x.dueDate >= day(week); }).sort(byDate);
    return {
      day: today, mins: mins, goal: (data.settings || {}).dailyStudyGoalMinutes || 0, streak: streak,
      count: tasks.length, late: tasks.filter(function (t) { return t.dueDate < today; }).length,
      tasks: tasks.slice(0, 3).map(function (t) { return { t: String(t.title || '').slice(0, 70) }; }),
      due: due.slice(0, 4).map(function (x) { return { t: String(x.title || '').slice(0, 70), c: String(x.course || '').slice(0, 30), d: x.dueDate }; })
    };
  }
  function timer(t) {
    if (!t || !t.open) return { stage: 'off' };
    var on = t.stage === 'focus' && t.startedAt, gone = on ? (t.pausedAt || Date.now()) - t.startedAt - (t.pausedTotal || 0) : 0, g = t.target || {};
    return { stage: String(t.stage), id: String(t.focusStartISO || ''), what: String(g.topic && g.topic !== g.subject ? (g.subject ? g.subject + ': ' : '') + g.topic : g.subject || '').slice(0, 70), min: t.focusMinutes || 0, left: Math.max(0, Math.round((t.focusMinutes || 0) * 60 - gone / 1000)), paused: !!t.pausedAt, done: t.focusedMinutes || 0 };
  }
  function tick() {
    try {
      var now = Date.now(), today = day(new Date()), text = localStorage.getItem('linh-command-center:v1');
      if (now < wait) return;
      if (text !== raw || sum.day !== today) { raw = text; sum = summary(JSON.parse(text || '{}') || {}, today); }
      var t = timer(JSON.parse(localStorage.getItem('linh-command-center:timer') || 'null'));
      var same = JSON.stringify([sum, t.stage, t.id, t.what, t.min, t.paused, t.done]);
      if (same === last && now - sentAt < 20000) return;
      last = same; sentAt = now;
      var body = { timer: t }; for (var k in sum) body[k] = sum[k];
      fetch(TO, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) }).catch(function () { wait = Date.now() + 45000; last = ''; });
    } catch (e) { wait = Date.now() + 60000; }
  }
  setInterval(tick, 2000); tick();
})();
