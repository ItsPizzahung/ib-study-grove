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

  /* o: theme, when (day, night, midnight), W, H, ground (height of the grass line), x and size of the tree, level */
  L.scene = function (o) {
    var t = o.theme, W = o.W, H = o.H, g = o.ground, r = rng(7), s = '', i, moon = o.when !== 'day', lx = o.phone || (W < 1000 && !o.band) ? W * .86 : o.x - W * .17, ly = o.phone ? 104 : W < 1000 ? 124 : Math.max(96, g * .34), h = Math.min(1, g / 460);
    s += '<defs><linearGradient id="lk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + t.sky[0] + '"/><stop offset=".6" stop-color="' + t.sky[1] + '"/><stop offset="1" stop-color="' + t.sky[2] + '"/></linearGradient></defs><rect width="' + W + '" height="' + (g + 10) + '" fill="url(#lk-sky)"/>';
    if (moon) for (i = 0; i < (o.when === 'midnight' ? 130 : 60); i++) s += '<circle cx="' + f(r() * W) + '" cy="' + f(r() * g * .8) + '" r="' + f(.6 + r() * 1.3) + '" fill="#fff" opacity="' + f(.3 + r() * .6) + '"/>';
    if (o.sky) s += o.sky(o); else if (o.band) { }
    else if (o.when === 'midnight') s += '<circle cx="' + o.x + '" cy="' + f(g * .48) + '" r="' + f(g * .4) + '" fill="' + t.light + '" opacity=".07"/><circle cx="' + o.x + '" cy="' + f(g * .48) + '" r="' + f(g * .31) + '" fill="' + t.light + '" opacity=".13"/><circle cx="' + o.x + '" cy="' + f(g * .48) + '" r="' + f(g * .24) + '" fill="' + t.light + '" opacity=".9"/>';
    else s += '<circle cx="' + f(lx) + '" cy="' + f(ly) + '" r="' + (moon ? 30 : 44) + '" fill="' + t.light + '"/>' + (moon ? '<circle cx="' + f(lx + 13) + '" cy="' + f(ly - 6) + '" r="26" fill="' + t.sky[0] + '"/>' : '');
    s += hill(W, g - 150 * h, 36 * h, .005, 1, t.hills[0]) + hill(W, g - 104 * h, 28 * h, .007, 3, t.hills[1]) + hill(W, g - 54 * h, 20 * h, .006, 2, t.hills[2]) + hill(W, g - 10, 9, .006, 1, t.hills[3]);
    if (!o.band) s += (L.trees[o.tree] || L.trees.young)(Object.assign({}, o, { y: g - 4 }));
    if (o.band) s += hill(W, g + 26, 7, .008, 4, 'rgb(var(--canvas))');
    return '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + s + '</svg>';
  };
})();
