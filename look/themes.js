/* Colours. Every theme is a short list for day, night and midnight; everything else on the page is worked out from it. */
(function () {
  var L = window.look = window.look || {};
  /* sky: top, middle, horizon. hills: far to near. ink: text on the sky. panel + text: where you read. acc: the button. */
  L.themes = {
    valley: {
      name: 'Valley', tree: 'young',
      day: { sky: ['#7fc8ea', '#c9ecef', '#fdf3cf'], hills: ['#a9d3dc', '#7fbcb4', '#4e9c84', '#2f7a62'], ink: '#0f3540', panel: '#ffffff', text: '#12343b', acc: '#ffcf3f', accInk: '#12343b', light: '#fff6c8', wood: '#5b3f3a', leaf: ['#2f8a5b', '#46a368', '#1f7352', '#74bd6a'], map: '#d8302f' },
      night: { sky: ['#1d2b5f', '#5a4f8c', '#a05a7c'], hills: ['#5b5f96', '#3e5585', '#274a68', '#183a4c'], ink: '#fff4e2', panel: '#132a39', text: '#ecf4ee', acc: '#ffc657', accInk: '#2c1d0c', light: '#ffe9bb', wood: '#2f2438', leaf: ['#2c6a63', '#3b8073', '#215458', '#5b9a7c'], map: '#ff7a5c' },
      midnight: { sky: ['#040a1c', '#0a1833', '#143a52'], hills: ['#10294a', '#0d213c', '#0a1a30', '#071324'], ink: '#dcebff', panel: '#0a1728', text: '#d6e5f6', acc: '#8fe8c2', accInk: '#05281d', light: '#eef6ff', wood: '#1a2238', leaf: ['#123c4a', '#184d58', '#0f3040', '#23635f'], map: '#8fe8c2' }
    }
  };
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function hex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, t) { a = rgb(a); b = rgb(b); return hex(a.map(function (v, i) { return v + (b[i] - v) * t; })); }
  function lum(h) { return rgb(h).reduce(function (s, v, i) { v /= 255; return s + (v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)) * [.2126, .7152, .0722][i]; }, 0); }
  function contrast(a, b) { a = lum(a); b = lum(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }
  /* moves a colour towards black or white until it can be read on every one of the backgrounds */
  function readable(c, on, min) {
    on = [].concat(on); min = min || 4.6; var to = lum(on[0]) > .3 ? '#000000' : '#ffffff', ok = function (x) { return on.every(function (b) { return contrast(x, b) >= min; }); };
    for (var t = 0; t <= 1; t += .04) { var x = mix(c, to, t); if (ok(x)) return x; } return to;
  }
  L.color = { mix: mix, lum: lum, contrast: contrast, readable: readable };

  L.vars = function (t) {
    var dark = lum(t.panel) < .3, p = t.panel, x = t.text, v = {};
    var canvas = dark ? mix(p, '#000000', .28) : mix(p, t.hills[1], .17), sunken = mix(p, x, dark ? .09 : .06), backs = [p, canvas, sunken];
    v.canvas = canvas; v.surface = p; v.sunken = sunken; v.line = mix(p, x, .15); v['line-strong'] = mix(p, x, .3);
    v.ink = readable(x, backs, 7); v['ink-2'] = readable(mix(x, p, .22), backs, 5.5); v['ink-3'] = readable(mix(x, p, .4), backs);
    var main = dark ? readable(t.acc, backs) : readable(t.hills[3], ['#ffffff'].concat(backs)), on = dark ? t.accInk : '#ffffff';
    v.side = dark ? mix(p, x, .08) : main; v['side-2'] = dark ? mix(p, x, .16) : mix(main, '#ffffff', .12); v['side-ink'] = on; v['side-mute'] = mix(on, main, .25);
    v.forest = main; v['forest-ink'] = dark ? main : readable(mix(main, '#000000', .2), backs); v.moss = mix(main, p, .35); v.wood = t.wood; v['wood-dark'] = mix(t.wood, '#000000', .3); v['wood-light'] = mix(t.wood, '#ffffff', .35);
    [['urgent', '#d3503a'], ['soon', '#e09a35'], ['done', '#4f9d63'], ['study', '#4a83bd'], ['low', '#8b8f8c'], ['butter', '#e0b64a']].forEach(function (s) {
      var soft = mix(p, s[1], dark ? .2 : .16); v[s[0]] = dark ? mix(s[1], '#ffffff', .12) : s[1]; v[s[0] + '-soft'] = soft; v[s[0] + '-ink'] = readable(s[1], [soft, p, canvas]);
    });
    return { vars: v, dark: dark };
  };
  /* a block of colour that white writing can sit on */
  L.block = function (c) { for (var t = 0; t < 1; t += .04) { var x = mix(c, '#0b1a22', t); if (contrast(x, '#ffffff') >= 4.6) return x; } return '#334455'; };

  L.paint = function (t) {
    var d = document.documentElement, r = L.vars(t), k, c, m;
    for (k in r.vars) { c = rgb(r.vars[k]); d.style.setProperty('--' + k, c.join(' ')); }
    [['sky-ink', t.ink], ['acc', t.acc], ['acc-ink', t.accInk], ['panel', t.panel], ['text', t.text], ['near', t.hills[3]], ['map', t.map]].forEach(function (x) { d.style.setProperty('--lk-' + x[0], x[1]); });
    d.style.setProperty('--lk-pill', L.color.lum(t.ink) > .4 ? 'rgba(0,0,0,.3)' : 'rgba(255,255,255,.62)');
    d.style.colorScheme = r.dark ? 'dark' : 'light'; d.classList.toggle('lk-dark', r.dark);
    m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t.sky[0];
  };
})();
