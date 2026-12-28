// Saves on this device at once; when the viewer is signed in, also keeps a private copy in their own space.
import { FOODS, KINDS } from './nutrition.js';
import { PROGS } from './data.js';
const KEY = 'jawla.v1';
// exp: training experience 0-2; gear: the plates of his machines; eat: what he ate, by day; light: the light week; hush: advice put off, and until when;
// wk: when he last read his week; saved: his last backup; adh: did he keep to his food; moved: when his number of days last changed.
const fresh = () => ({ v: 1, prog: 0, log: [], cur: null, pick: null, mins: 0, opt: { sound: 1, rest: 1, unit: 'كجم' }, swap: {}, bw: [], food: null, dead: {}, u: 0, bu: 0, exp: null, gear: {}, eat: {}, eu: 0, light: null, hush: {}, wk: 0, saved: 0, adh: null, moved: 0 });
const read = () => { try { const j = JSON.parse(localStorage.getItem(KEY)); return j && j.v === 1 ? { ...fresh(), ...j } : null; } catch { return null; } };
export const S = read() || fresh();
export const had = !!read();
export function put() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } }
export const canSave = () => { try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); return true; } catch { return false; } };
export function save(what = 'core') { if (what === 'core') S.u = Date.now(); if (what === 'bw') S.bu = Date.now(); if (what === 'eat') { S.eu = Date.now(); const k = Object.keys(S.eat).sort(); while (k.length > 150) delete S.eat[k.shift()]; } if (what) dirty.add(what); put(); queue(); }

