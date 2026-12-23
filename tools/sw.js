// The website's service worker: keeps the game on the player's device so it opens and plays with no internet.
// tools/build-web.js fills in FILES (path -> [hash, size]) and CORE, so every build is one consistent set of files:
//  - CORE (the lobby, the game page, libraries, fonts) is stored as soon as somebody visits;
//  - every other file is stored the first time it is used, or all at once with "Save for offline" in the lobby;
//  - files are stored under their hash: an update only downloads what changed, and never mixes two versions.
// A new version waits until the lobby says nobody is racing ({t:'skip'}).
'use strict';
const FILES = /*FILES*/{};
const CORE = /*CORE*/[];
const STORE = 'rh-files', BASE = self.registration.scope;
const keyOf = p => BASE + '__file/' + FILES[p][0] + '/' + p;
const hex = async buf => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');

async function fetchFile(p) {                    // from the network; stored only if it is this version's file
  for (const cache of ['no-cache', 'reload']) {
    const r = await fetch(BASE + p, { cache });
    if (!r.ok) return { r };
    const buf = await r.arrayBuffer(), h = { 'content-type': r.headers.get('content-type') || 'application/octet-stream', 'content-length': String(buf.byteLength) };
    const good = await hex(buf) === FILES[p][0], out = () => new Response(buf, { headers: h });
    if (good) { let stored = true; try { await (await caches.open(STORE)).put(keyOf(p), out()); } catch (e) { stored = false; } return { r: out(), stored }; }
    if (cache === 'reload') return { r: out(), stored: false };   // (the site has moved on to a newer version)
  }
}
async function part(res, range) {                // (Safari asks for sound in pieces)
  const m = /bytes=(\d*)-(\d*)/.exec(range); if (!m) return res;
  const buf = await res.arrayBuffer(), n = buf.byteLength, a = m[1] ? +m[1] : Math.max(0, n - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'content-type': res.headers.get('content-type'), 'content-range': `bytes ${a}-${b}/${n}`, 'content-length': String(b - a + 1) } });
}
async function serve(p, range) {
  let r = await (await caches.open(STORE)).match(keyOf(p));
  if (!r) r = (await fetchFile(p)).r;
  return range && r.ok ? part(r, range) : r;
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(STORE);
  for (const p of CORE) if (!await c.match(keyOf(p)) && !(await fetchFile(p)).stored) throw new Error('could not store ' + p);
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(STORE), keep = new Set(Object.keys(FILES).map(p => encodeURI(keyOf(p))));
  for (const q of await c.keys()) if (!keep.has(q.url)) await c.delete(q);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(BASE)) return;
  const p = decodeURI(u.pathname.slice(new URL(BASE).pathname.length)) || 'index.html';
  if (Object.hasOwn(FILES, p)) e.respondWith(serve(p, e.request.headers.get('range')));
});
self.addEventListener('message', e => {
  const m = e.data || {}, port = e.ports[0];
  if (m.t === 'skip') self.skipWaiting();
  else if (m.t === 'missing') e.waitUntil((async () => {      // what isn't on this device yet
    const have = new Set((await (await caches.open(STORE)).keys()).map(q => q.url));
    port.postMessage({ all: Object.values(FILES).reduce((a, f) => a + f[1], 0), missing: Object.keys(FILES).filter(p => !have.has(encodeURI(keyOf(p)))).map(p => [p, FILES[p][1]]) });
  })());
  else if (m.t === 'store') e.waitUntil((async () => {
    let ok = false; try { ok = !!(await (await caches.open(STORE)).match(keyOf(m.p))) || (await fetchFile(m.p)).stored === true; } catch (x) {}
    port.postMessage(ok);
  })());
});
