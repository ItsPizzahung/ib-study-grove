/* The view behind the page: sky, hills and your tree. One still picture, drawn again only when something about it changes. */
(function () {
  var L = window.look = window.look || {};
  function rng(n) { return function () { n |= 0; n = n + 0x6D2B79F5 | 0; var t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function f(n) { return n.toFixed(1); }
  L.rng = rng;
  /* a tree as a list of branches and the places where leaves go */
  L.branch = function (x, y, o) {
    var r = rng(o.seed), S = [], T = [], u = function (a, b) { return a + (b - a) * r(); };
    (function go(x, y, a, l, d, w) {
      var x2 = x + l * Math.cos(a), y2 = y + l * Math.sin(a), mx = (x + x2) / 2 + u(-.08, .08) * l, my = (y + y2) / 2;
      S.push([x, y, mx, my, x2, y2, w]); if (d === 0) { T.push([x2, y2, a]); return; }
      (r() < .72 || d > o.depth - 2 ? [-1, 1] : [-1, .1, 1]).forEach(function (k) { go(x2, y2, a + k * o.spread * u(.65, 1.25), l * o.shrink * u(.85, 1.1), d - 1, w * .66); });
    })(x, y, -Math.PI / 2, o.len, o.depth, o.width);
    return { S: S, T: T };
  };
  L.wood = function (S, c, glow) {
    var line = function (w) { return S.map(function (s) { return '<path d="M' + f(s[0]) + ' ' + f(s[1]) + 'Q' + f(s[2]) + ' ' + f(s[3]) + ' ' + f(s[4]) + ' ' + f(s[5]) + '" stroke-width="' + f(w(s[6])) + '"/>'; }).join(''); };
    return (glow ? '<g stroke="' + glow + '" opacity=".35" fill="none" stroke-linecap="round">' + line(function (w) { return w + 9; }) + '</g>' : '') + '<g stroke="' + c + '" fill="none" stroke-linecap="round">' + line(function (w) { return Math.max(1.6, w); }) + '</g>';
  };
  function hill(W, y, a, k, p, c) { for (var d = 'M0 3000', x = 0; x <= W + 24; x += 24) d += 'L' + x + ' ' + f(y + a * Math.sin(x * k + p) + a * .4 * Math.sin(x * k * 2.3 + p * 2)); return '<path d="' + d + 'L' + (W + 24) + ' 3000Z" fill="' + c + '"/>'; }
  L.hill = hill;

  /* the young trees of the first 12 levels: a seed, a sprout, then a tree that fills out */
  L.trees = {
    young: function (o) {
      var t = o.theme, x = o.x, y = o.y, n = Math.min(o.level, 14), r = rng(3), s = o.size, i;
      if (n < 1) return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + 30 * s + '" ry="' + 9 * s + '" fill="' + t.wood + '"/><path d="M' + x + ' ' + (y - 4) + 'q-2-' + 14 * s + ' 6-' + 20 * s + '" stroke="' + t.leaf[3] + '" stroke-width="' + 4 * s + '" fill="none" stroke-linecap="round"/><ellipse cx="' + (x + 10 * s) + '" cy="' + (y - 25 * s) + '" rx="' + 9 * s + '" ry="' + 5 * s + '" transform="rotate(-30 ' + (x + 10 * s) + ' ' + (y - 25 * s) + ')" fill="' + t.leaf[3] + '"/>';
      if (n < 3) {
        var h = (46 + n * 26) * s, g = '<path d="M' + x + ' ' + y + 'q' + -6 * s + ' ' + -h / 2 + ' 0 ' + -h + '" stroke="' + t.leaf[0] + '" stroke-width="' + 6 * s + '" fill="none" stroke-linecap="round"/>';
        for (i = 0; i < 2 + n * 2; i++) { var a = i % 2 ? 1 : -1, ly = y - h * (1 - i * .22); g += '<ellipse cx="' + (x + a * 20 * s) + '" cy="' + (ly - 6 * s) + '" rx="' + 22 * s + '" ry="' + 11 * s + '" transform="rotate(' + a * -28 + ' ' + (x + a * 20 * s) + ' ' + (ly - 6 * s) + ')" fill="' + t.leaf[i % 4] + '"/>'; }
        return g;
      }
      var k = (n - 3) / 11, b = L.branch(x, y, { seed: 3, len: (40 + 36 * k) * s, depth: n < 5 ? 3 : n < 8 ? 4 : n < 11 ? 5 : 6, spread: .52, width: (9 + 23 * k) * s, shrink: .79 }), out = L.wood(b.S, t.wood), q = (30 - 12 * k) * s;
      b.T.forEach(function (p) { for (i = 0; i < 2; i++) out += '<ellipse cx="' + f(p[0] + (r() - .5) * q * 1.2) + '" cy="' + f(p[1] + (r() - .5) * q) + '" rx="' + f(q * (.75 + r() * .5)) + '" ry="' + f(q * (.6 + r() * .35)) + '" fill="' + t.leaf[Math.floor(r() * 4)] + '"/>'; });
      return out;
    }
  };

  /* small drawing kit for the themed trees. A tree is drawn around its foot at 0,0 and is about 300 high. */
  L.kit = function (seed) {
    var r = rng(seed), n = function (v) { return typeof v === 'number' ? +v.toFixed(1) : v; }, k = {
      r: r, u: function (a, b) { return a + (b - a) * r(); }, pick: function (a) { return a[Math.floor(r() * a.length)]; },
      C: function (x, y, q, c, e) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(q) + '" fill="' + c + '" ' + (e || '') + '/>'; },
      E: function (x, y, a, b, c, e) { return '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(a) + '" ry="' + n(b) + '" fill="' + c + '" ' + (e || '') + '/>'; },
      R: function (x, y, a, b, c, e) { return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(a) + '" height="' + n(b) + '" fill="' + c + '" ' + (e || '') + '/>'; },
      P: function (d, c, e) { return '<path d="' + d + '" fill="' + c + '" ' + (e || '') + '/>'; },
      S: function (d, c, w, e) { return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + n(w) + '" fill="none" stroke-linecap="round" stroke-linejoin="round" ' + (e || '') + '/>'; },
      G: function (s, t, e) { return '<g transform="' + t + '" ' + (e || '') + '>' + s + '</g>'; },
      put: function (s, x, y, q, a) { return '<g transform="translate(' + n(x) + ' ' + n(y) + ')' + (a ? ' rotate(' + n(a) + ')' : '') + (q && q !== 1 ? ' scale(' + (typeof q === 'number' ? +q.toFixed(3) : q) + ')' : '') + '">' + s + '</g>'; },
      rep: function (m, fn) { for (var s = '', i = 0; i < m; i++) s += fn(i); return s; },
      tree: function (o) { return L.branch(0, 0, Object.assign({ seed: seed, len: 72, depth: 6, spread: .52, width: 30, shrink: .79 }, o)); },
      wood: L.wood, tips: function (T, m, fn) { return T.map(function (p, j) { return k.rep(m, function (i) { return fn(p[0], p[1], p[2] * 57.3 + 90, i, j); }); }).join(''); },
      glow: function (x, y, q, c, m) { m = m || 1; return k.C(x, y, q, c, 'opacity="' + .10 * m + '"') + k.C(x, y, q * .72, c, 'opacity="' + .14 * m + '"') + k.C(x, y, q * .46, c, 'opacity="' + .2 * m + '"'); },
      stars: function (m, W, H, c) { return k.rep(m, function () { return k.C(r() * W, r() * H, .6 + r() * 1.4, c || '#fff', 'opacity="' + n(.3 + r() * .65) + '"'); }); },
      moon: function (x, y, q, c, sky) { return k.C(x, y, q, c) + (sky ? k.C(x + q * .42, y - q * .2, q * .86, sky) : ''); }
    }; return k;
  };
  /* colours of one time of day, written short */
  L.shade = function (sky, hills, ink, panel, text, acc, accInk, light, wood, map, leaf) { return { sky: sky.split(' '), hills: hills.split(' '), ink: ink, panel: panel, text: text, acc: acc, accInk: accInk, light: light, wood: wood, map: map, leaf: leaf.split(' ') }; };
  L.list = [];
  L.tree = function (id, t) { t.id = id; L.themes[id] = t; L.list.push(t); };

  /* o: theme, when (day, night, midnight), W, H, ground (height of the grass line), x and size of the tree, level */
  L.scene = function (o) {
    var id = 'lk' + (L.count = (L.count || 0) + 1); o.id = id;  /* names inside each picture have to be its own, or two pictures on one page would share colours */
    var t = o.theme, W = o.W, H = o.H, g = o.ground, r = rng(7), s = '', i, def = L.themes[o.tree] || L.themes.valley, moon = o.when !== 'day', side = o.phone || (W < 1000 && !o.band), lx = side ? W * .86 : o.x - W * .17, ly = o.phone ? 104 : W < 1000 ? 124 : Math.max(96, g * .34), h = Math.min(1, g / 460), k = L.kit(def.seed || 5);
    Object.assign(o, { t: t, g: g, h: h, y: g - 4, lx: lx, ly: ly, day: o.when === 'day', night: o.when === 'night', mid: o.when === 'midnight' });
    s += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + t.sky[0] + '"/><stop offset=".6" stop-color="' + t.sky[1] + '"/><stop offset="1" stop-color="' + t.sky[2] + '"/></linearGradient></defs><rect width="' + W + '" height="' + (g + 10) + '" fill="url(#' + id + ')"/>';
    if (moon && def.stars !== 0) for (i = 0; i < (o.mid ? 130 : 60) * (def.stars || 1); i++) s += '<circle cx="' + f(r() * W) + '" cy="' + f(r() * g * .8) + '" r="' + f(.6 + r() * 1.3) + '" fill="#fff" opacity="' + f(.3 + r() * .6) + '"/>';
    if (o.band) { }
    else if (def.sky) s += def.sky(k, o);
    else if (o.mid) s += '<circle cx="' + o.x + '" cy="' + f(g * .48) + '" r="' + f(g * .4) + '" fill="' + t.light + '" opacity=".07"/><circle cx="' + o.x + '" cy="' + f(g * .48) + '" r="' + f(g * .31) + '" fill="' + t.light + '" opacity=".13"/><circle cx="' + o.x + '" cy="' + f(g * .48) + '" r="' + f(g * .24) + '" fill="' + t.light + '" opacity=".9"/>';
    else s += '<circle cx="' + f(lx) + '" cy="' + f(ly) + '" r="' + (moon ? 30 : 44) + '" fill="' + t.light + '"/>' + (moon ? '<circle cx="' + f(lx + 13) + '" cy="' + f(ly - 6) + '" r="26" fill="' + t.sky[0] + '"/>' : '');
    s += def.land && !o.band ? def.land(k, o) : hill(W, g - 150 * h, 36 * h, .005, 1, t.hills[0]) + hill(W, g - 104 * h, 28 * h, .007, 3, t.hills[1]) + hill(W, g - 54 * h, 20 * h, .006, 2, t.hills[2]);
    s += hill(W, g - 10, 9, .006, 1, t.hills[3]);
    if (!o.band) s += def.draw ? k.put(def.draw(k, o) + (o.awake && def.friend ? def.friend(k, o) : ''), o.x, o.y, o.size) : L.trees.young(o);
    if (!o.band && def.front) s += def.front(k, o);
    if (o.band) s += hill(W, g + 26, 7, .008, 4, 'rgb(var(--canvas))');
    return '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + s + '</svg>';
  };
})();