// proven: a copy has really reached the viewer's own space (people who only have the link cannot save there).
let db = null, uid = null, timer = 0, busy = false, proven = false, fails = 0; const dirty = new Set();
const MORE = ['exp', 'gear', 'light', 'hush', 'wk', 'saved', 'adh', 'moved'], more = () => Object.fromEntries(MORE.map(k => [k, S[k]]));
const core = () => ({ u: S.u, prog: S.prog, opt: S.opt, swap: S.swap, food: S.food, ...more() });
const path = id => `data/users/${uid}/${id}`;
function queue() { if (!db) return; clearTimeout(timer); timer = setTimeout(flush, 1200); }
async function flush() {
  if (busy || !db) return; busy = true;
  try {
    for (const id of [...dirty]) {
      const doc = id === 'core' ? core() : id === 'bw' ? { u: S.bu, list: S.bw } : id === 'eat' ? { u: S.eu, days: S.eat } : S.dead[id] ? { u: S.dead[id], del: 1 } : S.log.find(s => s.id === id);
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
    if (id === 'core') { if ((d.u || 0) > S.u) { Object.assign(S, { u: d.u, prog: d.prog || S.prog, opt: { ...S.opt, ...d.opt }, swap: d.swap || {}, food: d.food || S.food }); for (const k of MORE) if (d[k] != null) S[k] = d[k]; ch = true; } }
    else if (id === 'eat') { if (d.days && typeof d.days === 'object') { const e = (d.u || 0) > S.eu ? { ...S.eat, ...d.days } : { ...d.days, ...S.eat }; if (Object.keys(e).length !== Object.keys(S.eat).length || (d.u || 0) > S.eu) { S.eat = e; S.eu = Math.max(S.eu, d.u || 0); ch = true; } } }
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
    if (S.u && S.u > (docs.core?.u || 0)) dirty.add('core'); if (S.bw.length && !docs.bw) dirty.add('bw'); if (S.eu > (docs.eat?.u || 0)) dirty.add('eat');
    for (const s of S.log) if (!docs[s.id]) dirty.add(s.id); for (const id in S.dead) if (docs[id] && !docs[id].del) dirty.add(id);
    put(); if (ch) changed(); if (dirty.size) queue();
  } catch { /* stays on this device */ }
}
export const synced = () => proven;

// A backup is plain text the viewer can copy anywhere. What comes back is read field by field, because the text may have been changed on the way.
export const backup = () => { S.saved = Date.now(); put(); return JSON.stringify({ app: 'jawla', v: 1, at: new Date().toISOString().slice(0, 10), prog: S.prog, opt: S.opt, swap: S.swap, bw: S.bw, food: S.food, eat: S.eat, ...more(), hush: {}, log: S.log }); };
const obj = x => x && typeof x === 'object' && !Array.isArray(x), date = d => /^\d{4}-\d\d-\d\d$/.test(d), pos = (x, m = 1e4) => Math.min(m, Math.max(0, +x || 0));
const set = k => { const a = [pos(k[0], 999), Math.round(pos(k[1], 999))]; if (k[2] != null && Number.isFinite(+k[2])) a.push(Math.min(4, Math.round(pos(k[2])))); return a; };
const menu = m => Array.isArray(m) && m.every(x => Array.isArray(x) && KINDS.includes(x[0]) && Array.isArray(x[2]) && x[2].every(i => FOODS[i[0]])) ? m.map(x => [x[0], String(x[1]).replace(/[<>&"]/g, ''), x[2].map(i => [i[0], String(i[1]).replace(/\W/g, ''), pos(i[2], 3000)])]) : null;
const eaten = e => { const out = {}; for (const d in e) if (date(d) && obj(e[d])) { const x = e[d], o = { k: pos(x.k, 2e4), t: pos(x.t, 2e4) }; if (obj(x.m)) o.m = Object.fromEntries(Object.entries(x.m).filter(([n, v]) => KINDS.includes(n) && Array.isArray(v)).map(([n, v]) => [n, v.slice(0, 4).map(q => pos(q))])); if (Array.isArray(x.r)) o.r = x.r.filter(n => KINDS.includes(n)); if (Array.isArray(x.x)) o.x = x.x.filter(Array.isArray).map(q => [String(q[0]).slice(0, 40), pos(q[1]), pos(q[2], 999), KINDS.includes(q[3]) ? q[3] : '']); out[d] = o; } return out; };
export function restore(text) {
  const j = JSON.parse(text); if (j?.app !== 'jawla' || !Array.isArray(j.log)) throw 0;
  const log = j.log.filter(okSession).map(s => ({ id: String(s.id).replace(/[^\w.-]/g, ''), t0: +s.t0, t1: +s.t1 || +s.t0, p: PROGS[s.p] ? +s.p : 5, d: String(s.d).replace(/\W/g, ''), ...(s.l ? { l: 1 } : {}), u: Date.now(), x: s.x.filter(x => x && Array.isArray(x.s)).map(x => ({ e: String(x.e).replace(/\W/g, ''), s: x.s.filter(Array.isArray).map(set) })) }));
  const m = new Map(S.log.concat(log).map(s => [s.id, s])); S.log = [...m.values()].sort((a, b) => a.t0 - b.t0);
  if (PROGS[j.prog]) S.prog = +j.prog; if (Array.isArray(j.bw)) { const w = new Map(S.bw.concat(j.bw.filter(x => date(x?.d) && +x.kg > 0).map(x => ({ d: x.d, kg: +x.kg }))).map(x => [x.d, x])); S.bw = [...w.values()].sort((a, b) => a.d < b.d ? -1 : 1); }
  if (obj(j.swap)) S.swap = Object.fromEntries(Object.entries(j.swap).filter(([a, b]) => /^\w+$/.test(a) && /^\w+$/.test(b)));
  if (obj(j.food)) { const f = JSON.parse(JSON.stringify(j.food).replace(/[<>]/g, '')); f.menu = menu(f.menu); f.menur = menu(f.menur); f.no = Array.isArray(f.no) ? f.no.filter(k => FOODS[k]) : []; f.past = null; f.hist = Array.isArray(f.hist) ? f.hist.filter(h => Array.isArray(h) && date(h[0]) && +h[1] > 0).map(h => [h[0], +h[1]]) : []; S.food = f; }
  if (obj(j.eat)) { S.eat = { ...eaten(j.eat), ...S.eat }; } if (j.exp != null && S.exp == null) S.exp = Math.min(2, Math.round(pos(j.exp))); if (obj(j.gear)) for (const k in j.gear) if (/^\w+$/.test(k) && +j.gear[k]?.s > 0) S.gear[k] ??= { s: pos(j.gear[k].s, 50) }; if (obj(j.light)) S.light = { a: pos(j.light.a, 1e14), z: pos(j.light.z, 1e14) };
  log.forEach(s => save(s.id)); save('bw'); save('eat'); save('core'); return log.length;
}
