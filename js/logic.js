// Training rules with no screen code: what comes next, what to lift on every set, how to fit a short visit, when to ease off.
import { EX, PROGS, REST, BASE, OWN } from './data.js';

export const e1rm = (w, r) => w * (1 + Math.min(r, 20) / 30);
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

// History of one exercise, oldest first: [{t, s:[[w,r,left?]...]}]. Light weeks are left out, so they never look like lost strength.
export const history = (log, id) => log.flatMap(s => s.l ? [] : s.x.filter(x => x.e === id && x.s.length).map(x => ({ t: s.t0, s: x.s })));
export const best = sets => sets.reduce((a, [w, r]) => Math.max(a, e1rm(w, r)), 0);
// What to follow in one exercise: the estimated best lift, or the most reps when he has only ever used his own body.
export const gauge = h => h.every(k => k.s.every(([w]) => !w)) ? { reps: true, of: s => Math.max(0, ...s.map(q => q[1])) } : { reps: false, of: best };
// The strongest set: the heavier estimate, and with no weight the longer one.
export const topSet = sets => sets.reduce((a, q) => (e1rm(...q) - e1rm(...a) || q[1] - a[1]) > 0 ? q : a);

/* ---- how weight and reps trade against each other, counting the part of his body that moves with the load ----
   me: { kg, cm, age, sex, exp 0-2, cut, u: 1 for kilos or 2.2 for pounds } */
export const EASY = 4, RIGHT = 2, LAST = 0; // what he says after a set: reps still left in him
const own = (id, me) => (OWN[id] || 0) * (me.kg || 70) * (me.u || 1);
const power = (w, r, o) => (w + o) * (1 + clamp(r, 0, 26) / 30);
const repsAt = (m, w, o) => 30 * (m / (w + o) - 1);
const weightFor = (m, r, o) => m / (1 + r / 30) - o;
const felt = q => q == null ? 0 : q >= EASY ? 3 : q <= LAST ? -1 : 0; // beside an ordinary set, which stops one or two short

// The jump between two plates on his machine. He never types it: it is read from the weights he changes by hand.
// told: what the app offered, typed: what he used, before: his weight just before that. Returns the new note for this exercise, or null.
export function learnStep(gear = {}, id, step, told, typed, before) {
  if (!(told > 0) || typed === told || !(before > 0) || !(typed > 0)) return null; const g = gear[id] || {}, keep = g.s ? { s: g.s } : {};
  if (typed === before) { const n = (g.no || 0) + 1; return n >= 3 ? { s: tidy(step * 2) } : { ...keep, no: n }; } // offered the next plate three times and stayed: there is none, or not yet
  const d = tidy(Math.abs(typed - before)), k = d / step; if (d < .5 || d > 25) return null; if (k < .98 || Math.abs(k - Math.round(k)) > .02) return { s: d };
  return k > 1.5 && (told - before) * (typed - told) > 0 ? { s: d } : null; // he went past the weight he was offered
}
export function stepOf(log, id, inc, gear = {}) {
  if (gear[id]?.s) return gear[id].s;
  const w = [...new Set(history(log, id).slice(-14).flatMap(k => k.s.map(q => q[0])).filter(x => x > 0))].sort((a, b) => a - b), d = w.slice(1).map((x, i) => tidy(x - w[i])).filter(x => x >= .5); if (d.length < 2) return inc;
  const m = Math.min(...d), k = m / inc; return d.filter(x => Math.abs(x / m - Math.round(x / m)) < .03).length === d.length && (Math.abs(k - Math.round(k)) > .02) && m <= inc * 2.2 ? m : inc;
}

