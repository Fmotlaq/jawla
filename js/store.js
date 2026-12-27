// Saves on this device at once; when the viewer is signed in, also keeps a private copy in their own space.
const KEY = 'jawla.v1';
const fresh = () => ({ v: 1, prog: 0, log: [], cur: null, pick: null, mins: 0, opt: { sound: 1, rest: 1, unit: 'كجم' }, swap: {}, bw: [], food: null, dead: {}, u: 0, bu: 0 });
const read = () => { try { const j = JSON.parse(localStorage.getItem(KEY)); return j && j.v === 1 ? { ...fresh(), ...j } : null; } catch { return null; } };
export const S = read() || fresh();
export const had = !!read();
export function put() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } }
export const canSave = () => { try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); return true; } catch { return false; } };
export function save(what = 'core') { if (what === 'core') S.u = Date.now(); if (what === 'bw') S.bu = Date.now(); if (what) dirty.add(what); put(); queue(); }

// proven: a copy has really reached the viewer's own space (people who only have the link cannot save there).
let db = null, uid = null, timer = 0, busy = false, proven = false, fails = 0; const dirty = new Set();
const core = () => ({ u: S.u, prog: S.prog, opt: S.opt, swap: S.swap, food: S.food });
const path = id => `data/users/${uid}/${id}`;
function queue() { if (!db) return; clearTimeout(timer); timer = setTimeout(flush, 1200); }
async function flush() {
  if (busy || !db) return; busy = true;
  try {
    for (const id of [...dirty]) {
      const doc = id === 'core' ? core() : id === 'bw' ? { u: S.bu, list: S.bw } : S.dead[id] ? { u: S.dead[id], del: 1 } : S.log.find(s => s.id === id);
      dirty.delete(id); if (!doc) continue;
      try { await db.doc(path(id)).set(JSON.parse(JSON.stringify(doc))); proven = true; fails = 0; } catch { dirty.add(id); throw 0; }
    }
  } catch { clearTimeout(timer); timer = setTimeout(flush, Math.min(6e5, 3e4 * 2 ** fails++)); }
  busy = false;
}
const okSession = s => s && typeof s.id === 'string' && Number.isFinite(s.t0) && Array.isArray(s.x);
export function merge(docs) { // docs: {id: data}. Returns true when something here changed.
  let ch = false;
  for (const id in docs) {
    const d = docs[id]; if (!d) continue;
    if (id === 'core') { if ((d.u || 0) > S.u) { Object.assign(S, { u: d.u, prog: d.prog || S.prog, opt: { ...S.opt, ...d.opt }, swap: d.swap || {}, food: d.food || S.food }); ch = true; } }
    else if (id === 'bw') { if (Array.isArray(d.list)) { const m = new Map(((d.u || 0) > S.bu ? [...S.bw, ...d.list] : [...d.list, ...S.bw]).map(x => [x.d, x])); const l = [...m.values()].sort((a, b) => a.d < b.d ? -1 : 1); if (JSON.stringify(l) !== JSON.stringify(S.bw)) { S.bw = l; ch = true; if (l.length !== d.list.length) dirty.add('bw'); } } }
    else if (d.del) { if (S.log.some(s => s.id === id)) { S.log = S.log.filter(s => s.id !== id); ch = true; } S.dead[id] = d.u || 1; }
    else if (okSession(d) && !S.dead[id]) { const i = S.log.findIndex(s => s.id === id); if (i < 0) { S.log.push(d); ch = true; } else if ((d.u || 0) > (S.log[i].u || 0)) { S.log[i] = d; ch = true; } }
  }
  S.log.sort((a, b) => a.t0 - b.t0); return ch;
}
export async function cloud(changed) {
  try {
    const c = window.claude; if (!c?.use) return;
    const [d, u] = await Promise.all([c.use('db'), c.use('user')]); if (!d || !u) return;
    uid = await u.id(); if (!uid) return;
    const snap = await d.collection('data/users/' + uid).get(); if (snap.metadata?.fromCache) return;
    const docs = {}; snap.docs.forEach(x => { docs[x.id] = x.data(); }); proven = snap.docs.length > 0;
    const ch = merge(docs); db = d;
    if (S.u && S.u > (docs.core?.u || 0)) dirty.add('core'); if (S.bw.length && !docs.bw) dirty.add('bw');
    for (const s of S.log) if (!docs[s.id]) dirty.add(s.id); for (const id in S.dead) if (docs[id] && !docs[id].del) dirty.add(id);
    put(); if (ch) changed(); if (dirty.size) queue();
  } catch { /* stays on this device */ }
}
export const synced = () => proven;

// A backup is plain text the viewer can copy anywhere.
export const backup = () => JSON.stringify({ app: 'jawla', v: 1, at: new Date().toISOString().slice(0, 10), prog: S.prog, opt: S.opt, swap: S.swap, bw: S.bw, food: S.food, log: S.log });
export function restore(text) {
  const j = JSON.parse(text); if (j?.app !== 'jawla' || !Array.isArray(j.log)) throw 0;
  const log = j.log.filter(okSession).map(s => ({ id: String(s.id), t0: +s.t0, t1: +s.t1 || +s.t0, p: s.p === 4 ? 4 : 5, d: String(s.d), u: Date.now(), x: s.x.filter(x => x && Array.isArray(x.s)).map(x => ({ e: String(x.e), s: x.s.map(k => [+k[0] || 0, +k[1] || 0]) })) }));
  const m = new Map(S.log.concat(log).map(s => [s.id, s])); S.log = [...m.values()].sort((a, b) => a.t0 - b.t0);
  if (j.prog === 4 || j.prog === 5) S.prog = j.prog; if (Array.isArray(j.bw)) { const w = new Map(S.bw.concat(j.bw.filter(x => /^\d{4}-\d\d-\d\d$/.test(x?.d) && +x.kg > 0).map(x => ({ d: x.d, kg: +x.kg }))).map(x => [x.d, x])); S.bw = [...w.values()].sort((a, b) => a.d < b.d ? -1 : 1); }
  if (j.swap && typeof j.swap === 'object') S.swap = j.swap; if (j.food && typeof j.food === 'object') S.food = j.food;
  log.forEach(s => save(s.id)); save('bw'); save('core'); return log.length;
}
