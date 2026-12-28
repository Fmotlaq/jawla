// Training rules with no screen code: what comes next, what load to use, how to fit a short visit.
import { EX, PROGS, REST } from './data.js';

export const e1rm = (w, r) => w * (1 + Math.min(r, 20) / 30);
const HOUR = 36e5;
export const dayOf = (p, key) => PROGS[p].days.find(d => d.key === key);
// A one-joint exercise that stands in for a heavy press is done with more reps and less weight.
export const reps = (id, lo, hi) => EX[id].kind === 'i' && lo < 8 ? { lo: 10, hi: 15 } : { lo, hi };
export const planOf = (p, key, swap = {}) => dayOf(p, key).ex.map(e => { const id = swap[e.id] || e.id; return { ...e, slot: e.id, id, ...reps(id, e.lo, e.hi) }; });

// Which sessions of the current round are done, and which one is next.
export function week(log, p, now = Date.now()) {
  const days = PROGS[p].days, done = new Set(); let last = null;
  for (const s of log) { if (s.p !== p || !days.some(d => d.key === s.d)) continue; if (done.has(s.d) || done.size === days.length || (last && s.t0 - last.t0 > 9 * 24 * HOUR)) done.clear(); done.add(s.d); last = s; }
  const full = done.size === days.length; let next = days[0].key;
  if (last) { const i = days.findIndex(d => d.key === last.d); for (let k = 1; k <= days.length; k++) { const d = days[(i + k) % days.length].key; if (full || !done.has(d)) { next = d; break; } } }
  if (last && now - last.t0 > 9 * 24 * HOUR) { done.clear(); }
  if (full && last && now - last.t0 > 20 * HOUR) done.clear();
  // is a rest day due between the last session and the next one?
  let rest = false; if (last) { const c = PROGS[p].cycle, i = c.indexOf(last.d); rest = c[(i + 1) % c.length] === 0 && now - last.t0 < 32 * HOUR && new Date(now).toDateString() !== new Date(last.t0).toDateString(); }
  return { done, next, last, full, rest, today: !!last && new Date(now).toDateString() === new Date(last.t0).toDateString() };
}

const SET = 40, MOVE = 100, WARM = 240;
const setTime = e => SET * (EX[e.id].side ? 2 : 1) + REST[EX[e.id].kind];
export const seconds = plan => plan.reduce((a, e) => a + (e.sets ? MOVE + e.sets * setTime(e) : 0), WARM);
export const minutes = plan => Math.round(seconds(plan) / 300) * 5;
// Keep the most useful sets for the time available: first sets and big lifts stay, repeats go first.
const worth = [1.45, .62, .44, .32], base = id => (EX[id].kind === 'c' ? 1.6 : 1) * (EX[id].vol.abs || EX[id].vol.calves || EX[id].vol.lowback ? .8 : 1);
export function squeeze(plan, mins) {
  const p = plan.map(e => ({ ...e })); if (!mins) return p;
  while (seconds(p) > mins * 60 + 90) {
    let best = null; p.forEach((e, i) => { if (!e.sets) return; const v = base(e.id) * worth[e.sets - 1], t = setTime(e) + (e.sets === 1 ? MOVE : 0), q = v / t; if (!best || q < best.q) best = { i, q }; });
    if (!best || p.filter(e => e.sets).length <= 2) break; p[best.i].sets--;
  }
  return p;
}
export function choices(plan) { const f = minutes(plan); return [f, ...[.76, .56].map(k => Math.max(20, Math.round(f * k / 5) * 5))].filter((x, i, a) => a.indexOf(x) === i); }

// History of one exercise, oldest first: [{t, s:[[w,r]...]}]
export const history = (log, id) => log.flatMap(s => s.x.filter(x => x.e === id && x.s.length).map(x => ({ t: s.t0, s: x.s })));
export const best = sets => sets.reduce((a, [w, r]) => Math.max(a, e1rm(w, r)), 0);
// What to follow in one exercise: the estimated best lift, or the most reps when he has only ever used his own body.
export const gauge = h => h.every(k => k.s.every(([w]) => !w)) ? { reps: true, of: s => Math.max(0, ...s.map(q => q[1])) } : { reps: false, of: best };
// The strongest set: the heavier estimate, and with no weight the longer one.
export const topSet = sets => sets.reduce((a, q) => (e1rm(...q) - e1rm(...a) || q[1] - a[1]) > 0 ? q : a);

// Double progression: fill the rep range first, then add load.
export function suggest(log, id, sets, lo, hi, inc = EX[id].inc, now = Date.now()) {
  const h = history(log, id); if (!h.length) return { first: true, w: null, reps: Array(sets).fill(lo + Math.round((hi - lo) / 2)) };
  const last = h[h.length - 1].s, w = last[0][0], same = last.filter(s => s[0] === w);
  // back after two weeks or more: start lighter, the old load returns within a session or two
  const away = (now - h[h.length - 1].t) / (24 * HOUR); if (away >= 14 && w > inc) return { w: Math.max(inc, Math.round(w * (away >= 35 ? .8 : .9) / inc) * inc), back: true, reps: Array(sets).fill(lo + Math.round((hi - lo) / 2)), last };
  if ((w > 0 || EX[id].start) && same.length === last.length && last.length >= Math.min(2, sets) && last.every(s => s[1] >= hi)) return { w: w + inc, up: true, reps: Array(sets).fill(lo), last };
  const prev = h[h.length - 2]?.s; if (w > inc && last[0][1] < lo && prev && prev[0][0] === w && prev[0][1] < lo) return { w: w - inc, down: true, reps: Array(sets).fill(hi - 1), last };
  return { w, reps: Array.from({ length: sets }, (_, k) => Math.min(hi, Math.max(lo, (last[k] || last[last.length - 1])[1] + 1))), last };
}
// Has a lift stood still for three sessions in a row?
export function stuck(log, id) { const h = history(log, id).slice(-4); if (h.length < 4) return false; const g = gauge(h), b = h.map(x => g.of(x.s)); return Math.max(b[1], b[2], b[3]) <= b[0] * 1.005; }
export function volume(sessions) { const v = {}; for (const s of sessions) for (const x of s.x) { const m = EX[x.e]?.vol; if (m) for (const g in m) v[g] = (v[g] || 0) + m[g] * x.s.length; } return v; }
export function planVolume(p) { const v = {}; for (const d of PROGS[p].days) for (const e of d.ex) for (const g in EX[e.id].vol) v[g] = (v[g] || 0) + EX[e.id].vol[g] * e.sets; return v; }
export function records(log, session) { // lifts that beat every earlier session
  const out = []; for (const x of session.x) { if (!x.s.length) continue; const h = history(log.filter(s => s.id !== session.id), x.e); if (!h.length) continue; const g = gauge([...h, x]), b = g.of(x.s), old = Math.max(...h.map(k => g.of(k.s))); if (b > old * 1.001) out.push(x.e); } return out;
}
export const load = s => s.x.reduce((a, x) => a + x.s.reduce((b, [w, r]) => b + w * r * (EX[x.e]?.each ? 2 : 1), 0), 0);
