/* Study Grove's look: five places, the view behind them, and Today. It draws with the page's own React and saves with the page's own functions.
   Switch it off in Settings > Look and the page is exactly as it was built. */
(function () {
  const L = window.look = window.look || {}, KEY = 'study-grove:look';
  const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = o => { try { localStorage.setItem(KEY, JSON.stringify({ ...saved(), ...o })); } catch { } };
  let g, R, h;
  L.saved = saved; L.save = save;

  /* ---------- places ---------- */
  const PLACES = [
    { id: 'today', name: 'Today', tabs: [['home', 'Today']] },
    { id: 'plan', name: 'Plan', tabs: [['plan', 'Trail'], ['calendar', 'Calendar'], ['tasks', 'Tasks'], ['deadlines', 'Deadlines']] },
    { id: 'subjects', name: 'Subjects', tabs: [['courses', 'Subjects'], ['results', 'Results'], ['points', 'Points'], ['study', 'Revision'], ['slides', 'Notes and slides'], ['notes', 'Notebook']] },
    { id: 'diploma', name: 'Diploma', tabs: [['core', 'IA, EE, TOK, CAS'], ['exams', 'Exams'], ['uni', 'University']] },
    { id: 'grove', name: 'Grove', tabs: [['grove', 'Treehouse'], ['trees', 'Trees'], ['games', 'Games']] }
  ];
  const FULL = ['home', 'plan', 'grove'];
  const ORDER = PLACES.flatMap(p => p.tabs.map(t => t[0])), at = r => ORDER.includes(r) ? ORDER.indexOf(r) : 99;      /* Settings is at the far right */
  const placeOf = r => PLACES.find(p => p.tabs.some(t => t[0] === r));
  const ICON = {
    today: 'M12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6L6 6M18 18l1.4 1.4M19.4 4.6L18 6M6 18l-1.4 1.4', plan: 'M4 20c8 0 2-8 9-9M16 11V3l5 2.500l-5 2.500M4 20h.01M9 17h.01',
    subjects: 'M4 4h5v16H4zM9 4h5v16H9zM15.500 5l4-1l3 15l-4 1z', diploma: 'M2 9l10-5l10 5l-10 5zM6 11.500v5c3 3 9 3 12 0v-5M22 9v6', grove: 'M12 21v-7M12 3a5 5 0 0 1 5 5a4 4 0 0 1-1 7H8a4 4 0 0 1-1-7a5 5 0 0 1 5-5',
    search: 'M10.500 4a6.500 6.500 0 1 0 0 13a6.500 6.500 0 0 0 0-13M15.500 15.500L21 21', add: 'M12 5v14M5 12h14', settings: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 0 0 0-5M8 14.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 0 0 0-5', close: 'M6 6l12 12M18 6L6 18'
  };
  const Icon = ({ n }) => h('svg', { viewBox: '0 0 24 24', width: 22, height: 22, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: ICON[n] }));
  L.Icon = p => h(Icon, p);

  /* ---------- time of day and theme ---------- */
  L.when = d => { const s = saved().when; if (s && s !== 'auto') return s; const t = d.getHours(); return t >= 6 && t < 18 ? 'day' : t >= 18 && t < 23 ? 'night' : 'midnight'; };
  L.theme = () => L.themes[L.current] || L.themes.valley;
  L.current = L.themes[saved().tree] ? saved().tree : 'valley';
  const listeners = new Set(); let version = 0;
  L.repaint = () => { const w = L.when(new Date()); L.now = w; L.paint(L.theme()[w]); version++; listeners.forEach(f => f()); };
  const useVersion = () => R.useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f); }, () => version);
  const useSize = () => { const [s, set] = R.useState([innerWidth, innerHeight]); R.useEffect(() => { let t; const f = () => { clearTimeout(t); t = setTimeout(() => set([document.documentElement.clientWidth, innerHeight]), 60); }; f(); addEventListener('resize', f); return () => { clearTimeout(t); removeEventListener('resize', f); }; }, []); return s; };
  L.useVersion = useVersion; L.useSize = useSize;
  const Scene = p => {
    const v = useVersion(), html = R.useMemo(() => L.scene({ tree: L.current, when: L.now, theme: L.themes[p.tree || L.current][p.when || L.now], ...p }), [v, JSON.stringify(p)]);
    return h(R.Fragment, null, h('div', { className: 'lk-scene', style: { height: p.H }, dangerouslySetInnerHTML: { __html: html } }), p.band ? null : h(L.Air, { W: p.W, H: p.H, ground: p.ground, x: p.x, size: p.size, phone: p.phone, tree: p.tree || L.current, when: p.when || L.now }));
  };

  L.Scene = Scene;

  /* ---------- top bar ---------- */
  const link = (route, props, ...kids) => h('a', { href: '#' + route, onClick: e => { e.preventDefault(); g.go(route); }, ...props }, ...kids);
  function Nav() {
    const route = g.route(), place = placeOf(route), badges = g.badges(), data = g.data(), [W] = useSize(), hidden = new Set((data.settings.navLayout || []).filter(r => r.hidden).map(r => r.route)), ui = g.ui.getState();
    const was = R.useRef(null); if (was.current !== null && was.current !== route) L.leave();   /* the old page is still on screen here */
    R.useLayoutEffect(() => { const d = document.documentElement; d.dataset.lkRoute = route; d.classList.toggle('lk-full', FULL.includes(route)); const from = was.current; was.current = route; const id = requestAnimationFrame(() => L.arrive(route, from === null ? 0 : Math.sign(at(route) - at(from)))); return () => cancelAnimationFrame(id); }, [route]);   /* the page itself is drawn just after the menu */
    const count = p => p.tabs.reduce((n, t) => n + (hidden.has(t[0]) ? 0 : badges[t[0]] || 0), 0);
    const tabs = place && !['home', 'grove'].includes(route) ? place.tabs.filter(t => t[0] === route || !hidden.has(t[0])) : [];
    const places = cls => h('nav', { className: cls, 'aria-label': 'Main' }, PLACES.map((p, i) => link(p.tabs[0][0], { key: p.id, className: 'lk-place', 'aria-current': p === place ? 'page' : undefined, title: `${p.name} (${i + 1})` }, h(Icon, { n: p.id }), h('span', null, p.name), count(p) > 0 && p.id === 'plan' ? h('b', { 'aria-label': `${count(p)} due` }, count(p)) : null)));
    const tool = (n, label, run, on) => h('button', { type: 'button', className: 'lk-tool', 'aria-label': label, title: label, 'aria-current': on ? 'page' : undefined, onClick: run }, h(Icon, { n }));
    return h(R.Fragment, null,
      !['home', 'grove'].includes(route) && h(Scene, { band: true, W, H: W < 760 ? 156 : 190, ground: (tabs.length ? 150 : 112) - (W < 760 ? 32 : 0), x: W * .8, size: .4, level: 0 }),
      h('header', { className: 'lk-top' },
        link('home', { className: 'lk-mark' }, data.settings.name ? `${data.settings.name}'s Grove` : 'Study Grove'), places('lk-places'),
        h('div', { className: 'lk-tools' }, tool('search', 'Search (Ctrl K)', () => ui.setCommand(true)), tool('add', 'Add something', () => ui.setQuickAdd(true)), tool('settings', 'Settings', () => g.go('preferences'), route === 'preferences'))),
      tabs.length > 1 && h('nav', { className: 'lk-tabs', 'aria-label': place.name }, h('div', null, tabs.map(t => link(t[0], { key: t[0], 'aria-current': t[0] === route ? 'page' : undefined }, t[1], badges[t[0]] ? h('b', null, badges[t[0]]) : null)))),
      places('lk-bottom'), h(L.Keeper));
  }
  const typing = e => { const t = e.target; return e.ctrlKey || e.metaKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) || document.querySelector('[role=dialog], dialog[open]'); };
  const keys = e => { const i = '12345'.indexOf(e.key); if (e.key.length !== 1 || i < 0 || typing(e)) return; e.preventDefault(); g.go(PLACES[i].tabs[0][0]); };

  /* ---------- shared bits ---------- */
  const pad = n => String(n).padStart(2, '0'), hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const long = m => { m = Math.round(m); const a = Math.floor(m / 60), b = m % 60; return a ? (b ? `${a} h ${b} min` : `${a} h`) : `${b} min`; };
  const away = n => n < -1 ? `${-n} days late` : n === -1 ? '1 day late' : n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 21 || n > 69 ? `${n} days` : `${Math.round(n / 7)} weeks`;
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b || a + 's'}`;
  L.fmt = { hm, long, away, plural };
  /* everything with a date still ahead: deadlines, tests, IA, EE and TOK steps, and the exams */
  L.stops = (data, now) => {
    const out = [], ui = g.ui.getState(), name = id => (data.courses.find(c => c.id === id) || {}).name || '', add = (id, title, due, run, kind) => due && out.push({ id, title, n: g.days(due, now), due, run, kind });
    data.deadlines.forEach(d => d.status !== 'done' && add('d' + d.id, d.title, d.dueDate, () => ui.openModal({ kind: 'deadline', id: d.id }), d.type));
    const steps = (list, label) => (list || []).forEach(m => !m.done && add('m' + m.id, `${label}: ${m.label}`, m.due, () => g.go('core'), 'step'));
    data.ib.ias.forEach(i => steps(i.milestones, `${name(i.subjectId)} IA`.trim())); steps(data.ib.ee.milestones, 'EE'); steps(data.ib.tok.milestones, 'TOK');
    if (data.ib.examStart && g.days(data.ib.examStart, now) >= 0) add('exams', `${data.ib.examSession || 'IB'} exams`, data.ib.examStart, () => g.go('exams'), 'exams');
    return out.sort((a, b) => a.due.localeCompare(b.due));
  };
  L.care = (data, now) => {
    const s = g.state(data, now), o = data.ib.grove, key = g.key(now);
    return {
      s, water: () => s.watered || (L.rainOn(), g.patch('grove', { waterDays: [...o.waterDays, key].slice(-400) }), g.toast(`Watered. +3 growth, +${3 + s.upgrades.rain * 5} acorns`, { tone: 'success' })),
      pick: () => { if (!s.fruit.length) return; L.dropFruit(s.fruit.length); const n = s.fruit.reduce((a, f) => a + f.value, 0); g.patch('grove', { harvested: s.fruitTotal, harvestedAcorns: (o.harvestedAcorns || 0) + n }); g.toast(`Picked ${s.fruit.length} fruit: +${n} acorns`, { tone: 'success' }); }
    };
  };
  L.Care = ({ care }) => h('div', { className: 'lk-care' }, care.s.fruit.length ? h('button', { type: 'button', onClick: care.pick }, `Pick ${care.s.fruit.length} fruit`) : null, care.s.watered ? null : h('button', { type: 'button', onClick: care.water }, 'Water the tree'));

  /* ---------- Today ---------- */
  const minutesFor = s => ({ '25/5': 25, '50/10': 50 })[s.focusPreset] || s.customFocusMinutes || 25;
  function begin(n, data, minutes) {
    const T = g.timer.getState(), id = n ? n.id : '', kind = id.split('-')[0], ref = id.slice(kind.length + 1); if (T.open) return T.setMinimized(false);
    if (kind === 'tp') g.startTopic(n.topicId, { minutes });
    else if (kind === 'd') g.startDeadline(ref, minutes);
    else { const t = kind === 't' && data.tasks.find(t => t.id === ref); T.openTimer(t ? { subject: t.category, topic: t.title, method: 'practice-problems', taskId: ref, plannedMinutes: minutes } : { subject: n ? n.title.split(':')[0] : 'Focus', topic: n ? n.title.split(':').slice(1).join(':').trim() || n.reason : 'Deep work', method: 'practice-problems', plannedMinutes: minutes }); }
    if (g.timer.getState().stage === 'setup') g.timer.getState().start();
  }
  function useDay(data, now) {
    const google = g.cal(s => s.events), busy = g.busy(now), key = g.key(now);
    return R.useMemo(() => {
      const plan = g.plan(data, now, busy), all = [], rows = [], ui = g.ui.getState(), color = n => { const c = data.courses.find(c => c.name === n); return L.block(c ? g.COLORS[c.color] || '#6b7a86' : '#6b7a86'); };
      (g.events(data, data.settings.showGoogleEvents ? google : [], key, key, new Set(['class', 'google', 'exam'])).get(key) || []).forEach(e => {
        let start = e.start, open = e.kind === 'google' ? () => g.go('calendar') : () => ui.openModal({ kind: e.kind === 'class' ? 'class' : 'deadline', id: e.refId });
        if (!start && e.kind === 'exam' && e.time) { start = new Date(now); start.setHours(...e.time.split(':').map(Number), 0, 0); }
        start ? rows.push({ key: e.id, start, end: e.end, title: e.title.replace(' — ', ': '), color: color(e.course), open }) : all.push({ key: e.id, title: e.title, open });
      });
      plan.blocks.forEach(b => { const end = new Date(b.start.getTime() + b.duration * 6e4), done = b.status === 'completed'; rows.push({ key: b.key, start: b.start, end, title: `${b.subject}: ${b.topic}`, color: color(b.subject), done, draft: !b.sessionId, study: true, open: () => done ? b.sessionId && ui.openModal({ kind: 'session', id: b.sessionId }) : g.startBlock(b) }); });
      return { plan, all, rows: rows.sort((a, b) => a.start - b.start) };
    }, [data, google, busy, key, Math.floor(now / 6e4)]);
  }
  L.useDay = useDay;
  function Day({ data, now, day }) {
    const rows = day.rows, at = rows.findIndex(r => (r.end || r.start) > now), out = [], line = h('li', { key: 'now', className: 'lk-now', 'aria-label': `Now, ${hm(now)}` });
    rows.forEach((r, i) => {
      if (i === at) out.push(line); const m = r.end ? (r.end - r.start) / 6e4 : 30;
      out.push(h('li', { key: r.key, className: r.done || (r.end && r.end <= now) ? 'past' : '' }, h('time', null, hm(r.start)), h('button', { type: 'button', className: r.draft ? 'draft' : '', style: { '--c': r.color, minHeight: Math.max(34, Math.min(58, 14 + m * .6)) }, onClick: r.open, title: r.study && !r.done ? 'Start this session' : undefined }, h('span', null, r.title))));
    });
    if (rows.length && at < 0) out.push(line);
    const p = day.plan;
    return h('section', { className: 'lk-day' },
      h('header', null, h('h2', null, now.toLocaleDateString('en-GB', { weekday: 'long' })), h('p', null, `${long(p.completedMinutes)} studied of ${long(p.realisticMinutes)}`)),
      day.all.map(e => h('button', { key: e.key, type: 'button', className: 'lk-allday', onClick: e.open }, e.title)),
      rows.length ? h('ol', null, out) : h('p', { className: 'lk-empty' }, 'No classes or sessions today.', h('button', { type: 'button', onClick: () => g.ui.getState().openModal({ kind: 'session', defaults: { date: g.key(now) } }) }, 'Plan a session')),
      p.hasSuggestions && h('footer', null, h('span', null, 'Dashed ones are suggestions.'), h('button', { type: 'button', onClick: () => { g.store.getState().savePlan(p.blocks); g.toast('Study plan saved to your calendar', { tone: 'success' }); } }, 'Keep this plan')));
  }
  /* what Anki says, through Deskpet on this PC */
  function useCards() { const [, set] = R.useState(0); R.useEffect(() => { const f = () => set(n => n + 1); window.addEventListener('deskpet-cards', f); return () => window.removeEventListener('deskpet-cards', f); }, []); return window.deskpetCards || null; }
  L.cardLine = (c, saved) => { const n = x => (+x || 0).toLocaleString('en-GB'), done = Math.max(+(c && c.done) || 0, +saved || 0), bits = []; if (c && c.on && c.left > 0) bits.push(`${n(c.left)} ${c.left === 1 ? 'card' : 'cards'} due in Anki`); if (done) bits.push(`${n(done)} ${bits.length ? 'done' : done === 1 ? 'card done' : 'cards done'} today`); return bits.join(', '); };
  /* study topics whose next review has come round again; ticking one plans the review after it */
  const dueAgain = (data, now) => {
    const inTask = new Set(g.priorities(data, now, 99).open.filter(p => p.kind === 'task').map(p => p.topicId));   /* a task about the same topic already stands for it */
    return data.topics.filter(t => t.nextReview && g.days(t.nextReview, now) <= 0 && t.lastReviewed !== g.key(now) && !inTask.has(t.id)).sort((a, b) => a.nextReview.localeCompare(b.nextReview)).map(t => ({ key: 'again' + t.id, kind: 'study', refId: t.id, topicId: t.id, course: t.subject, name: t.topic, minutes: t.estimatedMinutes, late: g.days(t.nextReview, now) }));
  };
  const againRow = p => { const t = p.name; return h('li', { key: p.key, className: 'lk-again' },
    h('input', { type: 'checkbox', checked: false, onChange: () => g.finish(p), 'aria-label': `${p.course}: ${t}, reviewed` }),
    h('button', { type: 'button', onClick: () => g.ui.getState().openModal({ kind: 'topic', id: p.topicId }) }, h('span', null, `${p.course}: ${t}`), h('small', null, p.late < 0 ? `Review ${away(p.late)}` : 'Review today')),
    h('button', { type: 'button', className: 'go', 'aria-label': `Start ${p.course}: ${t}`, onClick: () => g.startTopic(p.topicId) }, 'Start')); };
  const Tasks = Old => function TasksWithReviews() {
    const data = g.data(), again = dueAgain(data, g.now());
    return h(R.Fragment, null, h(Old), again.length ? h('section', { className: 'lk-todo lk-reviews' }, h('header', null, h('h2', null, 'Time to review again'), link('study', null, 'All topics')), h('ul', null, again.map(againRow))) : null);
  };
  function Todo({ data, now }) {
    const [text, setText] = R.useState(''), key = g.key(now), cards = L.cardLine(useCards(), (data.ib.grove.anki || {})[key]), rank = { high: 0, medium: 1, low: 2 };
    const open = data.tasks.filter(t => t.status !== 'done' && (!t.dueDate || g.days(t.dueDate, now) <= 2)).sort((a, b) => (a.dueDate || '9').localeCompare(b.dueDate || '9') || rank[a.priority] - rank[b.priority]);
    const again = dueAgain(data, now), done = data.tasks.filter(t => t.status === 'done' && t.completedAt && g.key(new Date(t.completedAt)) === key), later = data.tasks.filter(t => t.status !== 'done').length - open.length;
    const used = t => { const m = L.spent(t, data); return m ? h('small', null, t.estimatedMinutes ? `${long(m)} of ${long(t.estimatedMinutes)}` : `${long(m)} so far`) : null; };
    const row = t => { const n = t.dueDate ? g.days(t.dueDate, now) : null, d = t.status === 'done'; return h('li', { key: t.id, className: d ? 'done' : '' }, h('input', { type: 'checkbox', checked: d, onChange: () => g.tick(t.id), 'aria-label': `${t.title}, done` }), h('button', { type: 'button', onClick: () => g.ui.getState().openModal({ kind: 'task', id: t.id }) }, t.title, !d && used(t)), !d && n !== null && n !== 0 ? h('span', { className: n < 0 ? 'late' : '' }, away(n)) : null); };
    const add = e => { e.preventDefault(); const title = text.trim(); if (!title) return; g.store.getState().addTask({ title, dueDate: key }); setText(''); };
    return h('section', { className: 'lk-todo' }, h('header', null, h('h2', null, 'To do'), later > 0 && link('tasks', null, `${later} later`)),
      h('form', { onSubmit: add }, h('input', { value: text, onChange: e => setText(e.target.value), placeholder: 'Add a task for today', 'aria-label': 'Add a task for today', enterKeyHint: 'done' }), text.trim() && h('button', null, 'Add')),
      h('ul', null, open.map(row), again.map(againRow), done.map(row)), !open.length && !again.length && h('p', { className: 'lk-empty' }, done.length ? 'All done for today.' : 'Nothing to do today.'), cards && h('p', { className: 'lk-cardline' }, cards));
  }
  function Coming({ data, now }) {
    const all = L.stops(data, now), show = all.slice(0, 7);
    return h('section', { className: 'lk-coming' }, h('header', null, h('h2', null, 'Coming up'), link('plan', null, all.length > show.length ? `${all.length - show.length} more on the trail` : 'See the trail')),
      show.length ? h('ul', null, show.map(s => h('li', { key: s.id }, h('button', { type: 'button', onClick: s.run }, h('span', null, s.title), h('span', { className: s.n < 0 ? 'late' : '' }, away(s.n)))))) : h('p', { className: 'lk-empty' }, 'No deadlines ahead.', h('button', { type: 'button', onClick: () => g.ui.getState().openModal({ kind: 'deadline' }) }, 'Add a deadline')));
  }
  function Hero({ data, now, day, care }) {
    const list = R.useMemo(() => g.nextUp(data, now), [data, Math.floor(now / 6e4)]), [i, setI] = R.useState(0), n = list[i % (list.length || 1)], T = g.timer(), min = minutesFor(data.settings);
    const cur = day.rows.find(r => !r.study && r.start <= now && r.end > now), nxt = day.rows.find(r => r.start > now && !r.draft), running = T.open && T.target && (T.stage === 'focus' || T.stage === 'break');
    const free = cur ? `${cur.title} until ${hm(cur.end)}.` : nxt ? `You're free until ${hm(nxt.start)}.` : '';
    if (running) { const left = T.startedAt ? T.focusMinutes * 6e4 - ((T.pausedAt || Date.now()) - T.startedAt - T.pausedTotal) : 0; return h('div', { className: 'lk-hero' }, h('h1', null, T.stage === 'break' ? 'Time for a break' : T.target.topic), h('p', null, T.stage === 'break' ? 'Stand up, drink some water.' : T.pausedAt ? `${T.target.subject}, paused.` : `${T.target.subject}, until ${hm(new Date(Date.now() + left))}.`), h('div', { className: 'lk-go' }, h('button', { type: 'button', className: 'main', onClick: () => T.setMinimized(false) }, 'Open the timer'))); }
    return h('div', { className: 'lk-hero' }, h('h1', { className: n && n.title.length > 44 ? 'long' : '' }, n ? n.title : 'Nothing urgent today'), h('p', null, [n ? n.reason : 'A good time to get ahead on an IA, or to rest.', free].filter(Boolean).join(' ')),
      h('div', { className: 'lk-go' }, h('button', { type: 'button', className: 'main', onClick: () => begin(n, data, min) }, `Start ${min} minutes`), n && !/^(t|d|tp)-/.test(n.id) && h('button', { type: 'button', onClick: () => g.go(n.route) }, 'Open it'), list.length > 1 && h('button', { type: 'button', onClick: () => setI(i + 1) }, 'Something else')));
  }
  function More({ data }) {
    const [open, set] = R.useState(!!saved().more), skip = ['nextup', 'grove', 'today', 'priorities', 'due'], cards = g.homeRows(data.settings.homeLayout).filter(r => !r.hidden && !skip.includes(r.id)), box = R.useRef(null);
    const flip = () => { save({ more: !open }); set(!open); if (!open) setTimeout(() => box.current && box.current.scrollIntoView({ behavior: L.moving() ? 'smooth' : 'auto' }), 30); };
    return h('div', { className: 'lk-more' }, h('button', { type: 'button', 'aria-expanded': open, onClick: flip }, open ? 'Show less' : 'Check-in, quests, results and more'),
      open && h('div', { ref: box, className: 'lk-cards' }, cards.map(r => { const C = g.HOME_CARDS.find(c => c.id === r.id).Comp; return h('div', { key: r.id, className: r.span >= 7 ? 'wide' : '' }, h(C, {})); })));
  }
  function Today() {
    useVersion(); const data = g.data(), now = g.now(), day = useDay(data, now), care = L.care(data, now), [W, H] = useSize(), panel = R.useRef(null), [box, setBox] = R.useState(null), phone = W < 760;
    R.useLayoutEffect(() => { const el = panel.current; if (!el) return; const f = () => { const r = el.getBoundingClientRect(), t = Math.round(r.top + scrollY), b = Math.round(r.bottom + scrollY); setBox(o => o && o.t === t && o.b === b ? o : { t, b }); }; f(); const w = new ResizeObserver(f); w.observe(el); return () => w.disconnect(); }, [W, H]);
    const st = care.s.stage, { f, facts } = L.useForest(), themed = f.id !== 'valley', x = Math.round(phone ? W * (themed ? .68 : .73) : W * .66), room = box ? box.t - (phone ? 210 : 96) : 0, small = themed ? 1 : 1.5 - .5 * Math.min(1, Math.max(0, st.level - 3) / 11);
    return h('div', { className: 'lk-today' },
      box && h(Scene, { W, H: Math.max(H, box.b + 62), ground: box.t + 6, x, size: +Math.max(.35, Math.min(phone ? themed ? .62 : .72 : 1.35, room / 330) * small).toFixed(2), phone, level: Math.min(st.level, 12), tree: f.id, awake: f.awake, ...facts }),
      h('div', { className: 'lk-sky' }, h(Hero, { data, now, day, care }), h('div', { className: 'lk-tree' }, link('grove', { className: 'lk-level' }, h('b', null, themed ? L.themes[f.id].name : st.name), h('span', null, `Level ${st.level + 1}${st.next ? `, ${plural(Math.ceil(st.next.xp - care.s.xp), 'growth', 'growth')} to go` : ''}`)), h(L.Care, { care }))),
      h('div', { className: 'lk-panel', ref: panel }, h(Day, { data, now, day }), h(Todo, { data, now }), h(Coming, { data, now })),
      h(More, { data }));
  }

  /* ---------- Settings > Look ---------- */
  function LookSettings() {
    useVersion(); const on = document.documentElement.classList.contains('lk'), w = saved().when || 'auto', [moves, setMoves] = R.useState(L.moving());
    return h('div', { id: 'look-settings' }, h(g.Section, { title: 'Look', description: 'How Study Grove looks on this device.' },
      h('label', { className: 'flex items-center gap-2 text-sm' }, h('input', { type: 'checkbox', className: 'h-4 w-4', checked: !on, onChange: e => { save({ classic: e.target.checked }); location.reload(); } }), 'Classic look, with the long menu on the left'),
      h('div', null, h('label', { className: 'flex items-center gap-2 text-sm' }, h('input', { type: 'checkbox', className: 'h-4 w-4', checked: moves, onChange: e => { L.setMotion(e.target.checked); setMoves(e.target.checked); } }), 'Animations'), h('p', { className: 'mt-1 text-sm text-ink-3' }, on ? 'Weather around your tree, and small movements when you tick something off or change page. It stops by itself while this tab is hidden.' : 'Small movements on the page.')),
      on && h('div', null, h('p', { className: 'mb-1 text-sm font-semibold' }, 'Time of day'), h(g.Segmented, { label: 'Time of day', value: w, onChange: v => { save({ when: v }); L.repaint(); }, options: [{ value: 'auto', label: 'Follow the clock' }, { value: 'day', label: 'Day' }, { value: 'night', label: 'Night' }, { value: 'midnight', label: 'Midnight' }] })), on && h('p', { className: 'text-sm' }, 'Colours come from your tree. ', h('a', { href: '#trees', className: 'font-semibold underline' }, 'Choose a tree'))));
  }

  /* 50 minutes of work on 2026-12-28 that no timer saw, added once because its owner asked. Changes nothing for anyone else */
  const missed = () => {
    let off; const f = () => {
      if (!L.ready(g.cloud.getState())) return false; const s = g.store.getState(), t = s.tasks.find(t => t.id === 'tk_c2a91a747dbf');
      if (t && !s.ib.grove.missed1228) { if (!s.sessions.some(x => x.id === 'ss_missed1228')) s.addSession({ id: 'ss_missed1228', subject: t.category, topic: t.title, startTime: '2026-12-28T10:16:00.000Z', duration: 50, studyMethod: 'practice-problems', status: 'completed', taskId: t.id }); g.patch('grove', { missed1228: true }); }
      if (off) off(); return true;
    };
    if (!f()) { off = g.cloud.subscribe(f); setTimeout(f, 7000); }
  };
  /* 50 minutes became the usual length on 2026-12-28. Done once for all devices, after sync, so choosing another length later sticks */
  const fifty = () => {
    let off; const f = () => { if (!L.ready(g.cloud.getState())) return false; const s = g.store.getState(); if (!s.ib.grove.fifty) { s.updateSettings({ focusPreset: '50/10' }); g.patch('grove', { fifty: true }); } if (off) off(); return true; };
    if (!f()) { off = g.cloud.subscribe(f); setTimeout(f, 7000); }   /* signed out: nothing to wait for */
  };

  /* called by the page just before it draws for the first time */
  L.start = grove => {
    g = L.g = grove; R = g.React; h = L.h = R.createElement; const on = !saved().classic; if (on) document.documentElement.classList.add('lk'); L.applyMotion();
    try { L.watchTasks(g); } catch (e) { console.error('Tasks could not be timed.', e); }
    if (g.stageFor) { g.stageFor = L.stage; g.workEvents = L.moreEvents(g.workEvents); }
    queueMicrotask(() => {
      try {
        const Old = g.PAGES.preferences; g.PAGES.preferences = () => h('div', { className: 'lk-settings' }, h(LookSettings), h(Old)); if (!on) return;
        L.old = { grove: g.PAGES.grove }; L.parts(); L.forestParts(); g.PAGES.trees = L.Trees; g.ROUTES.push('trees'); g.PAGES.home = Today; g.PAGES.tasks = Tasks(g.PAGES.tasks); g.PAGES.plan = L.Plan; g.PAGES.grove = L.Grove; g.ROUTES.push('plan'); g.Sidebar = Nav; g.MobileNav = () => null; L.repaint(); fifty(); missed();
        setInterval(() => { if (!document.hidden && L.when(new Date()) !== L.now) L.repaint(); }, 6e4); document.addEventListener('visibilitychange', () => { if (!document.hidden && L.when(new Date()) !== L.now) L.repaint(); }); addEventListener('keydown', keys);
      } catch (e) { console.error('The new look could not start, showing the classic one.', e); document.documentElement.classList.remove('lk'); }
    });
  };
})();
