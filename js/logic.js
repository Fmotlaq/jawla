// Training rules with no screen code: what comes next, what he did last time, how to fit a short visit, when to ease off.
import { EX, PROGS, REST } from './data.js';

// The most he could lift once, from any set. Past twenty reps each one says less about strength, so it counts for half.
export const e1rm = (w, r) => w * (1 + (r <= 20 ? r : 10 + Math.min(r, 40) / 2) / 30);
const HOUR = 36e5, DAY = 24 * HOUR, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), tidy = x => Math.round(x * 100) / 100, mean = a => a.reduce((x, y) => x + y, 0) / a.length;
export const dayOf = (p, key) => PROGS[p].days.find(d => d.key === key);
// A one-joint exercise that stands in for a heavy press is done with more reps and less weight.
export const reps = (id, lo, hi) => EX[id].kind === 'i' && lo < 8 ? { lo: 10, hi: 15 } : { lo, hi };
export const planOf = (p, key, swap = {}) => dayOf(p, key).ex.map(e => { const id = swap[e.id] || e.id; return { ...e, slot: e.id, id, ...reps(id, e.lo, e.hi) }; });

// Which sessions of the current round are done, and which one is next.
export function week(log, p, now = Date.now()) {
  const days = PROGS[p].days, done = new Set(); let last = null;
  for (const s of log) { if (s.p !== p || !days.some(d => d.key === s.d)) continue; if (done.has(s.d) || done.size === days.length || (last && s.t0 - last.t0 > 9 * DAY)) done.clear(); done.add(s.d); last = s; }
  const full = done.size === days.length; let next = days[0].key;
  if (last) { const i = days.findIndex(d => d.key === last.d); for (let k = 1; k <= days.length; k++) { const d = days[(i + k) % days.length].key; if (full || !done.has(d)) { next = d; break; } } }
  if (last && now - last.t0 > 9 * DAY) { done.clear(); }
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
// A newcomer does two sets of each exercise until he has been round the programme twice; a light week is half the sets.
export const settling = (log, p, exp) => exp === 0 && log.filter(s => !s.l).length < 2 * PROGS[p].n;
export const ease = (plan, { settle, light }) => plan.map(e => ({ ...e, sets: light ? Math.max(1, Math[EX[e.id].kind === 'c' ? 'ceil' : 'floor'](e.sets / 2)) : settle ? Math.min(2, e.sets) : e.sets }));

// History of one exercise, oldest first: [{t, s:[[w,r]...]}]. Light weeks are left out, so they never look like lost strength.
export const history = (log, id) => log.flatMap(s => s.l ? [] : s.x.filter(x => x.e === id && x.s.length).map(x => ({ t: s.t0, s: x.s })));
export const best = sets => sets.reduce((a, [w, r]) => Math.max(a, e1rm(w, r)), 0);
// What to follow in one exercise: the estimated best lift, or the most reps when he has only ever used his own body.
export const gauge = h => h.every(k => k.s.every(([w]) => !w)) ? { reps: true, of: s => Math.max(0, ...s.map(q => q[1])) } : { reps: false, of: best };
// The strongest set: the heavier estimate, and with no weight the longer one.
export const topSet = sets => sets.reduce((a, q) => (e1rm(...q) - e1rm(...a) || q[1] - a[1]) > 0 ? q : a);

/* ---- one exercise, today ----
   The weight is his. The site keeps what he did and puts it back in front of him; it never picks a weight and never raises one.
   With the same weight he adds a rep when he can. When every set has reached the top of the range it says so, and he decides.
   Weeks at one weight are normal, and nothing is said about them. */

// What he did last time, how many times he has done it, and whether he is back from a long break.
// top: 1 when every set reached the top of the range and the next plate would still leave him near it, -1 when that plate is too far and more reps come first.
export function recall(log, id, sets, lo, hi, step, now = Date.now()) {
  const h = history(log, id), l = h[h.length - 1]; if (!l) return { n: 0, last: null, t: 0, top: 0, away: false };
  const at = i => { // 2: the arm or leg that moves with a small load. A heavier weight that fell short lately asks for two more reps first.
    const s = h[i].s, w = s[0][0], low = Math.min(...s.map(q => q[1])), fell = h.slice(Math.max(0, i - 6), i).some(k => k.s.some(q => q[0] > w && q[1] < lo));
    return s.length < Math.min(2, sets) || low < hi + (fell ? 2 : 0) || s.some((q, i) => i && q[0] > s[i - 1][0]) ? 0 : !w || (e1rm(w + 2, low) / (w + 2 + step) - 1) * 30 >= lo * .75 ? 1 : -1;
  };
  const top = at(h.length - 1); let told = 0; for (let i = h.length - 1; top && i >= 0 && h[i].s[0][0] === l.s[0][0] && at(i) === top; i--) told++; // said twice; if he stays, that is his choice
  return { n: h.length, last: l.s, t: l.t, top: told < 3 ? top : 0, away: now - log[log.length - 1].t0 >= 21 * DAY };
}
// What stands in the boxes before he touches them: the same set last time, or the set he has just done.
// A set of last time that missed the range gives way to the one that hit it, so he meets the weight he settled on, not the ones he tried on the way.
export function before(last, done, lo, hi, light) {
  const at = i => { const q = last[Math.min(i, last.length - 1)], miss = off(q, lo, hi, i), l = miss ? last.filter((z, j) => j > i && z[1] >= lo && (z[0] - q[0]) * miss > 0) : []; return l.length ? l.reduce((a, z) => z[0] > a[0] ? z : a) : q; };
  const k = done.length, p = done[k - 1], from = ([w, r]) => ({ w, r: light ? Math.max(Math.min(lo, r), r - 3) : r });
  if (!p) return from(last ? at(0) : [null, Math.round((lo + hi) / 2)]);
  return last && p[0] === at(k - 1)[0] ? from(at(k)) : { w: p[0], r: light ? p[1] : clamp(p[1], lo, hi) };
}
// Did a set miss the range? 1: too light for him, -1: too heavy, 0: fine. Later sets are done tired, so falling a little short is fine.
// Once he knows his weight (known) only a miss by far counts.
export const off = ([, r], lo, hi, i = 0, known) => r > (known ? hi * 1.4 : hi + 1) ? 1 : r < (known ? lo * .6 : i ? lo * .8 : lo) ? -1 : 0;
// The jump the + button makes. It is the plate of his own machine once he has used two weights that show it.
export function stepOf(log, id, inc) {
  const c = {}; history(log, id).slice(-20).forEach(k => k.s.forEach(([w]) => { if (w > 0) c[w] = (c[w] || 0) + 1; }));
  const w = Object.keys(c).filter(x => c[x] > 1).map(Number).sort((a, b) => a - b), d = w.slice(1).map((x, i) => tidy(x - w[i])); if (!d.length) return inc;
  const m = Math.min(...d), k = m / inc; return m >= .5 && k <= 2.2 && Math.abs(k - Math.round(k)) > .02 && d.every(x => Math.abs(x / m - Math.round(x / m)) < .03) ? m : inc;
}

/* ---- the long view ---- */
// Change of one lift over the last five weeks, as a share of itself per four weeks. Null until there are three sessions.
export function moved(log, id, now = Date.now()) {
  const h = history(log, id).filter(k => now - k.t < 36 * DAY); if (h.length < 3 || h[h.length - 1].t - h[0].t < 8 * DAY) return null; const g = gauge(h), y = h.map(k => g.of(k.s)), x = h.map(k => k.t / DAY), mx = mean(x), my = mean(y); if (!my) return null;
  let a = 0, b = 0; x.forEach((v, i) => { a += (v - mx) * (y[i] - my); b += (v - mx) ** 2; }); return a / b * 28 / my;
}
// Every lift he did in the last two weeks: how many rise, hold and fall.
export function strength(log, now = Date.now()) {
  const ids = [...new Set(log.filter(s => !s.l && now - s.t0 < 15 * DAY).flatMap(s => s.x.map(x => x.e)))].filter(id => EX[id]), l = ids.map(id => ({ id, k: moved(log, id, now) })).filter(x => x.k != null);
  return { up: l.filter(x => x.k > .01).length, down: l.filter(x => x.k < -.03).length, n: l.length, list: l };
}
// Tiredness that has piled up: at least half of what he trained lately fell, all at once, in a stretch with no break in it.
export function tired(log, now = Date.now(), cut = false) {
  const real = log.filter(s => !s.l), from = now - 24 * DAY, run = real.filter(s => s.t0 > from), light = log.filter(s => s.l).pop(); if (run.length < 6 || !real.some(s => s.t0 <= from) || (light && now - light.t0 < 24 * DAY)) return null;
  for (let i = 1; i < run.length; i++) if (run[i].t0 - run[i - 1].t0 > 7.5 * DAY) return null; if (now - run[run.length - 1].t0 > 6 * DAY) return null;
  let n = 0; const fell = []; for (const id of new Set(real.filter(s => now - s.t0 < 9 * DAY).flatMap(s => s.x.map(x => x.e)))) { const h = history(real, id).slice(-4); if (h.length < 3 || !EX[id]) continue; const g = gauge(h), b = h.map(k => g.of(k.s)), was = mean(b.slice(-3, -1)); if (!was) continue; n++; if (b[b.length - 1] < was * (cut ? .94 : .955)) fell.push(id); }
  return n >= 5 && fell.length >= 3 && fell.length >= n * .5 ? fell : null;
}
// Sessions a week he really makes, over up to four weeks. Null in the first three weeks.
export function pace(log, now = Date.now()) { if (!log.length) return null; const wk = Math.min(4, (now - log[0].t0) / (7 * DAY)); if (wk < 3) return null; return log.filter(s => now - s.t0 < wk * 7 * DAY).length / wk; }
// Weeks in a row, up to the one that ended last, with at least the sessions he planned less one.
export function streak(log, n, now = Date.now()) { let k = 0; for (;; k++) { const b = now - k * 7 * DAY, c = log.filter(s => s.t0 <= b && s.t0 > b - 7 * DAY).length; if (c < Math.max(2, n - 1)) break; } return k; }

export function volume(sessions) { const v = {}; for (const s of sessions) for (const x of s.x) { const m = EX[x.e]?.vol; if (m) for (const g in m) v[g] = (v[g] || 0) + m[g] * x.s.length; } return v; }
export function planVolume(p) { const v = {}; for (const d of PROGS[p].days) for (const e of d.ex) for (const g in EX[e.id].vol) v[g] = (v[g] || 0) + EX[e.id].vol[g] * e.sets; return v; }
export function records(log, session) { // lifts that beat every earlier session
  const out = []; if (session.l) return out; for (const x of session.x) { if (!x.s.length) continue; const h = history(log.filter(s => s.id !== session.id), x.e); if (!h.length) continue; const g = gauge([...h, x]), b = g.of(x.s), old = Math.max(...h.map(k => g.of(k.s))); if (b > old * 1.001) out.push(x.e); } return out;
}
export const load = s => s.x.reduce((a, x) => a + x.s.reduce((b, [w, r]) => b + w * r * (EX[x.e]?.each ? 2 : 1), 0), 0);
