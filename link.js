'use strict';
(() => {
const KEY = 'coffer.predict.', CODE = /^([A-Za-z0-9-]{20,64})\.([A-Za-z0-9_-]{43})$/, MAX = 2e6, $ = i => document.getElementById(i);
const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(KEY + k); if (v === null) localStorage.removeItem(KEY + k); else localStorage.setItem(KEY + k, v); return true; } catch (e) { return null; } };
const setCode = text => { const m = /(?:^|#c=)([A-Za-z0-9-]{20,64}\.[A-Za-z0-9_-]{43})\s*$/.exec(String(text || '').trim()); if (!m) return false; if (m[1] !== keep('code')) ['last', 'seen', 'seenlive'].forEach(k => keep(k, null)); keep('code', m[1]); return true; };
const code = () => { const c = keep('code'); return c && CODE.test(c) ? c : null; };
if (location.hash.slice(0, 3) === '#c=') { setCode(location.hash); history.replaceState(null, '', location.pathname); }
const mk = (tag, a, ...kids) => { const e = document.createElement(tag); for (const k in a) k.slice(0, 2) === 'on' ? e.addEventListener(k.slice(2), a[k]) : e.setAttribute(k, a[k]); e.append(...kids); return e; };
const bytes = b => Uint8Array.from(atob(b), x => x.charCodeAt(0));
async function get(url) {
  const ab = new AbortController(), to = setTimeout(() => ab.abort(), 25000);
  try { const r = await fetch(url, { signal: ab.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok || +r.headers.get('content-length') > MAX) throw new Error('http ' + r.status); const t = await r.text(); if (t.length > MAX) throw new Error('too big'); return t; } finally { clearTimeout(to); }
}
async function unseal(text, c) {
  const C = crypto.subtle, H = { name: 'HMAC', hash: 'SHA-256' }, enc = new TextEncoder(), bad = () => { const e = new Error('refused'); e.refused = true; return e; };
  let x, iv, ct, mac; try { x = JSON.parse(text); iv = bytes(x.iv); ct = bytes(x.ct); mac = bytes(x.mac); if (x.v !== 1 || iv.length !== 16 || mac.length !== 32 || !ct.length || ct.length % 16) throw 0; } catch (e) { throw bad(); }
  const all = new Uint8Array(16 + ct.length); all.set(iv); all.set(ct, 16);
  const k = await C.importKey('raw', bytes(CODE.exec(c)[2].replace(/-/g, '+').replace(/_/g, '/')), H, false, ['sign']), kE = await C.sign('HMAC', k, enc.encode('enc')), kM = await C.sign('HMAC', k, enc.encode('mac'));
  if (!await C.verify('HMAC', await C.importKey('raw', kM, H, false, ['verify']), mac, all)) throw bad();
  let u = new Uint8Array(await C.decrypt({ name: 'AES-CBC', iv }, await C.importKey('raw', kE, 'AES-CBC', false, ['decrypt']), ct));
  if (u[0] === 31 && u[1] === 139) u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const raw = JSON.parse(new TextDecoder().decode(u)); if (!raw || raw.app !== 'predict' || !Date.parse(raw.updated)) throw bad(); return raw;
}
let show = null, es = null, busy = false, again = false, done = {}, have = 0;
function say(kind) { const w = { code: ['חיבור לנתונים', 'צריך להדביק את הקוד פעם אחת. אחר כך האפליקציה מתעדכנת לבד.'], refused: ['הנתונים לא נפתחו', 'הקובץ לא מתאים לקוד השמור. כדאי להדביק שוב את הקוד או את הקישור.'], empty: ['מחכים לעדכון הראשון', 'המחשב בבית שולח את הקניות של הבוט. אם הוא כבוי, לא יגיע עדכון.'], net: ['אין חיבור', 'ננסה שוב לבד. כדאי לבדוק את האינטרנט.'] }[kind], b = $('gate');
  document.body.classList.toggle('closed', !!w && !have); if (!w || have) { b.hidden = true; return; } b.hidden = false; if (b.dataset.k === kind) return; b.dataset.k = kind;
  const msg = mk('p', { role: 'status', class: 'soft' }), inp = mk('input', { id: 'code', type: 'text', dir: 'ltr', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  b.replaceChildren(mk('h1', {}, w[0]), mk('p', { class: 'soft' }, w[1]), ...(kind === 'code' || kind === 'refused' ? [mk('form', { onsubmit: e => { e.preventDefault(); if (setCode(inp.value)) { inp.value = ''; done = {}; say(''); start(); } else msg.textContent = 'הקוד לא שלם. צריך להדביק את כל הקוד או את כל הקישור.'; } }, mk('label', { for: 'code' }, 'להדביק כאן את הקוד או את הקישור'), inp, mk('button', { type: 'submit' }, 'לשמור')), msg] : [])); }
function take(raw) { const at = Date.parse(raw.updated); if (!raw.now || !raw.books || at < (+keep('seenlive') || 0) || at <= have) return; have = at; keep('seenlive', String(at)); window.NOW = raw.now; window.BOOKS = raw.books; say(''); show(); }
async function read(news) {
  const c = code(); if (!c) return say('code'); if (busy) { again = news || true; return; } busy = true;
  try { const t = typeof news === 'string' ? news : await get('https://ntfy.sh/' + CODE.exec(c)[1] + '/json?poll=1&since=3h'), l = []; let refused = false;
    t.split('\n').forEach(x => { let m; try { m = JSON.parse(x); } catch (e) { return; } const u = m && m.attachment && m.attachment.url; if (typeof u === 'string' && u.indexOf('https://ntfy.sh/file/') === 0) l.push({ id: String(m.id), time: +m.time || 0, u, n: l.length }); });
    l.sort((a, b) => b.time - a.time || b.n - a.n);
    for (const m of l.slice(0, 3)) { if (done[m.id] === 'ok') break; if (done[m.id]) continue; try { const j = await get(m.u), raw = await unseal(j, c); if (code() !== c) return; done[m.id] = 'ok'; take(raw); keep('last', j); break; } catch (e) { if (!e.refused && e.name !== 'OperationError') throw e; done[m.id] = 'bad'; refused = true; } }
    if (!have) say(refused ? 'refused' : 'empty');
  } catch (e) { if (!have) say('net'); }
  finally { busy = false; if (again) { const x = again; again = false; read(x); } }
}
function listen() { if (es) es.close(); es = null; const c = code(); if (!c || document.hidden) return; es = new EventSource('https://ntfy.sh/' + CODE.exec(c)[1] + '/sse'); es.onmessage = e => { read(e.data); setTimeout(read, 9000); }; }
function start() { read(); listen(); }
window.LINK = async f => { show = f; const c = code(), old = c && keep('last'); if (old) try { const raw = await unseal(old, c); if (Date.parse(raw.updated) > Date.now() - 6 * 3600000) take(raw); } catch (e) {} start(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (es) es.close(); es = null; } else if (show) start(); });
setInterval(() => { if (!document.hidden && show) { read(); if (!es || es.readyState === 2) listen(); } }, 180000);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(reg => {
  let go = false; const ready = () => { const b = $('fresher'); if (!reg.waiting || !navigator.serviceWorker.controller) return; b.hidden = false; b.onclick = () => { go = true; reg.waiting.postMessage('go'); }; };
  ready(); reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') ready(); }); });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (go) location.reload(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
}).catch(() => {});
})();