/* ---- a weight for an exercise he has never logged ---- */
const LEVEL = [.7, .95, 1.25];
// How far one lift speaks for another: the same main muscle, then a muscle that only helps.
const kin = (a, b) => { const x = EX[a].vol, y = EX[b].vol; let k = 0; for (const g in x) if (y[g]) k = Math.max(k, x[g] >= 1 && y[g] >= 1 ? 1 : .35); return k * (EX[a].kind === EX[b].kind ? 1 : .7); };
export function start(log, id, lo, hi, step, me = {}, now = Date.now()) {
  const t = BASE[id], u = me.u || 1, s = me.sex === 'f' ? 1 : 0; if (!t || EX[id].start) return null;
  const mid = lo + (hi - lo) / 2; let m = 0, by = null, sum = 0, all = 0;
  for (const e of new Set(log.flatMap(x => x.x.map(y => y.e)))) { if (e === id || !BASE[e] || !EX[e]) continue; const k = kin(id, e); if (k < .3) continue; const h = history(log, e).filter(x => now - x.t < 120 * DAY).slice(-3), b = h.length ? Math.max(...h.map(x => best(x.s))) : 0; if (b > 0) { all += k * b / u / BASE[e][s]; sum += k; } }
  if (sum >= .6) { m = t[s] * all / sum * .92; by = 'lift'; }
  else if (me.kg && me.exp != null) { const kg = me.cm ? Math.min(me.kg, 27 * (me.cm / 100) ** 2) : me.kg, a = me.age || 25, f = a < 16 ? .75 : a < 18 ? .88 : a > 40 ? Math.max(.6, 1 - .009 * (a - 40)) : 1; m = t[s] * LEVEL[me.exp] * (kg / (s ? 62 : 80)) ** .67 * f; by = 'body'; }
  if (!m) return null; const w = m * u * (1 - .02 * (mid + 3)); return { w: Math.max(step, tidy(Math.floor(w / step + .15) * step)), by };
}

/* ---- the whole exercise, set by set ----
   Fill the range first, then add load, and only when the next plate still leaves him inside the range.
   Where the plates are too far apart for that, the heavier weight comes in one set at a time.
   Returns { w, ws: [weight per set], reps: [target per set], why, by, last } */
