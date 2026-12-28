// Run after any change:  node tools/sw.mjs
// Writes sw.js with the list of files and a version made from their contents, so every phone picks up the change.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'fs'; import { createHash } from 'crypto'; import { fileURLToPath } from 'url'; import { join, relative } from 'path';
const root = fileURLToPath(new URL('..', import.meta.url)), skip = /^(\.|tools|README|sw\.js|LICENSE)/, out = [];
const walk = d => { for (const f of readdirSync(d).sort()) { const p = join(d, f), r = relative(root, p); if (skip.test(r)) continue; statSync(p).isDirectory() ? walk(p) : out.push(r.split('\\').join('/')); } };
walk(root); const files = out.filter(f => f !== 'icons/og.jpg' && !f.endsWith('.txt')), h = createHash('sha256'); files.forEach(f => h.update(f).update(readFileSync(join(root, f)))); const v = h.digest('hex').slice(0, 10);
writeFileSync(join(root, 'sw.js'), `// Written by tools/sw.mjs. Keeps every file of this version for use without a connection.
const V = 'jawla-${v}';
const FILES = ${JSON.stringify(['./', ...files.filter(f => f !== 'index.html')])};
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('jawla-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => (await c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true })) || fetch(r)));
});
`); console.log(files.length + 1, 'files, version', v);
