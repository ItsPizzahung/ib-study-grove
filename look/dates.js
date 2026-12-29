/* A date box that always reads dd/mm/yyyy. The browser's own one follows the browser's language, and a page can't change that.
   It gives the page the same yyyy-mm-dd the browser's one did, and still opens the browser's calendar. */
(function () {
  const L = window.look = window.look || {}, two = n => String(n).padStart(2, '0');
  const show = iso => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
  const real = (y, m, d) => { const t = new Date(y, m - 1, d); return y >= 1900 && y <= 2200 && t.getMonth() === m - 1 && t.getDate() === d ? `${y}-${two(m)}-${two(d)}` : ''; };
  /* while typing, only a whole date counts; when you leave the box, 20/1 and 20/1/27 do too. Without a year it is the nearest one */
  const read = (text, done) => {
    const m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2})?)?$/.exec(text.trim()); if (!m) return ''; const d = +m[1], mo = +m[2], y = m[3] || '';
    if (y.length === 4) return real(+y, mo, d); if (!done) return ''; if (y) return real(2000 + +y, mo, d);
    const now = new Date(), far = k => Math.abs(new Date(k + 'T12:00') - now); return [-1, 0, 1].map(n => real(now.getFullYear() + n, mo, d)).filter(Boolean).sort((a, b) => far(a) - far(b))[0] || '';
  };
  /* puts the slashes in as you type */
  const tidy = (text, adding) => {
    const iso = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text); if (iso) return `${two(iso[3])}/${two(iso[2])}/${iso[1]}`;
    const p = ['']; let i = 0; const next = () => { if (i < 2) p[++i] = ''; };
    for (const c of text) {
      if (/\d/.test(c)) { if (p[i].length === (i < 2 ? 2 : 4)) { if (i === 2) continue; next(); } p[i] += c; if (i < 2 && p[i].length === 1 && +c > (i ? 1 : 3)) p[i] = '0' + c; }
      else if (p[i] && i < 2) { p[i] = p[i].padStart(2, '0'); next(); }
    }
    return p.join('/') + (adding && i < 2 && p[i].length === 2 ? '/' : '');
  };
  L.dates = { show, read, tidy };
  L.DateBox = function DateBox(o) {
    const R = L.g.React, h = R.createElement, [draft, setDraft] = R.useState(null), box = R.useRef(null), native = R.useRef(null), sel = R.useRef(null), sent = R.useRef(null);
    const value = o.value || '', text = draft === null ? show(value) : draft, wrong = draft !== null && draft.length === 10 && !read(draft);
    const tell = v => { if (v !== value) { sent.current = v; o.onChange({ target: { value: v } }); } };
    R.useLayoutEffect(() => { if (sel.current && document.activeElement === box.current) box.current.setSelectionRange(...sel.current); sel.current = null; });
    /* changed from outside, like the Tomorrow button: show that */
    R.useEffect(() => { if (sent.current !== value) setDraft(null); sent.current = null; }, [value]);
    const typed = e => {
      const el = e.target, raw = el.value, at = el.selectionStart, end = at === raw.length, adding = raw.length > text.length || !text.startsWith(raw); let t;
      if (end) t = tidy(raw, adding);
      else { t = raw.replace(/[^\d/]/g, '').slice(0, 10); const a = t.lastIndexOf('/', at - 1) + 1, b = t.indexOf('/', at); sel.current = [at, at];
        if (adding && b === at && at - a >= 2) { const c = t.indexOf('/', b + 1); sel.current = [b + 1, c < 0 ? t.length : c]; } }      // day finished: on to the month
      setDraft(t); const v = read(t); if (v || !t) tell(v);
    };
    const finish = () => { if (draft === null) return true; const v = read(draft, true), ok = !!v || !draft; if (ok) tell(v); return ok; };
    const cls = String(o.className || 'input');
    return h('span', { className: cls + ' lk-date' + (wrong ? ' wrong' : '') + (o.disabled ? ' off' : '') },
      h('input', { ref: box, id: o.id, type: 'text', inputMode: 'numeric', autoComplete: 'off', placeholder: 'dd/mm/yyyy', size: 10, disabled: o.disabled, 'aria-label': o['aria-label'], 'aria-invalid': wrong || undefined, value: text, onChange: typed,
        onClick: e => { const el = e.target, at = el.selectionStart; if (at !== el.selectionEnd || el.value.length !== 10) return; const a = el.value.lastIndexOf('/', at - 1) + 1, b = el.value.indexOf('/', at); el.setSelectionRange(at ? a : 0, b < 0 ? 10 : b); },
        onKeyDown: e => { if (e.key === 'Enter' && !finish()) e.preventDefault(); },
        onBlur: () => { finish(); setDraft(null); } }),
      h('button', { type: 'button', tabIndex: -1, disabled: o.disabled, 'aria-label': 'Open the calendar', onClick: e => { e.preventDefault(); const n = native.current; try { n.showPicker(); } catch { n.focus(); n.click(); } } },
        h('svg', { viewBox: '0 0 24 24', 'aria-hidden': true }, h('path', { d: 'M4 9.500h16M8 3v4M16 3v4M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z' }))),
      h('input', { ref: native, className: 'real', type: 'date', tabIndex: -1, 'aria-hidden': true, disabled: o.disabled, value, onChange: e => { setDraft(null); tell(e.target.value); } }));
  };
})();