export function suggest(log, id, sets, lo, hi, step = EX[id].inc, now = Date.now(), me = {}) {
  const h = history(log, id), o = own(id, me), mid = lo + Math.round((hi - lo) / 2), some = Math.max(4, Math.ceil(lo * .45)), each = f => Array.from({ length: sets }, (_, k) => f(k));
  const all = (w, r, why, more) => ({ w, ws: Array(sets).fill(w), reps: Array.isArray(r) ? r : Array(sets).fill(r), why, ...more }), pr = (w, r, to) => repsAt(power(w, r, o), to, o);
  if (!h.length) { if (EX[id].start) return all(0, mid, 'body', { first: true }); const s = start(log, id, lo, hi, step, me, now); return s ? all(s.w, mid, 'start', { first: true, by: s.by }) : all(null, mid, 'pick', { first: true }); }
  const newest = h[h.length - 1], away = (now - newest.t) / DAY, last = newest.s;
  // the last time he did it in this range: one exercise can serve two days, or stand in for another
  const topOf = k => Math.max(...k.s.map(q => q[0])); let near = h.slice(-6).reverse().find(k => newest.t - k.t < 28 * DAY && k.s.some(q => q[1] >= lo - 1 && q[1] <= hi + 2));
  if (near && near !== newest && topOf(newest) >= topOf(near) && newest.s.every(q => q[1] > hi)) near = newest; // as heavy as before and more reps than asked: he has outgrown it
  const S = (near || newest).s.map(([w, r, q]) => ({ w, r, e: r + felt(q) }));
  for (let k = S.length - 2; k >= 0; k--) if (S[k + 1].w >= S[k].w && S[k + 1].e > S[k].e) S[k].e = S[k + 1].e; // what he managed later, tired, he had in him earlier
  const heavy = Math.max(...S.map(k => k.w)), fine = S.filter(k => k.e >= lo).map(k => k.w), w = fine.length ? Math.max(...fine) : Math.min(...S.map(k => k.w)), down = (x, n) => tidy(Math.max(Math.min(step, x), x - n * step)), loaded = w > 0 || !!EX[id].start;
  // strength keeps for two or three weeks; after that he comes back lighter, and climbs back in a session or two
  if (away >= 21 && w > step) { const k = away >= 120 ? .35 : away >= 60 ? .25 : away >= 35 ? .15 : .08; const n = Math.round(w * k / step + .2); return all(n || heavy === w ? down(w, n) : w, n ? mid : lo, 'back', { back: true, kept: !n, last }); }
  if (!near && loaded) { const m = Math.max(...S.map(k => power(k.w, k.e, o))), n = Math.floor((weightFor(m, mid + 1, o) * .97 - w) / step), to = tidy(Math.max(EX[id].start ? 0 : Math.min(step, w), w + n * step)); return all(to, mid, 'range', { last }); }

  /* heavier sets first, lighter ones after: keep that shape, and move one more set up when the lighter ones are ready */
  const n = S.filter(k => k.w === heavy).length, falling = S.every((k, i) => !i || k.w <= S[i - 1].w);
  if (falling && n < S.length && S[0].r >= some && loaded) {
    const top = S.slice(0, n), rest = S.slice(n), light = rest[0].w, more = top.every(k => k.e >= lo - 1) && rest.every(k => k.w === light && (k.e >= hi || pr(light, k.e, heavy) >= lo - 1)), up = Math.min(sets, more ? n + 1 : n);
    return { ws: each(k => k < up ? heavy : light), w: heavy, reps: each(k => k < n ? clamp(top[k].r + 1, some, hi) : k < up ? Math.min(hi, Math.max(some, top[n - 1].r)) : clamp((rest[k - n] || rest[rest.length - 1]).r + 1, lo, hi)), why: more ? 'ladder' : 'same', up: more, last };
  }

  /* the same weight on every set */
  const at = S.filter(k => k.w === w), rs = at.map(k => k.e), first = rs[0], low = Math.min(...rs), failed = falling && heavy > w, r = k => (at[k] || at[at.length - 1]);
  // On the way back to a weight he has already owned, after a break or a step back.
  const peak = Math.max(0, ...h.slice(-9, -1).map(k => { const f = k.s.filter(q => q[1] >= lo); return f.length ? Math.max(...f.map(q => q[0])) : 0; }));
  if (w > 0 && at.length === S.length && peak >= w + step * .9 && low >= Math.min(mid, hi - 1) && !S.some(k => k.e < k.r)) { let i = 0; const to = i => tidy(w + i * step); while (i < 6 && to(i + 1) <= peak + .01 && (!i || (i + 1) * step / (w + o) <= .12) && pr(w, low + 3, to(i + 1)) >= lo) i++; if (i) return all(to(i), each(k => Math.round(clamp(pr(w, r(k).e + 2, to(i)), lo, hi))), 'climb', { up: true, by: tidy(i * step), last }); }
  if (loaded && (at.length >= Math.min(2, sets) || at.length < S.length) && (failed ? low >= hi + 3 : low >= hi || (first >= hi && mean(rs) >= hi - 1 && low >= hi - 2))) {
    const to = i => tidy(w + i * step), holds = i => pr(w, first, to(i)) >= lo - (i > 1 ? 0 : .5) && pr(w, low, to(i)) >= lo - 1;
    if (holds(1)) { const most = low >= hi + 5 ? .25 : low >= hi + 2 ? .15 : .08; let i = 1; while (i < 8 && (i + 1) * step / (w + o) <= most && holds(i + 1)) i++; return all(to(i), each(k => Math.round(clamp(pr(w, r(k).e, to(i)), lo, hi))), 'up', { up: true, by: tidy(i * step), last }); }
    const hope = Math.round(pr(w, first, to(1))); if (sets > 1 && hope >= some) return { ws: each(k => k ? w : to(1)), w: to(1), reps: each(k => k ? hi : Math.min(hope, hi)), why: 'ladder', up: true, by: step, last };
    if (sets === 1 && hope >= some) return all(to(1), hope, 'up', { up: true, by: step, last });
    return all(w, each(k => clamp(r(k).r + 1, lo, hi + 8)), 'more', { last }); // the next plate is still far: more reps with this one
  }
  // He is still looking for his weight: every target met since the first day and not one set called right or hard. Climb each time.
  if (seeking(h, lo) && w > 0 && low >= Math.min(mid, hi - 1)) { const to = i => tidy(w + i * step), ok = i => pr(w, low + 2, to(i)) >= lo; let i = 0; while (i < 3 && ok(i + 1) && (!i || (i + 1) * step / (w + o) <= .1)) i++; if (i) return all(to(i), each(k => Math.round(clamp(pr(w, r(k).e + 2, to(i)), lo, hi))), 'up', { up: true, by: tidy(i * step), last }); }
  const before = h[h.length - 2]?.s; // below the range twice, or far below it once
  if (!fine.length && w > step && (S[0].r <= lo - 3 || (before && before[0][0] === S[0].w && before[0][1] < lo))) { const want = weightFor(power(w, Math.max(...rs), o), lo + 2, o); return all(down(w, Math.max(1, Math.round((w - want) / step))), lo + 1, 'down', { down: true, last }); }
  if (!me.cut && stalled(h) && w * .1 / step >= .6) return all(down(w, Math.max(1, Math.round(w * .1 / step))), hi, 'reset', { reset: true, last });
  return all(w, each(k => clamp(r(k).r + 1, lo, Math.max(hi, Math.min(hi + 8, r(k).r)))), 'same', { last });
}
const seeking = (h, lo) => h.length <= 10 && !h.some(k => k.s.some(([, r, q]) => r < lo || (q != null && q < EASY)));
// Six sessions over four weeks or so with nothing gained, and no step back yet.
function stalled(h) { const l = h.slice(-6); if (l.length < 6 || l[5].t - l[0].t < 26 * DAY) return false; const g = gauge(l), b = l.map(x => g.of(x.s)), w = l.map(x => Math.max(...x.s.map(q => q[0]))); return Math.max(...b.slice(2)) <= Math.max(b[0], b[1]) * 1.005 && w[5] >= Math.max(...w.slice(0, 5)); }
export const stuck = (log, id) => stalled(history(log, id));

