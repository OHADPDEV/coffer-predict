(function () {
'use strict';
var APP = document.documentElement.dataset.app;
var DISK = window.DISK || null, SAMPLE = !!(DISK && DISK.sample);
var KEY = 'coffer.' + APP + '.', CODE = /^([A-Za-z0-9-]{20,64})\.([A-Za-z0-9_-]{43})$/, MAX = 2e6;
var STALE_MIN = 90, ENOUGH = 30, TZ = 'Asia/Jerusalem';
var S = { d: null, sig: '', problem: '', range: 'week', reading: false, open: {}, shown: {}, live: [], loaded: false, code: '', codeMsg: '', update: null, install: null, seen: {} };
function keep(k, v) { try { if (v === undefined) return localStorage.getItem(KEY + k); if (v === null) return localStorage.removeItem(KEY + k); localStorage.setItem(KEY + k, v); return true; } catch (e) { return null; } }
function h(tag, a) {
  var e = document.createElement(tag), i;
  for (i in a || {}) { if (a[i] == null || a[i] === false) continue; if (i.slice(0, 2) === 'on') e.addEventListener(i.slice(2), a[i]); else if (i === 'style') e.style.cssText = a[i]; else e.setAttribute(i, a[i] === true ? '' : a[i]); }
  add(e, Array.prototype.slice.call(arguments, 2)); return e;
}
function add(e, k) { if (k == null || k === false || k === '') return; if (Array.isArray(k)) k.forEach(function (x) { add(e, x); }); else e.appendChild(k.nodeType ? k : document.createTextNode(String(k))); }
function s(tag, a) { var e = document.createElementNS('http://www.w3.org/2000/svg', tag), i; for (i in a || {}) e.setAttribute(i, a[i]); for (i = 2; i < arguments.length; i++) if (arguments[i]) e.appendChild(arguments[i]); return e; }
function L(fn) { var w = h('span', { 'class': 'live' }, fn()); S.live.push(function () { w.replaceChildren(); add(w, fn()); }); return w; }
function arr(x) { if (x == null || x === '') return []; if (Array.isArray(x)) return x; if (typeof x === 'object' && Array.isArray(x.value) && 'Count' in x) return x.value; return [x]; }
function objs(x) { return arr(x).filter(function (o) { return o && typeof o === 'object' && !Array.isArray(o); }); }
function one(x) { return objs(x)[0] || null; }
function num(x) { if (x == null || x === '' || typeof x === 'boolean' || typeof x === 'object') return null; x = Number(x); return isFinite(x) ? x : null; }
function ts(x) { if (!x) return null; var m = /^\/Date\((-?\d+)/.exec(x), t = m ? +m[1] : Date.parse(x); return isFinite(t) ? t : null; }
function curve(c) { c = arr(c); if (c.length && !Array.isArray(c[0])) c = [c]; return c.map(function (p) { p = arr(p); return [ts(p[0]), num(p[1])]; }).filter(function (p) { return p[0] != null && p[1] != null; }); }
function sign(x) { x = Math.round((x || 0) * 100) / 100; return x > 0 ? 1 : x < 0 ? -1 : 0; }
function clean(x) { if (typeof x !== 'string' && typeof x !== 'number') return ''; x = String(x).replace(/[\u0000-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u2028-\u202E\u2060-\u2069\uFEFF]+/g, ' ').replace(/\s+/g, ' ').trim(); return x.length > 400 ? x.slice(0, 400) + '\u2026' : x; }
function heb(x) { return /[\u05D0-\u05EA]/.test(x); }
function group(x, d) { return Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); }
function N(t, c) { return h('span', { 'class': 'n' + (c ? ' ' + c : ''), dir: 'ltr' }, t); }
var DASH = '\u2013', MINUS = '\u2212';
function money(x) { x = num(x); return N(x == null ? DASH : (sign(x) < 0 ? MINUS : '') + '$' + group(x, 2)); }
function count(x) { x = num(x); return N(x == null ? DASH : Math.abs(x).toLocaleString('en-US', { maximumFractionDigits: Math.abs(x) < 100 ? 1 : 0 })); }
function pct(x, d) { x = num(x); return N(x == null ? DASH : (sign(x) < 0 ? MINUS : '') + group(x, d == null ? 2 : d) + '%'); }
function rate(x) { x = num(x); return N(x == null ? DASH : tenth(x) + '%'); }
function tenth(x) { return (Math.round(x * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 }); }
function unit(x) { x = num(x); return x == null || x < 0 || x > 1 ? null : x; }
function chance(x) { x = unit(x); if (x == null) return DASH; x *= 100; return x > 0 && x < .1 ? '<0.1%' : x < 100 && x > 99.9 ? '>99.9%' : tenth(x) + '%'; }
function points(x) { x = num(x); if (x == null) return N(DASH); x = Math.round(x * 10) / 10; return N((x > 0 ? '+' : x < 0 ? MINUS : '') + group(x, 1)); }
function shard(g) { return s('svg', { viewBox: '0 0 11 12', 'aria-hidden': 'true' }, g > 0 ? s('path', { d: 'M5.5 0 11 12 5.5 8.8 0 12Z', fill: 'currentColor' }) : g < 0 ? s('path', { d: 'M5.5 12 11 0 5.5 3.2 0 0Z', fill: 'currentColor' }) : s('path', { d: 'M1 5h9v2H1Z', fill: 'currentColor' })); }
function chg(x, kind, second, digits) {
  x = num(x); if (x == null) return N(DASH, 'soft');
  var g = sign(x), sg = g > 0 ? '+' : g < 0 ? MINUS : '';
  function f(v, k, d) { return k === '$' ? sg + '$' + group(v, 2) : sg + group(v, d == null ? 2 : d) + '%'; }
  second = num(second);
  return h('span', { 'class': 'chg ' + (g > 0 ? 'up' : g < 0 ? 'down' : 'flat'), dir: 'ltr' }, shard(g), h('span', { 'class': 'sr' }, g > 0 ? 'רווח ' : g < 0 ? 'הפסד ' : 'ללא שינוי '), f(x, kind || '%') + (second == null ? '' : ' (' + f(second, '%', digits) + ')'));
}
function txt(t) {
  if (t == null) return []; t = String(typeof t === 'object' ? JSON.stringify(t) : t);
  var out = [], last = 0, m, re = /(^|[\s(])([+\-\u2212]?\$?\d[\d,.:]*\d%?|[+\-\u2212]?\$?\d%?)/g;
  while ((m = re.exec(t))) { var at = m.index + m[1].length; out.push(t.slice(last, at), h('span', { 'class': 'x', dir: 'ltr' }, m[2].replace(/^-/, MINUS))); last = at + m[2].length; }
  out.push(t.slice(last)); return out;
}
var fmts = {};
function fmt(t, o, z) { var k = JSON.stringify(o) + (z || ''); fmts[k] = fmts[k] || new Intl.DateTimeFormat('he-IL', Object.assign({ timeZone: z || TZ, hourCycle: 'h23' }, o)); return fmts[k].format(t); }
function clock(t) { return fmt(t, { hour: '2-digit', minute: '2-digit' }); }
function dayKey(t, z) { return fmt(t, { year: 'numeric', month: '2-digit', day: '2-digit' }, z); }
function when(x) { var t = typeof x === 'number' ? x : ts(x); if (t == null) return 'לא ידוע'; return dayKey(t) === dayKey(Date.now()) ? 'היום ' + clock(t) : fmt(t, { weekday: 'short', day: 'numeric', month: 'numeric' }) + ' ' + clock(t); }
function date(x) { var t = ts(x); return t == null ? null : fmt(t, { day: 'numeric', month: 'numeric', year: 'numeric' }); }
function due(x) {
  var t = ts(x), now = Date.now(); if (t == null) return 'לא ידוע'; if (t < now) return 'המועד עבר, ממתינים לתשובה';
  if (dayKey(t) === dayKey(now)) return 'היום ' + clock(t); if (dayKey(t) === dayKey(now + 864e5)) return 'מחר ' + clock(t);
  return t - now > 180 * 864e5 ? date(x) : when(t);
}
function ago(min) {
  if (min == null) return 'לא ידוע'; min = Math.max(0, Math.round(min));
  if (min < 1) return 'ממש עכשיו'; if (min === 1) return 'לפני דקה'; if (min < 60) return 'לפני ' + min + ' דקות';
  var u = Math.round(min / 60); if (u === 1) return 'לפני שעה'; if (u === 2) return 'לפני שעתיים'; if (u < 24) return 'לפני ' + u + ' שעות';
  u = Math.round(u / 24); return u === 1 ? 'לפני יום' : u === 2 ? 'לפני יומיים' : 'לפני ' + u + ' ימים';
}
var RISK = { low: ['סיכון נמוך', 1], medium: ['סיכון בינוני', 2], high: ['סיכון גבוה', 3], veryhigh: ['סיכון גבוה מאוד', 4] };
var ACTION = { buy: 'קנייה', sell: 'מכירה', won: 'צדקנו', lost: 'טעינו', refund: 'החזר כספי' };
var TRACK = 'חשבון מעקב, לא נכלל בסכום';
var NOTPAST = 'לא היה אפשר לבדוק על העבר';
function side(p) { var x = String(p.side == null ? '' : p.side).toLowerCase(); return x === 'yes' || x === 'no' ? x : ''; }
function text(x) { x = clean(x); return heb(x) ? h('bdi', { dir: 'rtl' }, txt(x)) : h('bdi', { dir: 'ltr', lang: 'en' }, x); }
function title(o, cls) { var x = clean(o.name_he) || clean(o.name) || clean(o.pick_he) || clean(o.pick) || clean(o.symbol) || 'תחזית בלי שם', r = heb(x); return h('span', { 'class': 'q' + (r ? '' : ' en') + (cls ? ' ' + cls : ''), dir: r ? 'rtl' : 'ltr', lang: r ? null : 'en' }, r ? txt(x) : x); }
function pick(o, word) {
  var d = side(o), w = clean(o.pick_he) || clean(o.pick); if (/^(yes|no|כן|לא)$/i.test(w)) w = ''; if (!d && !w) return null;
  return h('p', { 'class': 'pick' }, word === '' ? '' : (word || 'בחרנו') + ' ', d && h('b', { 'class': d }, d === 'yes' ? 'כן' : 'לא'), d && w ? ': ' : '', w && text(w));
}
function yes(o, v) { v = unit(v); var d = side(o); return v == null || !d ? null : d === 'yes' ? v : 1 - v; }
function bar(o, v) {
  var y = yes(o, v), d = side(o); if (y == null) return h('p', { 'class': 'meta', style: 'margin-top:8px' }, 'אין כרגע מחיר שוק להצגה.');
  return [h('div', { 'class': 'bar', 'aria-hidden': 'true' }, y > 0 && h('i', { 'class': 'y', style: 'width:' + (y * 100).toFixed(2) + '%' }), y < 1 && h('i', { 'class': 'o' })),
    h('div', { 'class': 'yn' }, h('span', { 'class': 'yes' + (d === 'yes' ? ' on' : '') }, 'כן ', N(chance(y))), h('span', { 'class': 'no' + (d === 'no' ? ' on' : '') }, 'לא ', N(chance(Math.round((1 - y) * 1e6) / 1e6))))];
}
function read(raw) {
  if (raw.app && raw.app !== APP) throw new Error('data of another app: ' + raw.app);
  var d = Object.assign({}, raw);
  d.accounts = objs(raw.accounts).map(function (a) { return Object.assign({}, a, { id: String(a.id == null ? '' : a.id), curve: curve(a.curve), equity: num(a.equity), past: one(a.past) }); });
  ['positions', 'trades', 'feed', 'leaders', 'methods', 'byCategory', 'lab'].forEach(function (k) { d[k] = objs(raw[k]); });
  ['total', 'stats', 'health'].forEach(function (k) { d[k] = one(raw[k]) || {}; }); ['target', 'insight', 'manager', 'sample', 'past'].forEach(function (k) { d[k] = one(raw[k]); });
  d.curve = curve(raw.curve); d.checked = raw.leaders;   
  var boss = d.accounts.filter(function (a) { return a.id === 'portfolio'; })[0] || {}, ids = {};
  d.accounts = d.accounts.filter(function (a) { return a.id !== 'portfolio'; }); d.past = d.past || boss.past || null; d.lessons = objs(raw.lessons).length ? objs(raw.lessons) : objs(boss.lessons);
  d.accounts.forEach(function (a) { ids[a.id] = 1; a.pos = objs(a.positions).concat(d.positions.filter(function (p) { return p.account === a.id; })); a.closed = objs(a.recentTrades).concat(d.trades.filter(function (p) { return p.account === a.id; })); });
  function own(p) { return !ids[p.account]; } d.positions = d.positions.filter(own); d.trades = d.trades.filter(own); d.feed = d.feed.filter(own);
  d.start = num(d.total.start) || num(d.stats.deposited) || num(d.total.deposited) || 1000;
  if (num(d.total.equity) == null) throw new Error('total.equity is missing');
  d.startEach = num(raw.startEach) || 1000; d.at = ts(raw.updated);
  return d;
}
function over() { return !!S.d && S.d.weekOver === true; }
function ageMin(d) { var up = d.at != null ? (Date.now() - d.at) / 6e4 : null, a = num(d.health.dataAgeMin); return up == null ? a : Math.max(0, up) + Math.max(0, a || 0); }
function asOf(d) { return d.at == null ? null : d.at - Math.max(0, num(d.health.dataAgeMin) || 0) * 6e4; }
function stale(d) { if (d.weekOver === true) return false; var a = ageMin(d); return a != null && a > STALE_MIN; }
function spark(c, g) {
  var W = 64, H = 30, v = c.map(function (p) { return p[1]; }), e = s('svg', { 'class': 'spark ' + (g > 0 ? 'up' : g < 0 ? 'down' : 'flat'), viewBox: '0 0 64 30', 'aria-hidden': 'true', preserveAspectRatio: 'none' });
  if (v.length < 2) { e.appendChild(s('path', { d: 'M0 15H64' })); return e; }
  var st = Math.max(1, Math.floor(v.length / 40)); v = v.filter(function (_, i) { return i % st === 0 || i === v.length - 1; });
  var a = Math.min.apply(0, v), b = Math.max.apply(0, v), r = b - a || 1;
  e.appendChild(s('path', { d: 'M' + v.map(function (y, i) { return (i / (v.length - 1) * W).toFixed(1) + ' ' + (b === a ? 15 : 2 + (b - y) / r * (H - 4)).toFixed(1); }).join('L') })); return e;
}
function slice(c, range, dayPct, start) {
  if (!c.length) return { pts: c, base: start }; var last = c[c.length - 1], i = 0;
  if (range === 'day') { var z = TZ, k = dayKey(last[0], z); i = c.length - 1; while (i > 0 && dayKey(c[i - 1][0], z) === k) i--; i = Math.max(0, i - 1); return { pts: c.slice(i), base: num(dayPct) != null ? last[1] / (1 + dayPct / 100) : c[i][1] }; }
  if (range === 'three') { var from = last[0] - 3 * 864e5; while (i < c.length - 2 && c[i][0] < from) i++; return { pts: c.slice(i), base: i ? c[i][1] : start }; }
  return { pts: c, base: start };
}
function chart(get, height, onRead) {
  var box = h('div', { 'class': 'chart', tabindex: '0', role: 'slider', 'aria-label': 'קו השווי לאורך הזמן. חיצים ימינה ושמאלה לקריאת נקודות', 'data-key': 'chart', style: 'height:' + height + 'px' }), at = null, geo = null;
  function draw() {
    var w = box.clientWidth, g = get(), p = g.pts; if (!w || p.length < 2) return;
    var st = Math.max(1, Math.floor(p.length / Math.min(400, w))); p = p.filter(function (_, i) { return i % st === 0 || i === p.length - 1; });
    var v = p.map(function (x) { return x[1]; }).concat(g.base), lo = Math.min.apply(0, v), hi = Math.max.apply(0, v), pad = 20, right = w - 22, r = hi - lo;
    function X(i) { return i / (p.length - 1) * right; } function Y(y) { return r ? pad + (hi - y) / r * (height - 2 * pad) : height / 2; }
    geo = { p: p, right: right, base: g.base };
    if (at != null) at = Math.min(at, p.length - 1);
    var i = at == null ? p.length - 1 : at, dir = sign(p[i][1] / g.base * 100 - 100), x = X(i), y = Y(p[i][1]);
    box.className = 'chart ' + (dir > 0 ? 'up' : dir < 0 ? 'down' : 'flat');
    box.setAttribute('aria-valuemin', 0); box.setAttribute('aria-valuemax', p.length - 1); box.setAttribute('aria-valuenow', i); box.setAttribute('aria-valuetext', when(p[i][0]) + ', $' + group(p[i][1], 2));
    var d = dir < 0 ? 'M0 7 6.5 -7 0 -3.2 -6.5 -7Z' : dir > 0 ? 'M0 -7 6.5 7 0 3.2 -6.5 7Z' : 'M-5 -5H5V5H-5Z';
    box.replaceChildren(s('svg', { viewBox: '0 0 ' + w + ' ' + height, 'aria-hidden': 'true' },
      s('line', { 'class': 'base', x1: 0, x2: w, y1: Y(g.base), y2: Y(g.base) }),
      at != null && s('line', { 'class': 'cur', x1: x, x2: x, y1: 0, y2: height }),
      s('path', { 'class': 'ln', d: 'M' + p.map(function (q, j) { return X(j).toFixed(1) + ' ' + Y(q[1]).toFixed(1); }).join('L') }),
      s('path', { 'class': 'pt', d: d, transform: 'translate(' + x + ' ' + y + ')' })));
  }
  function go(i) { at = i; S.reading = i != null; draw(); onRead(i == null ? null : { t: geo.p[at][0], v: geo.p[at][1], base: geo.base }); }
  function move(e) { if (!geo || (e.pointerType !== 'mouse' && !box.hasPointerCapture(e.pointerId))) return; var x = e.clientX - box.getBoundingClientRect().left; go(Math.max(0, Math.min(geo.p.length - 1, Math.round(x / geo.right * (geo.p.length - 1))))); }
  function end() { if (at != null) go(null); }
  box.addEventListener('pointerdown', function (e) { try { box.setPointerCapture(e.pointerId); } catch (x) {} move(e); });
  box.addEventListener('pointermove', move); box.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') end(); }); box.addEventListener('pointercancel', end); box.addEventListener('pointerleave', end); box.addEventListener('blur', end);
  box.addEventListener('keydown', function (e) { if (!geo) return; var n = geo.p.length, k = e.key, i = at == null ? n - 1 : at; if (k === 'ArrowLeft') i -= 1; else if (k === 'ArrowRight') i += 1; else if (k === 'Home') i = 0; else if (k === 'End') i = n - 1; else if (k === 'Escape') return end(); else return; e.preventDefault(); go(Math.max(0, Math.min(n - 1, i))); });
  new ResizeObserver(draw).observe(box); S.live.push(function () { if (at == null) draw(); });
  return box;
}
function valueBlock(from, label, height) {
  var rdv = null, big = h('p', { 'class': 'big' }), rd = h('p', { 'class': 'hide' });
  function show() { var x = rdv ? rdv.v : from().equity, p = group(x || 0, 2).split('.'); big.replaceChildren(N([(x < 0 ? MINUS : '') + '$' + p[0], h('small', null, '.' + p[1])])); }
  show(); S.live.push(show);
  var chBox = h('div', null, L(function () { var p = from(); function usd(pc) { pc = num(pc); return pc == null ? null : p.equity - p.equity / (1 + pc / 100); }
    return h('dl', { 'class': 'changes' }, h('dt', null, 'היום'), h('dd', null, chg(usd(p.dayPct), '$', p.dayPct)), h('dt', null, 'השבוע'), h('dd', null, chg(usd(p.weekPct), '$', p.weekPct))); }));
  function get() { var p = from(); return slice(p.curve, S.range, p.dayPct, p.start); }
  var c = from().curve.length < 2 ? h('div', { 'class': 'nochart' }, 'הקו יופיע אחרי העדכונים הראשונים.') : chart(get, height, function (r) {
    rdv = r; show(); rd.className = r ? '' : 'hide'; chBox.className = r ? 'hide' : '';
    if (r) rd.replaceChildren(h('span', { 'class': 'soft' }, when(r.t)), h('br'), chg(r.v - r.base, '$', (r.v / r.base - 1) * 100));
  });
  var rg = h('div', { 'class': 'ranges', role: 'group', 'aria-label': 'טווח זמן' }, [['day', 'יום'], ['three', '3 ימים'], ['week', 'שבוע']].map(function (x) {
    return h('button', { type: 'button', 'data-key': 'r-' + x[0], 'aria-pressed': String(S.range === x[0]), onclick: function () { S.range = x[0]; rg.childNodes.forEach(function (b) { b.setAttribute('aria-pressed', String(b === this)); }, this); tick(); } }, x[1]); }));
  return [label, big, h('div', { 'class': 'under' }, chBox, rd), c, rg];
}
function facts(list, cls) { return h('dl', { 'class': 'facts' + (cls ? ' ' + cls : '') }, list.filter(Boolean).map(function (f) { return h('div', { 'class': f[2] || null }, h('dt', null, f[0]), h('dd', null, f[1])); })); }
function mini(list) { return h('dl', { 'class': 'mini' }, list.filter(Boolean).map(function (f) { return h('div', null, h('dt', null, f[0]), h('dd', null, f[1])); })); }
function risk(r) { var x = RISK[r]; if (!x) return null; return h('span', { 'class': 'risk' }, s.apply(0, ['svg', { viewBox: '0 0 19 12', 'aria-hidden': 'true' }].concat([1, 2, 3, 4].map(function (i) { return s('rect', { x: (i - 1) * 5, y: 12 - i * 3, width: 4, height: i * 3, 'class': i <= x[1] ? 'on' : '' }); }))), x[0]); }
function fold(key, head, body) { var d = h('details', { open: !!S.open[key], ontoggle: function () { S.open[key] = d.open; } }, h('summary', { 'data-key': key }, head), h('div', { 'class': 'more' }, body)); return h('li', null, d); }
function limited(key, list, n, make, empty, all) {
  if (!list.length) return h('p', { 'class': 'empty' }, empty);
  var show = S.shown[key] || n, left = list.length - show, k = 'more-' + key;
  function to(v, back) { return function () { S.shown[key] = v; render(); if (back) { var b = document.querySelector('[data-key="' + k + '"]'); if (b) b.scrollIntoView({ block: 'center' }); } }; }
  return [h('ul', { 'class': 'rows' }, list.slice(0, show).map(make)),
    left > 0 && h('button', { type: 'button', 'class': 'btn', 'data-key': k, onclick: to(all ? 1e6 : show + 20) }, all || (left === 1 ? 'להציג עוד אחת' : 'להציג עוד ' + Math.min(20, left))),
    all && left <= 0 && list.length > n && h('button', { type: 'button', 'class': 'btn', 'data-key': k, onclick: to(n, true) }, 'להציג פחות')];
}
function accName(id) { var a = S.d.accounts.filter(function (x) { return x.id === String(id); })[0]; return a && clean(a.name_he) || (id === 'portfolio' ? 'התיק הראשי' : clean(id)); }
function byValue(l) { function v(p) { var x = num(p.value); return x == null ? num(p.stake) || 0 : x; } return l.slice().sort(function (a, b) { return v(b) - v(a); }); }
function original(o) { var n = clean(o.name); return n && clean(o.name_he) && n !== clean(o.name_he) && h('p', { 'class': 'soft' }, 'השאלה במקור: ', text(n)); }
function position(p, inAccount) {
  var stake = num(p.stake), pay = num(p.payout), eq = num(S.d.total.equity), val = num(p.value);
  return fold('p|' + [p.account, p.symbol, side(p), p.openedAt].join('|') + (inAccount ? '|a' : ''), h('div', { 'class': 'pos' }, title(p, 'clamp'), pick(p), bar(p, p.marketProb),
    mini([['הושקע', money(stake)], ['אם נצדק נקבל', money(pay)], ['שווה עכשיו', [money(val), chg(p.pnl, '$', p.pnlPct, Math.abs(num(p.pnlPct)) < 1 ? 1 : 0)]], ['התשובה צפויה', due(p.closesAt)]])),
    [clean(p.why_he) && h('p', null, txt(clean(p.why_he))), original(p),
      stake != null && pay != null && h('p', { 'class': 'soft' }, 'אם נצדק, הרווח יהיה ', money(pay - stake), '. אם נטעה, כל הסכום שהושקע יאבד.'),
      facts([['הסיכוי שנצדק, לפי ההערכה שלנו', unit(p.ourProb) == null ? 'לא חושב' : N(chance(p.ourProb))], ['הסיכוי שנצדק, לפי השוק', N(chance(p.marketProb))], ['מחיר קנייה', N(chance(p.entry))], ['מחיר מכירה עכשיו', N(chance(p.price))], ['כמות חוזים', count(p.qty)],
        !inAccount && val != null && eq > 0 && ['חלק מהתיק', rate(val / eq * 100)], clean(p.category_he) && ['תחום', clean(p.category_he)], clean(p.venue) && ['אתר התחזיות', text(p.venue)], !inAccount && p.scout && ['מי הציע', accName(p.scout)], clean(p.horizon_he) && ['כמה זמן להחזיק', txt(clean(p.horizon_he))], ['נפתחה', when(p.openedAt)]])]);
}
function outcome(t) { return t.won === true ? 'צדקנו' : t.won === false ? 'טעינו' : 'נמכרה לפני התשובה'; }
function trade(t) {
  return fold('t|' + [t.account, t.symbol, side(t), t.openedAt, t.closedAt].join('|'), h('div', { 'class': 'row' },
    h('div', { 'class': 'a' }, title(t, 'clamp'), pick(t), h('div', { 'class': 'meta' }, h('span', null, outcome(t)), h('span', null, when(t.closedAt)))),
    h('div', { 'class': 'b start' }, chg(t.pnl, '$'))),
    [clean(t.why_he) && h('p', null, txt(clean(t.why_he))), original(t), facts([['הושקע', money(t.stake)], ['רווח או הפסד', chg(t.pnl, '$', t.pnlPct)], ['מחיר קנייה', N(chance(t.entry))], [t.won == null ? 'מחיר מכירה' : 'ערך אחרי התשובה', N(chance(t.exit))], clean(t.category_he) && ['תחום', clean(t.category_he)], clean(t.venue) && ['אתר התחזיות', text(t.venue)], ['נפתחה', when(t.openedAt)]])]);
}
function order(o) {
  var act = ACTION[o.action] || clean(o.action), end = o.action === 'won' || o.action === 'lost' || o.action === 'refund';
  return fold('f|' + [o.time, o.account, o.symbol, o.action, side(o)].join('|'), h('div', { 'class': 'row' },
    h('div', { 'class': 'a' }, h('span', { 'class': 't' }, act), title(o, 'clamp'), h('div', { 'class': 'meta' }, h('span', null, when(o.time)))),
    h('div', { 'class': 'b start' }, money(o.amount), num(o.pnl) != null && chg(o.pnl, '$'))),
    [pick(o), clean(o.why_he) && h('p', null, txt(clean(o.why_he))), original(o), facts([[end ? 'ערך לחוזה' : 'מחיר', N(chance(o.price))], ['כמות חוזים', count(o.qty)], ['עמלה', money(o.fee)], clean(o.venue) && ['אתר התחזיות', text(o.venue)]])]);
}
function freshness() {
  return L(function () {
    var t = asOf(S.d);
    if (over()) return h('p', { 'class': 'now' }, h('i'), 'השבוע הסתיים. תוצאה סופית');
    return h('p', { 'class': 'now' }, h('i'), t == null ? 'זמן עדכון לא ידוע' : dayKey(t) === dayKey(Date.now()) ? 'נכון ל־' + clock(t) : 'נכון ל־' + fmt(t, { day: 'numeric', month: 'numeric' }) + ' בשעה ' + clock(t));
  });
}
function warnings() {
  return L(function () {
    var d = S.d, out = [];
    if (S.problem) out.push(h('div', { 'class': 'note', role: 'status' }, h('strong', null, 'העדכון האחרון לא התקבל'), (S.problem === 'refused' ? 'הקובץ החדש לא עבר את בדיקת האבטחה ולא מוצג. ' : '') + 'מוצגים הנתונים מ־' + when(asOf(d)) + '. ננסה שוב בעוד דקה.'));
    if (stale(d)) out.push(h('div', { 'class': 'note', role: 'status' }, h('strong', null, 'הנתונים לא מעודכנים'), 'העדכון האחרון היה ' + ago(ageMin(d)) + '. כדאי לבדוק שהמחשב דולק ומחובר לאינטרנט.'));
    return out;
  });
}
function answered(n) { return n === 1 ? 'תחזית אחת קיבלה תשובה' : n + ' תחזיות קיבלו תשובה'; }
function range(lo, hi) { return num(lo) == null || num(hi) == null ? null : ['בין ', points(lo), ' ל־', points(hi)]; }
function verdict(n, lo, hi) {
  lo = num(lo); hi = num(hi);
  if (n < ENOUGH) return ['מוקדם מדי לדעת', (n === 1 ? 'רק תחזית אחת קיבלה תשובה' : 'רק ' + n + ' תחזיות קיבלו תשובה') + '. עם פחות מ־' + ENOUGH + ', התוצאה יכולה להיות מזל.'];
  if (lo == null || hi == null) return ['עוד לא ברור', 'אין טווח מחושב, ולכן אי אפשר לדעת אם זה יתרון או מזל.'];
  if (lo > 0) return ['עד עכשיו יש יתרון', 'גם הקצה הנמוך של הטווח מעל אפס.'];
  if (hi < 0) return ['עד עכשיו אין יתרון', 'צדקנו פחות ממה שצריך כדי להרוויח.'];
  return ['עוד לא ברור אם יש יתרון', 'הטווח כולל גם אפס.'];
}
function hits(o, full) {
  var n = num(o.decided), w = num(o.winPct), need = num(o.needPct), v, both = w != null && need != null;
  if (!n && !(n == null && both)) return h('p', { 'class': 'empty' }, 'עוד אין תחזיות שקיבלו תשובה, ולכן מוקדם מדי לדעת.');
  v = n == null ? ['עוד לא ברור', 'לא ידוע כמה תחזיות קיבלו תשובה.'] : verdict(n, o.edgeLo, o.edgeHi);
  function at(x) { return Math.max(0, Math.min(100, x)) + '%'; }
  return [both ? [h('dl', { 'class': 'pair' }, h('div', null, h('dt', null, 'צדקנו'), h('dd', null, rate(w))), h('div', null, h('dt', null, 'כמה צריך כדי להרוויח'), h('dd', { 'class': 'need' }, rate(need)))),
      h('div', { 'class': 'meter', 'aria-hidden': 'true' }, h('div', { 'class': 'track' }, h('i', { style: 'width:' + at(w) })), h('u', { style: 'inset-inline-start:' + at(need) }))]
    : h('p', { 'class': 'soft', style: 'margin:8px 0' }, 'אחוז ההצלחה יוצג כשיהיה ידוע גם כמה צריך כדי להרוויח.'),
    h('p', null, h('strong', { style: 'font-weight:600' }, v[0]), '. ', h('span', { 'class': 'soft' }, txt(v[1]))),
    full && [facts([['תחזיות שקיבלו תשובה', count(n)], both && ['היתרון, בנקודות אחוז', points(o.edgePct)], both && ['טווח סביר (95%)', range(o.edgeLo, o.edgeHi) || 'עוד לא חושב']]),
      h('p', { 'class': 'soft' }, 'אחוז הצלחה גבוה לא מספיק: ככל שהמחיר ששולם גבוה יותר, צריך לצדוק יותר פעמים כדי להרוויח.')]];
}
function setCode(text) { var m = /(?:^|#c=)([A-Za-z0-9-]{20,64}\.[A-Za-z0-9_-]{43})\s*$/.exec(String(text || '').trim()); if (!m) return false; if (m[1] !== keep('code')) forget(); keep('code', m[1]); return true; }
function forget() { ['code', 'last', 'seen', 'seenlive'].forEach(function (k) { keep(k, null); }); S.d = null; S.sig = ''; S.seen = {}; S.problem = ''; }
function connectForm() {
  var has = keep('code');
  function save(e) { e.preventDefault(); if (setCode(S.code)) { S.code = ''; S.codeMsg = 'הקוד נשמר. מחפשים נתונים.'; load(); } else S.codeMsg = 'הקוד לא שלם. צריך להדביק את כל הקוד או את כל הקישור.'; render(); }
  return h('form', { 'class': 'code', onsubmit: save }, h('label', { 'for': 'code' }, has ? 'להחליף קוד חיבור' : 'להדביק כאן את קוד החיבור או את הקישור'),
    h('div', null, h('input', { id: 'code', 'data-key': 'code', type: 'text', dir: 'ltr', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: S.code, oninput: function () { S.code = this.value; } }), h('button', { type: 'submit', 'data-key': 'save' }, 'לשמור')),
    h('p', { role: 'status', 'class': 'soft' }, S.codeMsg));
}
function installed() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
function installHelp() {
  if (DISK || installed()) return null; var ios = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  return [h('h2', null, 'להתקין בטלפון'), S.install ? h('button', { type: 'button', 'class': 'main', 'data-key': 'install', onclick: function () { var p = S.install; S.install = null; p.prompt(); render(); } }, 'להתקין את האפליקציה') : h('p', { 'class': 'soft' }, ios ? 'בספארי: לחיצה על שיתוף, ואז "הוספה למסך הבית". באפליקציה שהותקנה צריך להדביק את קוד החיבור פעם אחת.' : 'בתפריט של הדפדפן לבחור "התקנת האפליקציה" או "הוספה למסך הבית".')];
}
function connection() {
  if (DISK) return null; var c = keep('code');
  return [h('h2', null, 'חיבור'), h('p', { 'class': 'soft' }, c ? 'מחובר. הקוד שמור רק במכשיר הזה.' : 'לא מחובר.'), connectForm(),
    c && h('button', { type: 'button', 'class': 'btn', 'data-key': 'forget', onclick: function () { if (S.sure) { S.sure = false; forget(); S.codeMsg = 'הקוד נמחק מהמכשיר.'; failed('nochannel'); render(); } else { S.sure = true; this.textContent = 'למחוק? לחיצה נוספת תמחק'; } } }, 'מחיקת הקוד מהמכשיר')];
}
function goal(d) {
  var w = d.target && num(d.target.weekPct); if (!w) return null;
  var x = num(d.total.weekPct) || 0, k = Math.max(0, Math.min(1, x / w));
  return h('div', { 'class': 'goal' }, h('p', null, h('span', null, 'יעד לשבוע ', pct(w)), h('span', { 'class': 'soft' }, x >= w ? 'הושג' : x <= 0 ? 'עוד לא התקדם' : ['עברנו ', pct(k * 100, 0), ' מהדרך'])), h('div', { 'class': 'track', 'aria-hidden': 'true' }, h('i', { style: 'width:' + k * 100 + '%' })));
}
function fastBox(d) {
  var f = d.fast; if (!f || num(f.closed) == null) return null; var n = num(f.closed), last = objs(f.last);
  return [h('h2', { style: 'margin-top:34px' }, 'מסחר מהיר'), h('p', { 'class': 'soft' }, 'קונים ומוכרים תוך דקות על כיוון המחיר של מטבעות ב-15 הדקות הקרובות.'), clean(f.round_he) && h('p', { style: 'margin-top:8px' }, txt(clean(f.round_he))),
    n ? facts([['עסקאות שנסגרו', count(n)], ['הסתיימו ברווח', rate(num(f.gainedPct))], ['רווח ממוצע', money(num(f.avgWin))], ['הפסד ממוצע', money(num(f.avgLoss))], ['זמן החזקה ממוצע', clean(f.held_he)]]) : h('p', { 'class': 'soft' }, 'עוד לא נסגרה עסקה.'),
    last.length > 0 && h('ul', { 'class': 'rows' }, last.map(function (t) { return h('li', null, h('div', { 'class': 'prob' }, h('span', null, clean(t.name_he)), h('b', { 'class': num(t.pnl) < 0 ? 'down' : 'up' }, h('bdi', { dir: 'ltr' }, (num(t.pnl) < 0 ? '\u2212$' : '+$') + Math.abs(num(t.pnl)).toFixed(2)))), h('div', { 'class': 'soft' }, clean(t.what_he))); }))];
}
function home(d) {
  var pos = byValue(d.positions), max = num(d.maxPositions);
  return h('main', { 'class': 'home' }, h('h1', { 'class': 'sr', tabindex: '-1' }, 'בית'), h('div', { 'class': 'full' }, warnings(), d.total.halted === true && h('div', { 'class': 'note bad' }, h('strong', null, 'התיק נעצר'), h('p', null, 'הוא ירד מתחת לגבול שנקבע, ולכן לא ייפתחו תחזיות חדשות עד שתחליטו להמשיך.'), clean(d.total.why_he) && h('p', { 'class': 'soft', style: 'margin-top:6px' }, txt(clean(d.total.why_he))))),
    h('section', null, valueBlock(function () { return { equity: num(d.total.equity), dayPct: d.total.dayPct, weekPct: d.total.weekPct, curve: d.curve, start: d.start }; }, h('div', { 'class': 'label' }, h('span', { 'class': 'soft' }, 'שווי התיק'), freshness()), 210), goal(d),
      fastBox(d), h('h2', { style: 'margin-top:34px' }, 'אחוז הצלחה'), hits(d.stats), num(d.stats.decided) > 0 && h('a', { 'class': 'go', href: '#data/hits', 'data-key': 'hits' }, 'לכל הפרטים')),
    h('aside', null, h('h2', { 'class': 'prob' }, 'תחזיות פתוחות', h('span', { 'class': 'cap' }, max ? pos.length + ' מתוך ' + max : String(pos.length))), limited('pos', pos, 5, function (p) { return position(p); }, num(d.stats.openPositions) === 0 ? 'אין כרגע תחזיות פתוחות. כל הכסף במזומן.' : 'אין כרגע תחזיות פתוחות להצגה.', 'להציג את כל ' + pos.length + ' התחזיות')));
}
function manager(d) {
  var m = d.manager, lv = m && RISK[m.riskLevel], ex = m && num(m.exposurePct), acts = m ? objs(m.actions).sort(function (a, b) { return (ts(b.time) || 0) - (ts(a.time) || 0); }) : [];
  return h('section', { 'class': 'boss' }, h('h2', null, 'המנהל'), m ? [h('p', { 'class': 'say' }, txt(clean(m.status_he) || 'עוד לא נכתב סיכום.')),
    h('p', { 'class': 'meta', style: 'margin-top:6px' }, lv ? risk(m.riskLevel) : clean(m.riskLevel) && h('span', null, 'רמת סיכון: ', txt(clean(m.riskLevel))), ex != null && h('span', null, 'מושקע ', pct(ex, 0))),
    limited('acts', acts, 3, function (a) { return h('li', { 'class': 'item' }, h('p', { 'class': 't' }, txt(a.action_he)), h('p', { 'class': 'meta' }, h('span', null, when(a.time)), a.account && h('span', null, accName(a.account))), clean(a.why_he) && h('p', { 'class': 'soft', style: 'margin-top:4px' }, txt(clean(a.why_he)))); }, 'עוד לא היה צורך להתערב.')] : h('p', { 'class': 'empty' }, 'המנהל עוד לא דיווח. הסיכום יופיע אחרי הריצה הראשונה.'));
}
function named(x, l) { return clean(x.name_he) || clean(x.name) ? x : l.filter(function (t) { return t.symbol === x.symbol; })[0] || null; }
function reason(x, o) { var w = clean(x.why_he), n = o ? [clean(o.name_he), clean(o.name)] : []; n.forEach(function (q) { if (q && w.indexOf(q + ':') === 0) w = w.slice(q.length + 1).trim(); }); return w; }
function lessons(a, head) {
  var l = objs(a.lessons).sort(function (x, y) { return (ts(y.time) || 0) - (ts(x.time) || 0); });
  return [h('h2', null, head), limited('les-' + a.id, l, 3, function (x) { var o = named(x, a.closed || []), w = reason(x, o);
    return h('li', { 'class': 'item' }, o && title(o, 'clamp'), h('div', { 'class': 'meta', style: 'margin:3px 0 6px;justify-content:space-between' }, h('span', null, x.worked === true ? 'עבד' : x.worked === false ? 'לא עבד' : '', ' ', when(x.time)), chg(x.pnl, '$')), w && h('p', null, txt(w)), clean(x.next_he) && h('p', { 'class': 'soft', style: 'margin-top:4px' }, 'לפעם הבאה: ', txt(clean(x.next_he))));
  }, 'אחרי התחזית הראשונה שתיסגר יופיע כאן מה עבד ומה לא.')];
}
function lab(d, id) {
  var l = d.lab.filter(function (x) { return x.account === id; }); if (!l.length) return null;
  return [h('h2', null, 'גרסאות בניסוי'), h('p', { 'class': 'soft' }, 'רצות לצד הסוכן על סכום דמיוני נפרד. הן לא נספרות בשווי הכולל.'), limited('lab-' + id, l, 4, function (x) { var n = num(x.trades) || 0;
    return h('li', { 'class': 'item' }, h('div', { 'class': 'prob' }, h('span', { 'class': 't' }, clean(x.id)), chg(x.weekPct)), h('p', null, txt(x.why_he)), facts([num(x.versus) != null && ['לעומת הגרסה הנוכחית', chg(x.versus)], ['שווי', money(x.equity)], ['הירידה הגדולה ביותר', pct(num(x.maxFallPct) == null ? null : Math.abs(x.maxFallPct))], ['תחזיות שנסגרו', [N(String(n)), x.ready !== true && h('span', { 'class': 'soft' }, ', מעט מדי כדי להחליט')]], ['התחילה', when(x.since)]]));
  })];
}
function agents(d) {
  return h('main', null, h('h1', { tabindex: '-1', style: 'margin-bottom:14px' }, 'סוכנים'), warnings(), manager(d), h('h2', null, 'הצוות'), h('p', { 'class': 'soft' }, 'כל סוכן בודק דרך אחרת לחזות, ומציע תחזיות למנהל. האחוזים הם מתחילת השבוע.'), h('p', { 'class': 'est', style: 'margin-top:4px' }, TRACK),
    d.accounts.length ? h('ul', { 'class': 'rows' }, d.accounts.map(function (a) { var n = a.pos.length;
      return h('li', null, h('a', { 'class': 'row', href: '#agents/' + encodeURIComponent(a.id), 'data-key': 'a-' + a.id }, h('div', { 'class': 'a' }, h('div', { 'class': 't' }, clean(a.name_he) || a.id), h('div', { 'class': 'meta' }, risk(a.risk), n > 0 && h('span', null, n === 1 ? 'תחזית פתוחה אחת' : (n >= 25 ? 'לפחות ' : '') + n + ' פתוחות'), a.halted === true && h('span', { 'class': 'tag' }, 'נעצר'))), spark(a.curve, sign(a.weekPct)), h('div', { 'class': 'b', style: 'min-width:82px' }, chg(a.weekPct))));
    })) : h('p', { 'class': 'empty' }, 'עדיין אין נתונים על הסוכנים.'));
}
function verdictWord(p) { return p.passed === true ? 'עבר' : p.passed === false ? 'לא עבר' : NOTPAST; }
function pastFacts(p, period) {
  var w = num(p.winPct), need = num(p.needPct), r = range(p.edgeLo, p.edgeHi);
  return facts([period && clean(p.period) && ['תקופה', h('bdi', null, clean(p.period))], num(p.bets) != null && ['תחזיות שנבדקו', count(p.bets)], num(p.events) != null && ['אירועים שונים', count(p.events)], w != null && need != null && ['אחוז הצלחה', rate(w)], w != null && need != null && ['כמה צריך כדי להרוויח', rate(need)],
    num(p.edgePct) != null && ['היתרון, בנקודות אחוז', points(p.edgePct)], r && ['טווח סביר (95%)', r], num(p.roiPct) != null && ['רווח על כל דולר שהושקע', chg(p.roiPct)], num(p.maxFallPct) != null && ['הירידה הגדולה ביותר', pct(Math.abs(num(p.maxFallPct)))]]);
}
function pastTest(p) {
  return [h('h2', null, 'מבחן על תחזיות מהעבר'), p ? [h('p', { 'class': 't' }, verdictWord(p)), clean(p.note_he) && h('p', { 'class': 'lead' }, txt(clean(p.note_he))), pastFacts(p, true), num(p.bets) > 0 && h('p', { 'class': 'soft' }, 'תוצאות העבר לא מבטיחות את העתיד.')] : h('p', { 'class': 'empty' }, 'עוד אין תוצאות מבחן.')];
}
function agent(d, id) {
  var a = d.accounts.filter(function (x) { return x.id === id; })[0]; if (!a) return agents(d);
  var p = a.past, pf = num(a.profitFactor), closed = a.closed.slice().sort(function (x, y) { return (ts(y.closedAt) || 0) - (ts(x.closedAt) || 0); });
  return h('main', null, h('a', { 'class': 'back', href: '#agents', 'data-key': 'back' }, s('svg', { viewBox: '0 0 9 14', 'aria-hidden': 'true' }, s('path', { d: 'M1.5 1 7.5 7l-6 6' })), 'כל הסוכנים'), warnings(),
    h('h1', { tabindex: '-1' }, clean(a.name_he) || a.id), h('p', { 'class': 'meta', style: 'margin:4px 0 14px' }, risk(a.risk), h('span', { 'class': 'est' }, TRACK)),
    a.halted === true && h('div', { 'class': 'note bad' }, h('strong', null, 'הסוכן נעצר'), 'הוא הפסיד יותר מהגבול שנקבע לו, ולכן לא יפתח תחזיות חדשות.'),
    p && p.passed === false && h('div', { 'class': 'note' }, h('strong', null, 'לא עבר את מבחן העבר'), 'על תחזיות מהעבר הדרך הזאת לא הוכיחה את עצמה. הסוכן נשאר בניסוי כדי לראות מה קורה בזמן אמת.'),
    p && p.passed === null && h('div', { 'class': 'note' }, h('strong', null, NOTPAST), 'הסוכן נבדק רק בזמן אמת, ולכן צריך זמן עד שיהיה אפשר להסיק ממנו.'),
    valueBlock(function () { return { equity: a.equity || 0, dayPct: a.dayPct, weekPct: a.weekPct, curve: a.curve, start: d.startEach }; }, h('div', { 'class': 'label' }, h('span', { 'class': 'soft' }, 'שווי החשבון'), freshness()), 150),
    h('h2', null, 'מה הסוכן עושה'), clean(a.does_he) && h('p', null, txt(clean(a.does_he))), !clean(a.does_he) && !clean(a.why_he) && h('p', { 'class': 'empty' }, 'עוד לא נכתב תיאור.'), clean(a.why_he) && h('p', { 'class': 'lead' }, txt(clean(a.why_he))),
    h('h2', null, 'אחוז הצלחה'), hits(a, true),
    h('h2', null, 'תחזיות פתוחות'), limited('pos-' + id, byValue(a.pos), 5, function (x) { return position(x, true); }, 'אין לסוכן כרגע תחזיות פתוחות.', 'להציג את כולן'),
    h('h2', null, 'תחזיות שנסגרו'), limited('tr-' + id, closed, 5, trade, 'עוד לא נסגרו תחזיות.'),
    facts([pf != null && ['רווח על כל דולר הפסד', money(pf)], num(a.maxFallPct) != null && ['הירידה הגדולה ביותר', pct(Math.abs(num(a.maxFallPct)))], num(a.cash) != null && ['מזומן פנוי', money(a.cash)]]),
    lessons(a, 'מה למדנו'), lab(d, id), pastTest(p));
}
var DIR = { up: ['עלייה', 1], down: ['ירידה', -1], flat: ['יציב', 0] };
function dirTag(x) { var d = DIR[x]; return d && h('span', { 'class': 'chg flat', dir: 'rtl' }, shard(d[1]), d[0]); }
function link(u) { try { u = new URL(String(u)); if (u.protocol === 'https:' || u.protocol === 'http:') return u.href; } catch (e) {} return null; }
function source(url, name) { var u = link(url), host = u && new URL(u).hostname.replace(/^www\./, ''), label = clean(name) && !link(name) ? clean(name) : host; if (!label) return null; return u ? h('a', { 'class': 'src', href: u, target: '_blank', rel: 'noopener noreferrer' }, 'מקור:\u00a0', h('bdi', null, label)) : h('p', { 'class': 'meta' }, 'מקור: ', h('bdi', null, label)); }
function leader(l) {
  return h('li', { 'class': 'pos' }, title(l), pick(l, 'הבחירה:'), bar(l, l.price), mini([['ההערכה שלנו', N(chance(l.ourProb))], ['המחיר בשוק', N(chance(l.price))], ['יתרון משוער, בנקודות', points(l.edgePct)], ['התשובה צפויה', due(l.closesAt)]]),
    h('p', { 'class': 'meta', style: 'margin-top:8px' }, clean(l.category_he) && h('span', null, clean(l.category_he)), clean(l.venue) && h('span', null, text(l.venue))));
}
function method(m, i) {
  return fold('m|' + (m.id == null ? i : m.id), h('div', { 'class': 'row' }, h('div', { 'class': 'a' }, h('div', { 'class': 't' }, txt(clean(m.name_he) || clean(m.id) || 'שיטה בלי שם')), h('div', { 'class': 'meta' }, m.passed === true ? 'עברה' : m.passed === false ? 'לא עברה' : NOTPAST)), num(m.roiPct) != null && h('div', { 'class': 'b' }, chg(m.roiPct))),
    [clean(m.does_he) && h('p', null, txt(clean(m.does_he))), clean(m.note_he) && h('p', { 'class': 'soft' }, txt(clean(m.note_he))), pastFacts(m, true)]);
}
function review(d, x) {
  var a = ts(d.weekStart), z = ts(d.weekEnd), out = [h('h2', null, 'סקירה')], mood = clean(x.mood_he) || (DIR[x.mood] || [''])[0];
  out.push(mood && h('p', { 'class': 'prob' }, h('span', { 'class': 't' }, txt(mood)), dirTag(x.mood)), clean(x.summary_he) && h('p', { style: 'margin-top:8px' }, txt(x.summary_he)), ts(x.made) && h('p', { 'class': 'meta', style: 'margin-top:8px' }, 'הסקירה נכתבה ' + when(x.made)));
  if (objs(x.sectors).length) out.push(h('h2', null, 'מה קורה בתחומים'), h('ul', { 'class': 'rows' }, objs(x.sectors).map(function (q) { return h('li', { 'class': 'item' }, h('div', { 'class': 'prob' }, h('span', { 'class': 't' }, txt(q.name_he)), dirTag(q.direction)), h('p', { 'class': 'soft' }, txt(q.why_he))); })));
  if (objs(x.forecast).length) out.push(h('h2', null, 'הערכה קדימה'), h('p', { 'class': 'soft' }, 'סיכוי משוער, לא הבטחה.'), h('ul', { 'class': 'rows' }, objs(x.forecast).map(function (q) { var p = unit(q.probability);
    return h('li', { 'class': 'item' }, h('div', { 'class': 'prob' }, h('span', { 'class': 't' }, txt(q.horizon_he)), p != null && h('span', { style: 'flex:none' }, h('span', { 'class': 'soft' }, 'סיכוי '), N(chance(p)))), dirTag(q.direction), p != null && h('div', { 'class': 'track', 'aria-hidden': 'true' }, h('i', { style: 'width:' + p * 100 + '%' })), h('p', { 'class': 'soft', style: 'margin-top:8px' }, txt(q.why_he))); })));
  var ev = objs(x.events).filter(function (e) { var t = ts(e.date); return t != null && (a == null || t >= a - 864e5) && (z == null || t <= z + 864e5); }).sort(function (p, q) { return ts(p.date) - ts(q.date); });
  if (ev.length) out.push(h('h2', null, 'השבוע ביומן'), limited('ev', ev, 6, function (e) { var imp = { high: 'השפעה גדולה', medium: 'השפעה בינונית', low: 'השפעה קטנה' }[e.impact], t = ts(e.date), past = dayKey(t, 'UTC') !== dayKey(Date.now()) && t < Date.now();
    return h('li', { 'class': 'item' }, h('div', { 'class': 't' }, txt(e.title_he)), h('div', { 'class': 'meta' }, h('span', null, fmt(t, { weekday: 'long', day: 'numeric', month: 'numeric' }, 'UTC') + (clean(e.timeIsrael) ? ' ' + clean(e.timeIsrael) : '')), imp && h('span', { 'class': e.impact === 'high' ? 'tag' : null }, imp), past && h('span', null, 'כבר היה')), clean(e.expect_he) && h('p', { 'class': 'soft', style: 'margin-top:4px' }, txt(clean(e.expect_he))), source(e.source, e.source)); }));
  if (objs(x.news).length) out.push(h('h2', null, 'חדשות'), limited('news', objs(x.news), 6, function (q) { return h('li', { 'class': 'item' }, title({ name_he: q.title_he, name: q.title }), clean(q.impact_he) && h('p', { 'class': 'soft', style: 'margin-top:4px' }, txt(clean(q.impact_he))), source(q.url, q.source)); }));
  return out;
}
function marketView(d) {
  var m = d.methods, sm = d.sample, cats = d.byCategory.slice().sort(function (a, b) { return (num(b.open) || 0) + (num(b.decided) || 0) - (num(a.open) || 0) - (num(a.decided) || 0); });
  function tally(v) { return m.filter(function (x) { return v == null ? x.passed !== true && x.passed !== false : x.passed === v; }).length; }
  var from = sm && date(sm.from), to = sm && date(sm.to), un = tally(null);
  return h('main', null, h('h1', { tabindex: '-1', style: 'margin-bottom:14px' }, 'שוק'), warnings(), h('div', { 'class': 'label' }, h('h2', { style: 'margin:0' }, 'ההזדמנויות החזקות'), freshness()),
    d.leaders.length > 0 && h('p', { 'class': 'soft', style: 'margin-top:6px' }, 'תחזיות שעברו את כל הבדיקות. גם הן יכולות להפסיד.'),
    limited('lead', d.leaders, 5, leader, Array.isArray(d.checked) ? 'כרגע אין תחזית שעוברת את כל הבדיקות, ולכן לא קונים. בעדכון הבא נבדוק שוב.' : 'עוד אין נתונים על הזדמנויות.'),
    d.insight && review(d, d.insight),
    h('h2', null, 'תוצאות לפי תחום'), limited('cat', cats, 8, function (c) { var o = num(c.open) || 0, n = num(c.decided) || 0, w = num(c.winPct), need = num(c.needPct);
      return h('li', { 'class': 'row' }, h('div', { 'class': 'a' }, h('div', { 'class': 't' }, clean(c.category_he) || 'אחר'), h('div', { 'class': 'meta' }, h('span', null, o === 1 ? 'אחת פתוחה' : o + ' פתוחות'), h('span', null, n === 0 ? 'עוד אין תשובות' : n === 1 ? 'אחת קיבלה תשובה' : n + ' קיבלו תשובה'), n > 0 && w != null && need != null && h('span', null, 'הצלחה ', rate(w), ', צריך ', rate(need)))), h('div', { 'class': 'b' }, chg(c.pnl, '$'))); }, 'עוד אין תוצאות.'),
    h('h2', null, 'שיטות שנבדקו'), m.length ? h('p', { 'class': 'soft' }, 'כל השיטות שניסינו על תחזיות מהעבר, גם אלה שנכשלו. האחוז הוא הרווח או ההפסד על כל דולר שהושקע.') : null,
    m.length > 0 && h('p', { 'class': 'meta', style: 'margin-top:6px' }, h('span', null, 'עברו: ', count(tally(true))), h('span', null, 'לא עברו: ', count(tally(false))), un > 0 && h('span', null, 'לא נבדקו על העבר: ', count(un))),
    limited('meth', m, 12, method, 'עוד לא נבדקו שיטות על תחזיות מהעבר.'),
    sm && [h('h2', null, 'על מה בדקנו'), facts([num(sm.markets) != null && ['תחזיות', count(sm.markets)], num(sm.events) != null && ['אירועים שונים', count(sm.events)], from && ['מתאריך', N(from)], to && ['עד תאריך', N(to)]]), clean(sm.note_he) && h('p', { 'class': 'soft' }, txt(clean(sm.note_he)))]);
}
function best(x) { x = x && typeof x === 'object' ? one(x) || {} : x; return x && typeof x === 'object' ? chg(x.pnl, '$') : chg(x, '$'); }
function dataView(d) {
  var st = d.stats, has = num(st.equity) != null, k = num(st.closedTrades) || 0, none = 'עוד אין', errs = arr(d.health.errors), bad = errs.length > 0 || d.health.ok === false;
  function usd(x) { return chg(x, '$'); }
  function average(x, g) { x = num(x); return !k || !x ? none : usd(g * Math.abs(x)); }
  var feedH = h('h2', { tabindex: '-1' }, 'קניות, מכירות ותשובות');
  return h('main', null, h('h1', { tabindex: '-1' }, 'נתונים'), h('div', { 'class': 'label', style: 'margin:2px 0 8px;align-items:center' }, freshness(), h('button', { type: 'button', 'class': 'btn', 'data-key': 'jump', onclick: function () { feedH.scrollIntoView(); feedH.focus({ preventScroll: true }); } }, 'לקניות ומכירות')), warnings(),
    has ? [
      facts([['כסף התחלתי (דמיוני)', money(st.deposited)], ['רווח והפסד שנסגרו', usd(st.realized)], ['רווח והפסד פתוחים', usd(st.unrealized)], ['שווי עכשיו', money(st.equity), 'sum'], ['שינוי מההתחלה', chg(st.pnl, '$', st.pnlPct), 'sum']], 'lined'),
      h('p', { 'class': 'meta' }, h('span', null, 'עמלות ', money(st.fees)), h('span', null, 'כבר כלול בחישוב'))] : h('p', { 'class': 'empty' }, 'הסיכום יופיע אחרי הריצה הראשונה של המנוע.'),
    h('h2', { id: 'hits', tabindex: '-1' }, 'אחוז הצלחה'), hits(st, true),
    has && [h('h2', null, 'איפה הכסף'), h('div', { 'class': 'track', style: 'margin:10px 0 6px;height:8px', 'aria-hidden': 'true' }, h('i', { style: 'width:' + Math.max(0, Math.min(100, num(st.investedPct) || 0)) + '%' })),
      facts([['מושקע', [money(st.invested), ' ', h('span', { 'class': 'soft' }, '(', pct(st.investedPct, 0), ')')]], ['מזומן', money(st.cash)], ['תחזיות פתוחות', count(num(st.openPositions) || 0)], num(st.openEvents) != null && ['אירועים שונים', count(st.openEvents)]]),
      h('h2', null, 'תחזיות שנסגרו'),
      facts([['כמה נסגרו', count(k)], num(st.decided) != null && ['מתוכן קיבלו תשובה', count(st.decided)], ['רווח ממוצע', average(st.avgWin, 1)], ['הפסד ממוצע', average(st.avgLoss, -1)], ['הטובה ביותר', k ? best(st.bestTrade) : none], ['הגרועה ביותר', k ? best(st.worstTrade) : none], num(st.profitFactor) != null && ['רווח על כל דולר הפסד', money(st.profitFactor)], ['הירידה הגדולה ביותר', pct(num(st.maxFallPct) == null ? null : Math.abs(num(st.maxFallPct)))]])],
    d.trades.length > 0 && limited('closed', d.trades, 5, trade),
    d.lessons.length > 0 && lessons({ id: 'portfolio', lessons: d.lessons, closed: d.trades }, 'מה התיק לימד אותנו'), d.past && pastTest(d.past),
    h('h2', null, 'הסוכנים'), h('p', { 'class': 'est' }, TRACK), d.accounts.length ? h('ul', { 'class': 'rows' }, d.accounts.map(function (a) { var n = num(a.decided) || 0; return h('li', null, h('a', { 'class': 'row', href: '#agents/' + encodeURIComponent(a.id), 'data-key': 'd-' + a.id }, h('div', { 'class': 'a' }, h('div', { 'class': 't' }, clean(a.name_he) || a.id), h('div', { 'class': 'meta' }, n === 0 ? 'עוד אין תחזיות שקיבלו תשובה' : answered(n), n > 0 && num(a.winPct) != null && num(a.needPct) != null && h('span', null, 'הצלחה ', rate(a.winPct), ', צריך ', rate(a.needPct)), a.halted === true && h('span', { 'class': 'tag' }, 'נעצר'))), h('div', { 'class': 'b' }, money(a.equity), a.equity != null && chg(a.equity - d.startEach, '$', a.weekPct)))); })) : h('p', { 'class': 'empty' }, 'עדיין אין נתונים על הסוכנים.'),
    d.accounts.length > 0 && [h('h2', null, 'הסוכנים לפי רמת סיכון'), h('p', { 'class': 'soft' }, 'השינוי הממוצע השבוע בכל רמה.'), h('ul', { 'class': 'rows' }, Object.keys(RISK).filter(function (r) { return d.accounts.some(function (a) { return a.risk === r; }); }).map(function (r) { var q = d.accounts.filter(function (a) { return a.risk === r && num(a.weekPct) != null; }); return h('li', { 'class': 'row', style: 'min-height:52px' }, h('div', { 'class': 'a' }, risk(r)), chg(q.length ? q.reduce(function (t, a) { return t + num(a.weekPct); }, 0) / q.length : null)); }))],
    feedH, limited('feed', d.feed, 10, order, 'עוד לא בוצעו קניות או מכירות.'),
    h('h2', null, 'תקינות'), h('p', { 'class': bad ? 'tag' : null }, bad ? 'הייתה תקלה בריצה האחרונה.' : ts(d.health.lastRun) == null ? 'עוד אין דיווח על ריצה.' : 'הריצה האחרונה עברה בלי תקלות.'),
    facts([['ריצה אחרונה', when(d.health.lastRun)], ['גיל הנתונים', L(function () { return ago(ageMin(S.d)); })], ['תקלות', N(String(errs.length))], num(d.health.scanned) != null && ['תחזיות שנבדקו בסריקה', count(d.health.scanned)], ts(d.health.lastScan) != null && ['סריקה מלאה אחרונה', when(d.health.lastScan)], document.documentElement.dataset.v && ['גרסת האפליקציה', N(document.documentElement.dataset.v)]]),
    h('p', { 'class': 'soft' }, 'המחירים נקראים מהמחשב בערך כל 10 דקות, ולא ברציפות.'),
    errs.length > 0 && h('ul', { 'class': 'rows' }, errs.map(function (e) { return h('li', { 'class': 'item soft', dir: 'auto' }, clean(typeof e === 'object' ? JSON.stringify(e) : e)); })), connection(), installHelp());
}
var TABS = [['home', 'בית', 'M4 11 12 4l8 7M6 10v10h12V10'], ['agents', 'סוכנים', 'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM5 20c.6-4 3.3-6 7-6s6.4 2 7 6'], ['market', 'שוק', 'M4 20V4M4 20h16M8 15l4-4 3 2 5-6'], ['data', 'נתונים', 'M5 6h14M5 12h14M5 18h9']];
function logo() { var e = h('span', { 'class': 'logo', 'aria-hidden': 'true' }); e.innerHTML = markP(); return e; }
function route() { var r = location.hash.slice(1).split('/'), t = r[0] === 'check' ? 'data' : r[0], id = ''; try { id = decodeURIComponent(r[1] || ''); } catch (e) {} return { tab: TABS.some(function (x) { return x[0] === t; }) ? t : 'home', id: id }; }
function render(nav) {
  var root = document.getElementById('app'), r = route(), d = S.d, y = scrollY, f = document.activeElement && document.activeElement.getAttribute('data-key'), view;
  S.live = []; S.reading = false;
  if (!d && !DISK && S.loaded) view = h('main', { 'class': 'wait' }, logo(), S.problem === 'nochannel' ? [h('h1', { tabindex: '-1' }, 'חיבור לנתונים'), h('p', null, 'צריך להדביק את הקוד פעם אחת. אחר כך האפליקציה מתעדכנת לבד.')] : S.problem === 'refused' ? [h('h1', { tabindex: '-1' }, 'הנתונים לא נפתחו'), h('p', null, 'הקובץ שהתקבל לא מתאים לקוד הזה, ולכן הוא לא מוצג. כדאי להדביק שוב את הקישור.')] : S.problem ? [h('h1', { tabindex: '-1' }, 'לא התקבלו נתונים'), h('p', null, 'ננסה שוב בעוד דקה. כדאי לבדוק את החיבור לאינטרנט.')] : [h('h1', { tabindex: '-1' }, 'עדיין אין נתונים'), h('p', null, 'הנתונים יופיעו כאן אחרי העדכון הבא. האפליקציה בודקת לבד כל דקה.')], connectForm(), installHelp());
  else if (!d) view = h('main', { 'class': 'wait' }, logo(), h('h1', { tabindex: '-1' }, !S.loaded ? 'טוען נתונים' : S.problem === 'bad' ? 'קובץ הנתונים לא תקין' : 'עדיין אין נתונים'), S.loaded && h('p', null, S.problem === 'bad' ? 'ננסה לקרוא אותו שוב בעוד דקה.' : 'הנתונים יופיעו כאן אחרי הריצה הראשונה. הדף בודק לבד כל דקה.'));
  else view = r.tab === 'agents' ? (r.id ? agent(d, r.id) : agents(d)) : r.tab === 'market' ? marketView(d) : r.tab === 'data' ? dataView(d) : home(d);
  root.replaceChildren(); add(root, [S.update && h('button', { type: 'button', 'class': 'update', 'data-key': 'update', onclick: function () { S.go = true; S.update.postMessage('go'); } }, 'עדכון מוכן. לחיצה תפעיל אותו'), SAMPLE && h('div', { 'class': 'sample' }, 'נתוני דוגמה'),
    h('header', { 'class': 'top' }, h('div', { 'class': 'brand', dir: 'ltr' }, logo(), h('span', null, 'Coffer ', h('span', null, 'Predict'))), h('span', { 'class': 'pretend' }, 'כסף דמיוני')),
    h('nav', { 'class': 'tabs', 'aria-label': 'ראשי' }, !DISK && h('a', { href: './', 'data-key': 'tab-live' }, s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: 'M3 13h4l3-8 4 14 3-6h4' })), 'חי'), TABS.map(function (t) { return h('a', { href: '#' + t[0], 'data-key': 'tab-' + t[0], 'aria-current': r.tab === t[0] ? 'page' : null }, s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: t[2] })), t[1]); })), view]);
  tick();
  if (nav) { scrollTo(0, 0); var t = r.tab === 'data' && r.id === 'hits' && document.getElementById('hits'); if (t) t.scrollIntoView(); else t = root.querySelector('h1'); if (t) t.focus({ preventScroll: true }); }
  else { scrollTo(0, y); if (f) { var e = Array.prototype.find.call(root.querySelectorAll('[data-key]'), function (q) { return q.getAttribute('data-key') === f; }); if (e) e.focus({ preventScroll: true }); } }
}
function tick() { if (S.d) S.live.forEach(function (f) { f(); }); }
function take(raw) {
  var sig, d, was = S.problem;
  if (S.reading) return;                       
  S.loaded = true;
  if (!raw || typeof raw !== 'object') return failed('bad');
  try { sig = JSON.stringify(raw); if (sig !== S.sig) d = read(raw); } catch (e) { console.error(e); failed('bad'); return false; }
  S.problem = ''; S.codeMsg = '';
  if (!d) return was ? render() : tick();
  S.d = d; S.sig = sig; render(); return true;
}
function failed(kind) { if (S.reading) return; var ch = S.problem !== kind || !S.loaded; S.loaded = true; S.problem = kind; if (ch) render(); else tick(); }
function missing() { failed('missing'); }
function load() { if (!DISK) return channel(); if (SAMPLE && S.d) return S.reading || tick(); DISK.load(APP, take, missing); }
function get(url) { var ab = new AbortController(), to = setTimeout(function () { ab.abort(); }, 20000); return fetch(url, { signal: ab.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) {
  if (!r.ok || !r.body) throw new Error('http ' + r.status); var rd = r.body.getReader(), dec = new TextDecoder(), out = '', n = 0;
  return rd.read().then(function step(x) { if (x.done) return out + dec.decode(); n += x.value.length; if (n > MAX) { ab.abort(); throw new Error('too big'); } out += dec.decode(x.value, { stream: true }); return rd.read().then(step); });
}).finally(function () { clearTimeout(to); }); }
function bytes(b) { b = atob(b.replace(/-/g, '+').replace(/_/g, '/')); var u = new Uint8Array(b.length), i; for (i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function no(why) { var e = new Error(why); e.refused = true; return e; }
function unseal(text, code) {
  var x = null, C = crypto.subtle, H = { name: 'HMAC', hash: 'SHA-256' }, enc = new TextEncoder(), iv, ct, mac, all;
  return Promise.resolve().then(function () {
    try { x = JSON.parse(text); if (x.v !== 1) throw 0; iv = bytes(x.iv); ct = bytes(x.ct); mac = bytes(x.mac); if (iv.length !== 16 || mac.length !== 32 || !ct.length || ct.length % 16) throw 0; } catch (e) { throw no('not an encrypted file'); }
    all = new Uint8Array(16 + ct.length); all.set(iv); all.set(ct, 16);
    return C.importKey('raw', bytes(CODE.exec(code)[2]), H, false, ['sign']);
  }).then(function (k) { return Promise.all([C.sign('HMAC', k, enc.encode('enc')), C.sign('HMAC', k, enc.encode('mac'))]); })
    .then(function (k) { return C.importKey('raw', k[1], H, false, ['verify']).then(function (m) { return C.verify('HMAC', m, mac, all); }).then(function (ok) { if (!ok) throw no('signature'); return C.importKey('raw', k[0], 'AES-CBC', false, ['decrypt']); }); })
    .then(function (k) { return C.decrypt({ name: 'AES-CBC', iv: iv }, k, ct); })
    .then(unzip).then(function (p) { var raw; try { raw = JSON.parse(new TextDecoder().decode(p)); if (raw && raw.data) raw = raw.data; } catch (e) { throw no('content'); } if (!raw || raw.app !== APP || ts(raw.updated) == null) throw no('content'); return raw; });
}
function unzip(p) { var u = new Uint8Array(p); return u[0] === 31 && u[1] === 139 ? new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : p; }
var polling = false;
function channel() {
  var c = keep('code'); if (!c || !CODE.test(c)) return S.d || failed('nochannel'); if (polling || S.reading) return; polling = true;
  function same() { return keep('code') === c; }
  get('https://ntfy.sh/' + CODE.exec(c)[1] + '/json?poll=1&since=3h').then(function (t) {
    var list = [], refused = false; t.split('\n').forEach(function (l) { var m; try { m = JSON.parse(l); } catch (e) { return; } var u = m && m.attachment && m.attachment.url; if (typeof u === 'string' && u.indexOf('https://ntfy.sh/file/') === 0) list.push({ time: num(m.time) || 0, id: String(m.id), url: u, n: list.length }); });
    list.sort(function (a, b) { return b.time - a.time || b.n - a.n; }); list = list.slice(0, 3);
    return (function next(i) {
      var m = list[i]; if (!m) return refused ? failed('refused') : quiet();
      if (S.seen[m.id] === 'ok') return refused ? failed('refused') : quiet(); if (S.seen[m.id] === 'bad') { refused = true; return next(i + 1); }
      return get(m.url).then(function (j) { return unseal(j, c).then(function (raw) {
        if (!same()) return; var at = ts(raw.updated), last = num(keep('seen')) || 0;
        if (at < last || (S.d && at === last)) { S.seen[m.id] = 'ok'; return refused ? failed('refused') : quiet(); }
        if (take(raw)) { S.seen[m.id] = 'ok'; keep('seen', String(at)); keep('last', j); if (refused) failed('refused'); }
      }, function (e) { if (!e.refused && e.name !== 'OperationError') throw e; S.seen[m.id] = 'bad'; refused = true; return next(i + 1); }); });
    })(0);
  }).catch(function (e) { if (same()) failed(e && e.refused ? 'refused' : 'net'); }).then(function () { polling = false; if (!same()) channel(); });
}
function quiet() { if (S.reading) return; var ch = S.problem || !S.loaded; S.loaded = true; S.problem = ''; if (ch) render(); else tick(); }
var ic = document.createElement('link'); ic.rel = 'icon'; ic.href = 'data:image/svg+xml,' + encodeURIComponent(markP()); document.head.appendChild(ic);
function fromLink() { if (location.hash.slice(0, 3) !== '#c=') return false; var ok = !DISK && setCode(location.hash); history.replaceState(null, '', location.pathname + location.search + '#home'); return ok; }
fromLink();
addEventListener('hashchange', function () { if (fromLink()) load(); render(true); });
if (!DISK) {
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.install = e; if (S.loaded && !S.reading) render(); });
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      function ready() { if (reg.waiting && navigator.serviceWorker.controller) { S.update = reg.waiting; if (!S.reading) render(); } }
      ready(); reg.addEventListener('updatefound', function () { var w = reg.installing; if (w) w.addEventListener('statechange', function () { if (w.state === 'installed') ready(); }); });
      document.addEventListener('visibilitychange', function () { if (!document.hidden) reg.update().catch(function () {}); });
    }).catch(function (e) { console.warn('sw', e); });
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (S.go) location.reload(); });
  }
}
document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
setInterval(function () { if (!document.hidden) load(); }, 60000);
render();
(function () { var c = !DISK && keep('code'), old = c && keep('last'); if (!old || !CODE.test(c)) return load(); unseal(old, c).then(function (raw) { if (!S.d) take(raw); }, function () { keep('last', null); }).then(load); })();
})();
