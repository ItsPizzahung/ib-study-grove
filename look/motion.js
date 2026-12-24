/* Everything that moves: each tree's weather, and small answers to what you do. One switch in Settings > Look turns all of it off.
   The scene itself stays a still picture; the weather is a light canvas on top of it, 30 times a second, and only while you can see it. */
(function () {
  const L = window.look = window.look || {}, TAU = Math.PI * 2, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[Math.floor(Math.random() * a.length)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* on unless this device asks for less motion; your own choice wins over both */
  L.moving = () => { const m = L.saved().motion; return typeof m === 'boolean' ? m : !calm.matches; };
  L.setMotion = v => { L.save({ motion: v }); L.applyMotion(); };
  L.applyMotion = () => { const on = L.moving(), d = document.documentElement; d.classList.toggle('lk-still', !on); d.classList.toggle('lk-move', on); airs.forEach(a => on ? a.begin() : a.end()); if (!on && party) party.clear(); };

  /* ---------- shapes, drawn around 0,0. q is the size ---------- */
  const dot = (c, q, a) => { c.globalAlpha *= a; c.beginPath(); c.arc(0, 0, q, 0, TAU); c.fill(); c.globalAlpha /= a; };
  const box = (c, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(-w / 2, -h / 2, w, h, r) : c.rect(-w / 2, -h / 2, w, h); c.fill(); };
  const SHAPE = {
    petal(c, q) { c.beginPath(); c.moveTo(0, q); c.bezierCurveTo(q, q * .4, q, -q * .7, q * .25, -q); c.lineTo(0, -q * .7); c.lineTo(-q * .25, -q); c.bezierCurveTo(-q, -q * .7, -q, q * .4, 0, q); c.fill(); },
    leaf(c, q) { c.beginPath(); c.moveTo(0, -q); c.quadraticCurveTo(q * .9, 0, 0, q); c.quadraticCurveTo(-q * .9, 0, 0, -q); c.fill(); },
    dot(c, q) { dot(c, q, 1); }, glow(c, q) { dot(c, q * 4, .1); dot(c, q * 2.2, .2); dot(c, q, 1); }, puff(c, q) { const g = c.createRadialGradient(0, 0, 0, 0, 0, q), f = c.fillStyle; g.addColorStop(0, f); g.addColorStop(1, f + '00'); c.fillStyle = g; dot(c, q, 1); },
    ring(c, q) { c.beginPath(); c.arc(0, 0, q, 0, TAU); c.stroke(); dot(c, q, .12); c.beginPath(); c.arc(-q * .35, -q * .35, q * .2, 0, TAU); c.fill(); },
    drop(c, q) { c.beginPath(); c.moveTo(0, -q); c.lineTo(-q * .22, q); c.stroke(); }, page(c, q) { box(c, q * 1.5, q * 2, 1); }, card(c, q) { box(c, q * 1.5, q * 2, q * .3); }, bit(c, q) { box(c, q * 2, q, 0); }, pill(c, q) { box(c, q * .7, q * 2.2, q * .35); },
    lamp(c, q) { dot(c, q * 2.4, .12); c.beginPath(); c.moveTo(-q * .7, q); c.lineTo(-q, -q * .8); c.quadraticCurveTo(0, -q * 1.5, q, -q * .8); c.lineTo(q * .7, q); c.fill(); },
    tear(c, q) { c.beginPath(); c.moveTo(0, -q * 1.4); c.quadraticCurveTo(q * 1.3, q * .5, 0, q); c.quadraticCurveTo(-q * 1.3, q * .5, 0, -q * 1.4); c.fill(); }
  };
  /* ---------- weather: shape, how it moves, how many on a full PC screen, size, speed down (minus is up), speed sideways, sway, spin, how solid ---------- */
  const KIND = {
    petal: ['petal', 'fall', 36, 5, 9, 36, 30, 22, 1, .9], leaf: ['leaf', 'fall', 18, 7, 12, 30, 16, 30, .9, .85], snow: ['dot', 'fall', 70, 1.4, 3.8, 42, 8, 16, 0, .9], rain: ['drop', 'fall', 90, 8, 14, 760, -120, 0, 0, .4], sand: ['dot', 'fall', 60, 1.2, 2.6, 8, 90, 10, 0, .7],
    page: ['page', 'fall', 14, 7, 10, 26, 14, 34, .7, .85], card: ['card', 'fall', 13, 7, 10, 32, 10, 30, .8, .9], confetti: ['bit', 'fall', 40, 3, 5, 48, 8, 24, 2.4, .9], sprinkle: ['pill', 'fall', 32, 3, 5, 40, 6, 12, 1.2, .9],
    ember: ['glow', 'rise', 40, 1.5, 3.2, -62, 12, 24, 0, .95], spore: ['glow', 'rise', 30, 1.7, 3.6, -20, 5, 16, 0, .8], bubble: ['ring', 'rise', 24, 3, 11, -46, 0, 14, 0, .7], lamp: ['lamp', 'rise', 9, 7, 13, -20, 7, 8, 0, .9], steam: ['puff', 'rise', 11, 24, 48, -26, 12, 10, 0, .42],
    fly: ['glow', 'roam', 26, 2, 3.2, 0, 0, 0, 0, .95], dust: ['glow', 'roam', 36, 1.2, 2.4, 0, 0, 0, 0, .8], mist: ['puff', 'fall', 8, 90, 210, 0, 14, 0, 0, .28], pixel: ['bit', 'blink', 22, 3, 12, 0, 0, 0, 0, .75]
  };
  const big = new Set([KIND.lamp, KIND.mist, KIND.steam]);
  /* what each tree gets by day, night and midnight; "around" circles the tree or its moon */
  const SHOW = {
    valley: 'leaf fly fly', cherry: 'petal petal petal:around', eucalyptus: 'leaf fly fly', dragonblood: 'sand ember ember', lantern: 'lamp lamp lamp', frost: 'snow snow snow', goldenapple: 'leaf dust dust', jade: 'leaf dust fly', banyan: 'leaf fly dust',
    storm: 'rain rain dust', fusang: 'ember ember ember', kraken: 'bubble bubble bubble', foxshrine: 'leaf fly fly', temple: 'mist mist mist', bone: 'sand fly fly', dragon: 'dust dust dust', phoenix: 'ember ember ember', yggdrasil: 'leaf fly spore', mushroom: 'spore spore spore',
    slime: 'bubble bubble bubble', machine: 'steam steam steam', glitch: 'pixel pixel pixel', blackhole: 'dust:around dust:around dust:around', clockwork: 'petal+leaf+snow petal+leaf+snow petal+leaf+snow', nineworlds: 'dust dust dust', secret: 'leaf dust dust',
    cards: 'card card card', library: 'page page page', cranes: 'page page page', candy: 'sprinkle sprinkle sprinkle', crown: 'confetti confetti confetti', christmas: 'snow snow snow', tet: 'petal petal petal', pumpkin: 'leaf fly ember'
  };
  L.weather = (id, when) => (SHOW[id] || SHOW.valley).split(' ')[['day', 'night', 'midnight'].indexOf(when)] || 'leaf';
  const colours = (kind, t) => /leaf|petal/.test(kind) ? t.leaf : /snow|rain|bubble|page|mist|steam/.test(kind) ? [L.color.lum(t.sky[1]) > .55 && /rain|bubble/.test(kind) ? '#5f8fae' : '#ffffff'] : kind === 'sand' ? [t.hills[2], t.hills[3]] : kind === 'card' ? ['#ffffff', t.acc] : kind === 'lamp' ? [t.acc, t.map, t.light] : /confetti|sprinkle|pixel/.test(kind) ? [t.acc, t.map].concat(t.leaf) : kind === 'ember' ? [t.acc, t.map, t.light] : L.color.lum(t.sky[1]) > .4 ? [t.map, t.leaf[0]] : [t.light, t.acc];   /* light specks can't be seen on a bright sky */

  function weather(o) {     /* o: W, H, ground, x, size, tree, when */
    const t = L.themes[o.tree][o.when], [name, around] = L.weather(o.tree, o.when).split(':'), kinds = name.split('+'), floor = o.ground + 6, share = Math.min(1.25, o.W * floor / 9e5) / kinds.length, all = [], s = o.size, cy = around && name === 'petal' ? o.ground * .46 : o.ground - 190 * s, still = L.themes[o.tree].stars === 0;
    const spawn = (p, first) => {
      const k = p.k, m = k[1]; p.a = rnd(0, TAU); p.w = rnd(.5, 1.3); p.f = rnd(.7, 1.3); p.q = rnd(k[3], k[4]) * (o.phone ? .85 : 1); p.r = k[8] ? rnd(0, TAU) : 0; p.c = pick(p.set); p.age = 0;
      if (around) { p.d = rnd(.32, 1); p.x = p.y = 0; return p; }
      if (m === 'fall') { p.x = rnd(-60, o.W + 60); p.y = first ? rnd(0, floor) : k[5] ? -20 : rnd(floor * .35, floor); if (!k[5] && !first) p.x = -p.q; }
      else if (m === 'rise') { const near = /glow|puff/.test(k[0]) && k !== KIND.spore; p.x = near ? o.x + rnd(-150, 150) * s : rnd(0, o.W); p.top = near ? floor - rnd(260, 520) * s : rnd(-20, floor * .3); p.low = near ? floor - rnd(40, 240) * s : floor; p.y = first ? rnd(p.top, p.low) : p.low; }
      else { p.x = rnd(0, o.W); p.y = rnd(floor * .3, floor - 12); p.age = first ? rnd(0, 6) : 0; }
      return p;
    };
    kinds.forEach(n => { const k = KIND[n], set = colours(n, t); for (let i = 0; i < Math.max(4, Math.round(k[2] * share)); i++) all.push(spawn({ k, set }, true)); });
    let star = rnd(5, 14), shot = null, bolt = rnd(5, 12), flash = 0;
    return {
      all, floor,
      draw(c, now, dt) {
        c.lineCap = 'round'; c.lineWidth = 1.5;
        for (const p of all) {
          const k = p.k, m = k[1]; let a = k[9]; p.age += dt;
          if (around) { p.a += dt * (name === 'petal' ? .1 : .16 / p.d); if (name !== 'petal') { p.d -= dt * .02; if (p.d < .2) spawn(p).d = 1; a *= Math.min(1, (p.d - .2) * 6, (1.02 - p.d) * 8); } const R = name === 'petal' ? o.ground * .75 : 330 * s; p.x = o.x + Math.cos(p.a) * p.d * R; p.y = cy + Math.sin(p.a) * p.d * R * .42; }
          else if (m === 'fall') { p.y += k[5] * p.f * dt; p.x += (k[6] * p.f + Math.sin(now * p.w + p.a) * k[7]) * dt; if (p.y > floor + 16 || p.x > o.W + p.q + 60 || p.x < -p.q - 70) spawn(p); a *= Math.max(0, Math.min(1, (floor - p.y) / 50)); if (!k[5]) a = k[9] * Math.min(1, (p.x + p.q) / 200, (o.W + p.q - p.x) / 200); }
          else if (m === 'rise') { p.y += k[5] * p.f * dt; p.x += (k[6] * p.f + Math.sin(now * p.w * 2 + p.a) * k[7]) * dt; if (p.y < p.top) spawn(p); a *= Math.max(0, Math.min(1, (p.low - p.y) / 30, (p.y - p.top) / 70)); if (k === KIND.ember) a *= .65 + .35 * Math.sin(now * 9 * p.w + p.a); }
          else if (m === 'roam') { a *= Math.max(0, Math.sin(now * p.w * .9 + p.a)); p.dx = Math.sin(now * .31 * p.f + p.a) * 46; p.dy = Math.cos(now * .43 * p.f + p.a) * 26; }
          else { if (p.age > p.w * 1.6) spawn(p); a *= Math.sin(Math.min(1, p.age / (p.w * 1.6)) * Math.PI); }
          if (big.has(k) && (o.phone || p.x < o.W * .54)) a *= o.phone ? .5 : .22 + .78 * Math.max(0, (p.x / o.W - .44) * 10);     /* the big soft ones keep out of the headline's way */
          if (a <= .01) continue;
          p.r += k[8] * p.f * dt; c.globalAlpha = Math.min(1, a); c.fillStyle = c.strokeStyle = p.c; c.save(); c.translate(p.x + (p.dx || 0), p.y + (p.dy || 0)); if (p.r) c.rotate(p.r); if (/page|card|bit/.test(k[0]) && m === 'fall') c.scale(Math.cos(now * p.w * 1.6 + p.a) || .01, 1); SHAPE[k[0]](c, p.q); c.restore();
        }
        c.globalAlpha = 1;
        if (o.when !== 'day' && !still) {          /* now and then a shooting star */
          star -= dt; if (star < 0) { star = rnd(14, 34); shot = { x: rnd(o.W * .1, o.W * .8), y: rnd(10, floor * .25), n: 0 }; }
          if (shot) { shot.n += dt * 1.5; const h = shot.n * 340, q = Math.sin(Math.min(1, shot.n) * Math.PI), g = c.createLinearGradient(shot.x + h, shot.y + h * .34, shot.x + h - 110, shot.y + h * .34 - 37); g.addColorStop(0, 'rgba(255,255,255,' + q * .95 + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(shot.x + h, shot.y + h * .34); c.lineTo(shot.x + h - 110, shot.y + h * .34 - 37); c.stroke(); if (shot.n >= 1) shot = null; }
        }
        if (name === 'rain') { bolt -= dt; if (bolt < 0) { bolt = rnd(9, 20); flash = 1; } if (flash > 0) { c.fillStyle = 'rgba(255,255,255,' + (flash * .16).toFixed(3) + ')'; c.fillRect(0, 0, o.W, floor); flash -= dt * 1.4; } }   /* one soft glow that fades, never a flicker */
      }
    };
  }

  L.makeWeather = weather;

  /* ---------- the canvas over a scene ---------- */
  const airs = new Set(); let tick = 0, before = 0;
  function loop(ms) {
    tick = 0; const live = [...airs].filter(a => a.on && a.seen); if (!live.length || document.hidden) return; tick = requestAnimationFrame(loop);
    const gap = ms - before; if (gap < 30) return; before = ms; const dt = Math.min(.1, gap / 1000);
    live.forEach(a => { const w = a.w; a.c.clearRect(0, 0, a.el.width, a.el.height); w.draw(a.c, ms / 1000, dt); a.slow = a.slow * .97 + gap * .03; if (a.slow > 70 && w.all.length > 6) { w.all.length = Math.ceil(w.all.length / 2); a.slow = 33; } });   /* a slow computer gets half as much, and half again */
  }
  const wake = () => { if (!tick && !document.hidden) { before = performance.now(); tick = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', wake);
  L.airs = airs;
  L.Air = o => {
    const R = L.g.React, ref = R.useRef(null), key = JSON.stringify(o);
    R.useEffect(() => {
      const el = ref.current, a = { el, o, c: el.getContext('2d'), on: false, seen: true, slow: 33, begin() { if (a.on) return; a.on = true; a.w = weather(o); el.width = o.W; el.height = Math.min(o.H, Math.ceil(a.w.floor) + 8); el.style.height = el.height + 'px'; wake(); }, end() { a.on = false; el.width = el.height = 1; } };
      const eye = new IntersectionObserver(e => { a.seen = e[e.length - 1].isIntersecting; if (a.seen) wake(); }); eye.observe(el); airs.add(a); if (L.moving()) a.begin(); else a.end();
      return () => { airs.delete(a); eye.disconnect(); };
    }, [key]);
    return L.h('canvas', { ref, className: 'lk-air', width: 1, height: 1, 'aria-hidden': true });
  };

  /* ---------- small answers: a few leaves when you tick something, drops when you water, fruit when you pick ---------- */
  let party = null;
  function burst(bits) {
    if (!L.moving() || document.hidden) return;
    if (party) return void party.add(bits);
    const el = document.createElement('canvas'), c = el.getContext('2d'); let all = bits, last = performance.now(), id; el.className = 'lk-party'; el.setAttribute('aria-hidden', 'true'); el.width = innerWidth; el.height = innerHeight; document.body.append(el);
    const step = ms => { const dt = Math.min(.05, (ms - last) / 1000); last = ms; c.clearRect(0, 0, el.width, el.height);
      all = all.filter(p => (p.age += dt) < p.life); all.forEach(p => { if (p.age < 0) return; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.s * dt; c.globalAlpha = Math.min(1, (p.life - p.age) * 3); c.fillStyle = c.strokeStyle = p.c; c.save(); c.translate(p.x, p.y); c.rotate(p.r); SHAPE[p.k](c, p.q); c.restore(); });
      if (all.length) id = requestAnimationFrame(step); else party.clear(); };
    party = { add: b => { all = all.concat(b); }, clear() { cancelAnimationFrame(id); el.remove(); party = null; } }; id = requestAnimationFrame(step);
  }
  const theme = () => L.theme()[L.now];
  L.cheer = (x, y) => burst(Array.from({ length: 12 }, () => { const a = rnd(0, TAU), v = rnd(60, 170); return { k: 'leaf', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 260, r: rnd(0, TAU), s: rnd(-5, 5), q: rnd(3.5, 6.5), c: pick(theme().leaf.concat(theme().acc)), age: 0, life: rnd(.55, .95) }; }));
  const tree = () => { const a = [...airs].pop(); if (!a) return null; const b = a.el.getBoundingClientRect(); return { x: b.left + a.o.x, y: b.top + a.o.ground, s: a.o.size }; };
  L.rainOn = () => { const t = tree(); if (t) burst(Array.from({ length: 34 }, () => ({ k: 'tear', x: t.x + rnd(-120, 120) * t.s, y: t.y - rnd(300, 380) * t.s, vx: 0, vy: 40, g: 620, r: 0, s: 0, q: rnd(3, 5.5), c: '#4fb3e8', age: -rnd(0, .7), life: rnd(.55, .85) }))); };
  L.dropFruit = n => { const t = tree(); if (t) burst(Array.from({ length: Math.min(18, 5 + n * 2) }, () => ({ k: 'dot', x: t.x + rnd(-95, 95) * t.s, y: t.y - rnd(150, 270) * t.s, vx: rnd(-50, 50), vy: -rnd(60, 170), g: 640, r: 0, s: 0, q: rnd(4, 7), c: pick([theme().map, theme().acc]), age: -rnd(0, .25), life: rnd(.8, 1.1) }))); };
  /* on click, before the page moves the finished task to another place */
  document.addEventListener('click', e => { const b = e.target; if (!L.g || !document.documentElement.classList.contains('lk') || b.type !== 'checkbox' || !b.checked || !b.closest('#main') || b.closest('.lk-settings')) return; const r = b.getBoundingClientRect(); if (r.width) L.cheer(r.left + r.width / 2, r.top + r.height / 2); }, true);

  /* ---------- switching pages: the highlight glides along the menu, the page comes in from the side you go to, the old view melts into the new ---------- */
  const EASE = 'cubic-bezier(.2, .7, .2, 1)', all = q => [...document.querySelectorAll(q)], BARS = ['.lk-places', '.lk-tabs > div'];
  let left = null, ghost = null;
  /* called while the old page is still there */
  L.leave = () => { left = left || { scene: document.querySelector('.lk-scene'), pills: BARS.map(q => { const e = document.querySelector(q + ' [aria-current=page]'); return e && { e, r: e.getBoundingClientRect() }; }) }; };
  L.arrive = (route, side) => {      /* side: 1 from the right, -1 from the left, 0 when the site opens */
    const was = left; left = null; if (ghost) { ghost.remove(); ghost = null; }
    if (!L.moving() || !Element.prototype.animate) return;
    const go = (e, from, ms, wait) => e.animate([from, {}], { duration: ms, delay: wait || 0, easing: EASE, fill: 'backwards' }), slide = (q, ms, wait, far) => all(q).forEach((e, i) => go(e, { opacity: 0, transform: `translateX(${side * (far || 56)}px)` }, ms, i * (wait || 0)));
    if (was) {
      const box = document.querySelector('#root > div.flex');
      if (was.scene && !was.scene.isConnected && box) { const g = ghost = was.scene; g.classList.add('lk-ghost'); g.setAttribute('aria-hidden', 'true'); box.append(g); const end = () => { g.remove(); if (ghost === g) ghost = null; }, a = g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-out', fill: 'forwards' }); a.onfinish = a.oncancel = end; }
      BARS.forEach((q, i) => { const o = was.pills[i], e = document.querySelector(q + ' [aria-current=page]'); if (!o || !e || o.e === e || !o.e.isConnected) return; const r = e.getBoundingClientRect(); if (!r.width || !o.r.width) return;
        const time = { duration: 300, easing: EASE }; const from = getComputedStyle(o.e).color; e.animate([{ color: from, backgroundColor: 'transparent' }, { color: from, backgroundColor: 'transparent', offset: .25 }, { color: getComputedStyle(e).color, backgroundColor: 'transparent' }], 300); e.animate([{ opacity: 1, left: o.r.left - r.left + 'px', right: r.right - o.r.right + 'px' }, { opacity: 1, left: '0px', right: '0px' }], { ...time, pseudoElement: '::before' }); });
      all('.lk-bottom [aria-current=page] svg').forEach(e => e.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.18)', offset: .6 }, {}], { duration: 280, easing: 'ease-out' }));
    }
    if (route === 'home') { if (side) { slide('.lk-hero', 300); slide('.lk-tree', 300); slide('.lk-panel', 340, 0, 90); slide('.lk-more', 340); } else { all('.lk-panel > section').forEach((e, i) => go(e, { transform: 'translateY(22px)', opacity: 0 }, 340, i * 60)); all('.lk-hero').forEach(e => go(e, { opacity: 0 }, 320)); } }   /* the panel may move sideways, never up or down: the page measures how high it is */
    else if (route === 'plan') { slide('.lk-plan aside', 320); all('.lk-map').forEach(e => go(e, { opacity: 0 }, 260)); all('.lk-stop').forEach((e, i) => go(e, { opacity: 0, transform: 'translate(-15px, -15px) scale(.6)' }, 260, 80 + Math.min(i, 14) * 45)); }
    else if (route === 'grove') { slide('.lk-home', 320); all('.lk-window').forEach((e, i) => go(e, { opacity: 0, transform: 'translateY(16px)' }, 300, i * 40)); }
    else slide('#main', 300, 0, side ? 72 : 1);
  };
})();