// The next set, after what just happened. done: sets of today; plan: what suggest() gave.
export function nextSet(plan, done, id, lo, hi, step, me = {}) {
  const k = done.length, at = i => ({ w: plan.ws[Math.min(i, plan.ws.length - 1)], r: plan.reps[Math.min(i, plan.reps.length - 1)] }); if (!k) return { ...at(0), why: plan.why };
  const [w, r, q] = done[k - 1], o = own(id, me), was = at(k - 1), will = at(k), move = was.w == null ? 0 : tidy(will.w - was.w), mid = lo + Math.round((hi - lo) / 2), least = move < 0 ? Math.max(4, Math.ceil(lo * .45)) : lo;
  const same = { w: tidy(Math.max(0, w + (was.w === w || was.w == null ? move : Math.min(0, move)))), r: plan.first ? clamp(r, lo, hi) : clamp(w === was.w ? Math.max(will.r, r - 1) : r, lo, hi) };
  if (EX[id].start && !w && plan.first && r < hi) return { ...same, why: 'same' };
  if (q >= EASY ? r >= Math.min(least, 5) : r > hi + (plan.first ? 0 : 1)) { // room to spare
    const m = power(w, r + (q >= EASY ? plan.first ? 6 : 4 : q ?? (plan.first ? 2 : 1)), o) * .98, max = Math.max(1, Math.floor((plan.first ? (me.exp === 0 ? .3 : .5) * w : (q >= EASY && done.length > 1 && done[k - 2][2] >= EASY ? .2 : .11) * (w + o)) / step)); let n = clamp(Math.floor((weightFor(m, mid + 2, o) - w) / step + .3), 0, max); if (!n && repsAt(m, w + step, o) - 1 >= lo - .5) n = 1;
    if (n) { const to = tidy(w + n * step); return { w: to, r: Math.round(clamp(repsAt(m, to, o) - 2, lo, hi)), why: 'easy', by: tidy(n * step) }; } return { w, r: clamp(r + 1, lo, hi + 5), why: 'more' };
  }
  if (r < least && w > step) { const m = power(w, r + (q ?? .5), o) * .97, n = Math.max(1, Math.ceil((w - weightFor(m, lo + 2, o)) / step - .4)), to = tidy(Math.max(step, w - n * step)); return { w: to, r: Math.round(clamp(repsAt(m, to, o) - 1, lo, hi)), why: 'heavy', by: tidy(w - to) }; }
  if (q === LAST && !move && r - 1.5 < lo && w > step && step / (w + o) <= .1) { const to = tidy(w - step); return { w: to, r: clamp(r, lo, hi), why: 'last', by: step }; }
  return { ...same, why: q === LAST ? 'hold' : 'same' };
}

/* ---- the long view ---- */
export const stuckNow = (log, id, now) => { const h = history(log, id); return h.length && now - h[h.length - 1].t < 21 * DAY && stalled(h); };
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
