/* How long you have worked on a task. A session no longer ticks its task off by itself: once most of the task's time has gone, it asks. */
(function () {
  const L = window.look = window.look || {}, SHARE = .65; let g, box;
  const say = m => { m = Math.round(m); const a = Math.floor(m / 60), b = m % 60; return a ? (b ? `${a} h ${b} min` : `${a} h`) : `${b} min`; };
  /* sessions say which task they were for; older ones are recognised by the task's name */
  L.spent = (t, data) => data.sessions.reduce((n, s) => n + (s.status === 'completed' && (s.taskId ? s.taskId === t.id : s.subject === t.category && s.topic === t.title && new Date(s.startTime) >= new Date(t.createdAt) - 6e4) ? +s.duration || 0 : 0), 0);
  L.shouldAsk = (spent, needs) => !needs || spent >= needs * SHARE;
  const make = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  function ask(id) {
    const find = () => g.store.getState().tasks.find(t => t.id === id && t.status !== 'done'), t = find(); if (!t) return;
    const spent = L.spent(t, g.store.getState()), needs = +t.estimatedMinutes || 0, over = needs > 0 && spent >= needs; if (!L.shouldAsk(spent, needs)) return;
    if (box) box.remove();
    const shut = () => { box.close(); box.remove(); box = null; }, button = (text, cls, run) => make('button', { type: 'button', className: cls, textContent: text, onclick: () => { shut(); if (run && find()) run(); } });
    box = make('dialog', { className: 'lk-ask', oncancel: e => { e.preventDefault(); shut(); } },
      make('h2', { id: 'lk-ask-title', textContent: over ? 'The time for this task is up' : 'Are you finished with this task?' }), make('b', { textContent: t.title }),
      make('p', { textContent: needs ? `You've spent ${say(spent)} of the ${say(needs)} you planned.` : `You've spent ${say(spent)} on it so far.` }));
    if (needs) { const bar = make('i', {}); bar.style.width = Math.min(100, spent / needs * 100) + '%'; box.append(make('div', { className: 'bar' }, bar)); }
    const row = make('div', { className: 'row' }, button(over ? "I'm finished" : "Yes, it's done", 'main', () => g.tick(id)), button('Not yet', '')); box.append(row);
    if (over) row.before(make('div', { className: 'more' }, make('span', { textContent: 'Need more time?' }), ...[30, 60, 120].map(m => button('+ ' + say(m), '', () => { g.store.getState().updateTask(id, { estimatedMinutes: spent + m }); g.toast(`Added ${say(m)}. ${say(m)} left for this task.`, { tone: 'success' }); }))));
    box.setAttribute('aria-labelledby', 'lk-ask-title'); document.body.append(box); box.showModal();
  }
  /* on the rows of the Tasks page */
  L.taskTime = t => { const m = g ? L.spent(t, g.store.getState()) : 0; return m ? `${say(m)} of ${say(t.estimatedMinutes)}` : say(t.estimatedMinutes); };
  L.startTask = t => !g || t.status === 'done' ? null : g.React.createElement('button', { type: 'button', className: 'lk-start', 'aria-label': `Start working on ${t.title}`, onClick: () => { const T = g.timer.getState(); T.openTimer({ subject: t.category, topic: t.title, method: 'practice-problems', taskId: t.id }); } }, 'Start');
  /* work done without the timer */
  L.addTime = id => {
    const t = g.store.getState().tasks.find(t => t.id === id); if (!t) return; if (box) box.remove();
    const shut = () => { box.close(); box.remove(); box = null; }, spent = L.spent(t, g.store.getState());
    const put = m => { shut(); g.store.getState().addSession({ subject: t.category, topic: t.title, startTime: new Date(Date.now() - m * 6e4).toISOString(), duration: m, studyMethod: 'practice-problems', status: 'completed', taskId: id }); g.toast(`Added ${say(m)}. ${say(spent + m)} on this task now.`, { tone: 'success' }); setTimeout(() => ask(id), 0); };
    const own = make('input', { type: 'number', min: 1, max: 600, inputMode: 'numeric', placeholder: 'Minutes' }); own.setAttribute('aria-label', 'Minutes');
    box = make('dialog', { className: 'lk-ask', oncancel: e => { e.preventDefault(); shut(); } }, make('h2', { id: 'lk-ask-title', textContent: 'Add time you worked' }), make('b', { textContent: t.title }), make('p', { textContent: spent ? `${say(spent)} so far${t.estimatedMinutes ? ` of ${say(t.estimatedMinutes)}` : ''}.` : 'No time on it yet.' }),
      make('div', { className: 'more' }, ...[15, 30, 50, 60].map(m => make('button', { type: 'button', textContent: '+ ' + say(m), onclick: () => put(m) }))),
      make('form', { className: 'row', onsubmit: e => { e.preventDefault(); const m = Math.round(+own.value); if (m >= 1 && m <= 600) put(m); } }, own, make('button', { className: 'main', textContent: 'Add' }), make('button', { type: 'button', textContent: 'Cancel', onclick: shut })));
    box.setAttribute('aria-labelledby', 'lk-ask-title'); document.body.append(box); box.showModal();
  };
  L.watchTasks = grove => {
    g = grove; const old = g.store.getState().completeSession;
    g.store.setState({ completeSession: a => {
      if (!a.taskId) return old(a);
      const { taskId, ...rest } = a, r = old(rest); g.store.getState().updateSession(r.sessionId, { taskId }); setTimeout(() => ask(taskId), 0); return r;
    } });
  };
})();
