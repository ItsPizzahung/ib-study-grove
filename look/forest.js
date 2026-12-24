/* Levels up to 60, which trees you have, the page to choose one, and the moment a new one arrives. */
(function () {
  const L = window.look = window.look || {}, YOUNG = ['Seed', 'Sprout', 'Seedling', 'Sapling'], TIER = ['I', 'II', 'III'], TOP = 60;
  const BYLEVEL = L.list.filter(t => t.level).sort((a, b) => a.level - b.level), HIDDEN = L.list.filter(t => !t.level);
  L.themes.valley.id = 'valley'; L.themes.valley.about = 'Where every tree starts, from a seed to a sapling.';

  /* ---------- levels: 1 to 30 cost what they always did, 31 to 60 cost 423 growth each ---------- */
  const need = i => i < 30 ? Math.round(9 * Math.pow(i, 1.95)) : 6396 + 423 * (i - 29);      /* growth for level i + 1 */
  const treeAt = lv => { let t = null; for (const x of BYLEVEL) if (x.level <= lv) t = x; return t; };
  const nameAt = i => i < 12 ? `${YOUNG[Math.floor(i / 3)]} ${TIER[i % 3]}` : treeAt(i + 1).name;
  L.levelXp = need;
  L.stage = xp => {
    let s = 0; while (s + 1 < TOP && xp >= need(s + 1)) s++;
    const a = s + 1 < TOP ? s + 1 : null, p = a === null ? 1 : (xp - need(s)) / (need(a) - need(s)), g = Math.min(9, Math.floor(s / 3)), t = a === null ? null : treeAt(a + 1);
    return { level: s, stageIndex: g, stageName: nameAt(s), name: nameAt(s), next: a === null ? undefined : { name: a === TOP - 1 ? 'the last tree' : t && t.level < a + 1 ? `${t.name} wakes up` : nameAt(a), xp: need(a) }, progress: p, growth: Math.min(10, s < 30 ? g + (s % 3 + p) / 3 : 10) };
  };

  /* ---------- things that also count as work: cards in Anki, and a day the phoenix saved ---------- */
  L.moreEvents = old => data => {
    const ev = old(data), o = data.ib.grove, cards = o.anki || {}, saves = o.saves || {};
    for (const day in cards) { const n = +cards[day] || 0, x = Math.min(10, Math.floor(n / 10)); if (n > 0) ev.push({ day, xp: x, damage: x, acorns: Math.min(5, Math.floor(n / 20)), kind: 'cards', label: `${n} cards in Anki` }); }
    for (const m in saves) ev.push({ day: saves[m], xp: 0, damage: 0, acorns: 0, kind: 'phoenix', label: 'Saved by the phoenix' });
    return ev;
  };

  /* ---------- hidden trees ---------- */
  const TET = ['2025-01-29', '2026-02-17', '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-02', '2031-01-23', '2032-02-11', '2033-01-31', '2034-02-19', '2035-02-08'];
  const apart = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const REST = ['water', 'checkin', 'phoenix'], real = list => (list || []).filter(x => x && !x.sample);
  L.found = (data, ev, today) => {
    const ib = data.ib, work = [...new Set(ev.filter(e => !REST.includes(e.kind)).map(e => String(e.day).slice(0, 10)))].filter(d => d <= today).sort(), ee = ib.ee.milestones || [], out = {}, md = d => d.slice(5);
    const first = f => work.find(f), hit = (id, day) => { if (day) out[id] = day === true ? today : day; };
    hit('cards', Object.values(ib.grove.anki || {}).reduce((a, n) => a + (+n || 0), 0) >= 1000);
    hit('library', !ib.sample && ee.length > 0 && ee.every(m => m.done));
    hit('cranes', real(ib.pastPapers).length >= 10);
    hit('candy', (+ib.grove.berries || 0) >= 100);
    if (ib.examStart && !ib.sample && ib.examStart <= today) { const ex = data.deadlines.filter(d => d.type === 'exam' && d.dueDate >= ib.examStart && apart(ib.examStart, d.dueDate) < 60); hit('crown', ex.length ? ex.every(d => d.status === 'done' || d.dueDate < today) : apart(ib.examStart, today) >= 25); }
    if (!ib.sample) { hit('christmas', first(d => md(d) >= '12-18' && md(d) <= '12-31')); hit('pumpkin', first(d => md(d) >= '10-24' && md(d) <= '11-01')); hit('tet', first(d => TET.some(t => { const n = apart(t, d); return n >= -8 && n <= 7; }))); }
    return out;
  };

  /* what you have: every tree up to your level, and hidden ones for good once found */
  L.forest = (data, s, today) => {
    const lv = s.stage.level + 1, o = data.ib.grove, found = { ...L.found(data, s.events, today), ...(o.found || {}) }, own = { valley: 1 };
    BYLEVEL.forEach(t => { if (t.level <= lv) own[t.id] = t.level; }); HIDDEN.forEach(t => { if (found[t.id]) own[t.id] = found[t.id]; });
    const top = treeAt(lv), auto = top ? top.id : 'valley', pinned = !!o.tree && !!own[o.tree], id = pinned ? o.tree : auto, t = L.themes[id];
    return { lv, own, found, auto, pinned, id, awake: !t.level || t.level === TOP || lv > t.level, n: Object.keys(own).length - 1, all: L.list.length };
  };
  /* small facts that some trees show: which worlds you worked on lately, how many things you finished, days studied out of the last ten */
  L.facts = (data, ev, id, today) => {
    const near = d => { const n = apart(String(d).slice(0, 10), today); return n >= 0 && n < 14; };
    if (id === 'nineworlds') { const ib = data.ib, done = l => real(l).some(m => m.done); return { lit: [0, 1, 2, 3, 4, 5].map(i => { const c = data.courses[i]; return c && data.sessions.some(s => s.status === 'completed' && s.subject === c.name && near(s.startTime)) ? 1 : 0; }).concat([done(ib.ee.milestones), done(ib.tok.milestones), real(ib.cas.experiences).length > 0].map(Number)) }; }
    if (id === 'secret') return { count: ev.filter(e => !REST.includes(e.kind)).length };
    if (id === 'fusang') return { suns: new Set(ev.filter(e => !REST.includes(e.kind)).map(e => String(e.day).slice(0, 10)).filter(d => { const n = apart(d, today); return n >= 0 && n < 10; })).size };
    return {};
  };

  /* ---------- pictures for the collection: one image each, drawn only when it scrolls into view ---------- */
  const cache = {}, uri = s => 'data:image/svg+xml,' + encodeURIComponent(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
  L.thumb = (id, when, level) => cache[id + when + (level || '')] = cache[id + when + (level || '')] || uri(L.scene({ theme: L.themes[id][when], when, tree: id, W: 520, H: 330, ground: 300, x: 270, size: id === 'valley' ? .8 : .76, level: level || 0, awake: true }));
  L.shadow = id => cache['s' + id] = cache['s' + id] || (() => { const t = L.themes[id], o = { t: t.day, theme: t.day, day: true, when: 'day', W: 520, H: 330, g: 300, h: .65, x: 270, y: 296, lx: 80, ly: 80, id: 'sh' + id }, k = L.kit(t.seed || 5); return uri(`<svg width="520" height="330" viewBox="0 0 520 330">${k.put(t.draw(k, o), 270, 296, .76)}</svg>`); })();

  L.forestParts = () => {
    const g = L.g, R = g.React, h = L.h, TIMES = [{ value: 'day', label: 'Day' }, { value: 'night', label: 'Night' }, { value: 'midnight', label: 'Midnight' }];
    const useForest = () => { const data = g.data(), now = g.now(6e4), today = g.key(now); return R.useMemo(() => { const s = g.state(data, now), f = L.forest(data, s, today); return { data, now, today, s, f, facts: L.facts(data, s.events, f.id, today) }; }, [data, today]); };
    L.useForest = useForest;
    const choose = id => { g.patch('grove', { tree: id }); };

    /* one tree, as large as the window */
    function View({ id, title, onClose, f, facts, level }) {
      const box = R.useRef(null), t = L.themes[id], [when, setWhen] = R.useState(L.now), [W, H] = L.useSize(), phone = W < 760, using = f.id === id;
      R.useEffect(() => { const d = box.current; if (d && !d.open) d.showModal(); return () => { if (d && d.open) d.close(); }; }, []);
      const c = t[when], ground = Math.round(phone ? H * .56 : H * .8), size = Math.min(phone ? .74 : 1.7, (ground - (phone ? 90 : 60)) / 340), awake = !title || /^Awake/.test(title) || !t.level || t.level === TOP;
      return h('dialog', { ref: box, className: `lk-view ${title ? 'new' : ''}`, 'aria-label': t.name, onCancel: e => { e.preventDefault(); onClose(); }, style: { background: c.hills[3], color: c.text } },
        h('div', { className: 'lk-scene', style: { height: H }, 'aria-hidden': true }, h(L.Scene, { key: when, W, H, ground, x: Math.round(phone ? W * .5 : W * .63), size: +size.toFixed(2), phone, level, tree: id, when, awake, ...facts })),
        h('div', { className: 'lk-card', style: { background: c.panel } }, title && h('p', null, title), h('h2', null, t.name), h('p', null, t.about),
          h('div', { className: 'lk-times', role: 'group', 'aria-label': 'Time of day' }, TIMES.map(o => h('button', { key: o.value, type: 'button', 'aria-pressed': when === o.value, onClick: () => setWhen(o.value), style: when === o.value ? { background: c.acc, color: c.accInk } : undefined }, o.label))),
          h('div', { className: 'lk-go' }, !using && h('button', { type: 'button', className: 'main', style: { background: c.acc, color: c.accInk }, onClick: () => { choose(id === f.auto ? '' : id); onClose(); } }, 'Use this tree'), h('button', { type: 'button', className: using ? 'main' : '', style: using ? { background: c.acc, color: c.accInk } : undefined, onClick: onClose }, title ? 'Carry on' : 'Close'))));
    }

    L.Trees = function Trees() {
      const { f, facts, s } = useForest(), v = L.useVersion(), [when, setWhen] = R.useState(L.now), [open, setOpen] = R.useState(null), last = R.useRef(null), next = BYLEVEL.find(t => t.level > f.lv);
      const card = t => {
        const own = f.own[t.id], secret = t.level === TOP;
        if (!own) return h('li', { key: t.id, className: 'off' }, t.level && !secret ? h('img', { src: L.shadow(t.id), alt: '', loading: 'lazy', width: 520, height: 330 }) : h('em', { 'aria-hidden': true }, '?'), h('b', null, t.level && !secret ? t.name : 'Not found yet'), h('span', null, t.level ? `Level ${t.level}` : t.hint));
        return h('li', { key: t.id, className: f.id === t.id ? 'on' : '' }, h('button', { type: 'button', onClick: e => { last.current = e.currentTarget; setOpen(t.id); } }, h('img', { src: L.thumb(t.id, when, t.id === 'valley' ? Math.min(12, s.stage.level) : 0), alt: '', loading: 'lazy', width: 520, height: 330 }), h('b', null, t.name), h('span', null, f.id === t.id ? 'In use' : t.id === 'valley' ? 'Levels 1 to 12' : t.level ? `Level ${t.level}` : 'Hidden tree, found')));
      };
      return h('div', { className: 'lk-trees' },
        h('header', null, h('div', null, h('h1', null, 'Trees'), h('p', null, `${f.n} of ${f.all} found.${next ? ` The next one comes at level ${next.level}. You're at ${f.lv}.` : ''}`)), h(g.Segmented, { label: 'Show them at', value: when, onChange: setWhen, options: TIMES })),
        f.pinned && f.id !== f.auto && h('p', { className: 'lk-pin' }, `${L.themes[f.id].name} stays until you change it.`, h('button', { type: 'button', onClick: () => choose('') }, 'Follow my level again')),
        h('ul', null, card(L.themes.valley), BYLEVEL.map(card)), h('h2', null, 'Hidden trees'), h('ul', null, HIDDEN.map(card)),
        open && h(View, { id: open, f, facts: open === f.id ? facts : {}, level: s.stage.level, onClose: () => { setOpen(null); setTimeout(() => last.current && last.current.focus(), 0); } }));
    };

    /* Watches for new trees. It only writes once this device has the newest data from your other ones. */
    const born = Date.now(), ready = c => c.status === 'synced' || (c.status === 'off' && Date.now() - born > 6000); L.ready = ready;
    L.Keeper = function Keeper() {
      const { data, s, f, today, facts } = useForest(), route = g.route(), cloud = g.cloud(), timer = g.timer(x => x.open), [, wake] = R.useState(0), o = data.ib.grove, sample = !!data.ib.sample;
      R.useLayoutEffect(() => { if (L.current !== f.id) { L.current = f.id; L.save({ tree: f.id }); L.repaint(); } }, [f.id]);
      R.useEffect(() => { const t = setTimeout(() => wake(1), 6200); return () => clearTimeout(t); }, []);
      const ok = ready(cloud), keys = [...BYLEVEL.filter(t => f.own[t.id]).flatMap(t => t.level < TOP && f.lv > t.level ? [t.id, t.id + '+'] : [t.id]), ...HIDDEN.filter(t => f.own[t.id]).map(t => t.id)], seen = o.seen || {}, fresh = keys.filter(k => !seen[k]);
      R.useEffect(() => {
        if (!ok || sample) return; const p = {}, add = HIDDEN.filter(t => f.found[t.id] && !(o.found || {})[t.id]);
        if (add.length) p.found = { ...(o.found || {}), ...Object.fromEntries(add.map(t => [t.id, f.found[t.id]])) };
        /* the phoenix: one missed day a month, if there was a streak to save */
        const back = n => { const d = new Date(today + 'T12:00:00'); d.setDate(d.getDate() - n); return g.key(d); }, days = new Set(s.events.filter(e => !['water', 'checkin'].includes(e.kind)).map(e => String(e.day).slice(0, 10))), month = back(1).slice(0, 7);
        if (f.lv >= 43 && !(o.saves || {})[month] && !days.has(back(1)) && days.has(back(2)) && days.has(back(3))) { let n = 0; while (days.has(back(n + 2))) n++; p.saves = { ...(o.saves || {}), [month]: back(1) }; g.toast(`The phoenix saved your ${n}-day streak.`, { tone: 'success' }); }
        if (Object.keys(p).length) g.patch('grove', p);
      }, [ok, data, today]);
      const show = ok && !sample && !timer && fresh.length > 0 && ['home', 'grove', 'trees'].includes(route), key = show ? fresh.filter(k => L.themes[k.replace('+', '')].level).pop() || fresh[0] : null;
      if (!key) return null; const id = key.replace('+', ''), t = L.themes[id];
      /* several levels at once: only the newest is shown, the rest are waiting on the Trees page */
      const done = () => g.patch('grove', { seen: { ...seen, ...Object.fromEntries((t.level ? fresh.filter(k => L.themes[k.replace('+', '')].level) : [key]).map(k => [k, 1])) } });
      return h(View, { key, id, title: key.endsWith('+') ? `Awake at level ${t.level + 1}` : t.level ? `New tree at level ${t.level}` : 'You found a hidden tree', f, facts: id === f.id ? facts : {}, level: s.stage.level, onClose: done });
    };
  };
})();
