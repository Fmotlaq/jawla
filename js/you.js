// The coach on screen: the one thing that matters today, the day's two numbers, the week judged, and the short questions about the person.
import { S, save, put, synced } from './store.js';
import * as C from './coach.js';
import * as N from './nutrition.js';
import { $, $$, esc, ic, num, rich, nf, digits, today, sheet, closeSheet, toast } from './ui.js';
import { dayNow, setKg, farKg, fit, unfit, phase } from './food.js';

let show = () => {}; export const you = f => { show = f; }; // draws the page again after a change
const day = 864e5, seg = (k, opts, v) => `<div class="seg" role="group">${opts.map(([x, t]) => `<button data-a="ab" data-v="${k}.${x}" aria-pressed="${String(x) === String(v)}">${t}</button>`).join('')}</div>`;

const top = () => C.advice(S, Date.now(), { synced: synced() })[0];
export const canWait = () => ['week', 'weigh', 'backup', 'days', 'floor', 'eat', undefined].includes(top()?.id); // a safe home for the log comes before these
export function card() {
  const a = top(); if (!a) return '';
  return `<section class="wrap" style="padding-bottom:0"><div class="say"><button class="icon" data-a="notnow" data-v="${a.id}" aria-label="بعدين">${ic('x')}</button><b>${rich(a.title)}</b><p>${rich(a.why)}</p><div class="btns">${a.acts.map(([t, f, v], i) => `<button class="btn ${i ? '' : 'main'}" data-a="${f}" data-v="${esc(v ?? '')}">${t}</button>`).join('')}</div></div></section>`;
}
export function tiles() {
  if (!S.food?.mine) return ''; const d = dayNow(); if (d.bad) return ''; const w = N.weight(S.bw), rate = C.body(S)?.rate, over = d.got.k > d.t.k;
  return `<section class="wrap tiles"><a class="tile" href="#food"><small>${over ? 'أكلك اليوم' : 'باقي لك اليوم'}</small><span class="n">${(over ? Math.round(d.got.k / 10) * 10 : d.k).toLocaleString('en-US')}</span><span>سعرة، و${num(d.p)} بروتين</span><i style="--k:${Math.min(1, d.got.k / d.t.k).toFixed(3)}"></i></a>
   <button class="tile" data-a="weigh"><small>وزنك</small><span class="n">${w ? nf(w.kg) : '—'}</span><span>${!w ? 'سجّله الصباح' : rate != null ? Math.abs(rate) < .05 ? 'كجم، ثابت' : `كجم، ${rate < 0 ? 'نازل' : 'طالع'} ${num(Math.abs(rate).toFixed(1))} بالأسبوع` : 'كجم'}</span><u>سجّل</u></button></section>`;
}
const MARK = { 2: `<i class="ok2">${ic('check')}</i>`, 1: '<i class="ok1"></i>', 0: '<i class="ok0"></i>' }, SAID = { 2: 'ممتاز', 1: 'قريب', 0: 'يحتاج شغل' };
export function verdictBox() {
  const v = C.verdict(S); if (!v) return '';
  return `<div class="verdict" id="verdict"><h2>أسبوعك: ${v.title}</h2>${v.rows.map(r => `<div class="vr">${r.ok == null ? '<i class="wait"></i>' : MARK[r.ok].replace('<i ', `<i role="img" aria-label="${SAID[r.ok]}" `)}<span>${r.t}</span><b>${rich(r.v)}</b><small>${rich(r.s)}</small></div>`).join('')}
   ${v.todo ? `<div class="say"><b>${rich(v.todo.title)}</b><p>${rich(v.todo.why)}</p><div class="btns">${v.todo.acts.map(([t, f, x], i) => `<button class="btn ${i ? '' : 'main'}" data-a="${f}" data-v="${esc(x ?? '')}">${t}</button>`).join('')}</div></div>` : `<p class="note">${rich(v.next)}</p>`}</div>`;
}

/* ---- the questions ---- */
let ab = null; const EXP = [[1, 'إيه'], [0, 'أول مرة']];
export const draft = () => ab || (ab = { sex: S.food?.sex || 'm', kg: S.food?.mine ? S.food.kg : '', cm: S.food?.mine ? S.food.cm : '', age: S.food?.mine ? S.food.age : '', exp: S.exp, goal: S.food?.mine ? S.food.goal : null });
export const form = () => { const a = draft(); return `${seg('sex', [['m', 'ذكر'], ['f', 'أنثى']], a.sex)}<div class="grid3">${[['age', 'العمر', 'سنة'], ['cm', 'الطول', 'سم'], ['kg', 'الوزن', 'كجم']].map(([k, t, u]) => `<label class="fld"><span>${t}</span><input data-ab="${k}" inputmode="decimal" autocomplete="off" placeholder="${u}" value="${esc(a[k])}"></label>`).join('')}</div><div><p class="lab">تمرنت حديد من قبل؟</p>${seg('exp', EXP, a.exp > 0 ? 1 : a.exp)}</div>`; };
export function aboutSheet() { ab = null; draft(); sheet('عنك', `<div><p class="lab">هدفك</p>${seg('goal', GOALS.map(([k, , t]) => [k, t]), ab.goal)}</div>${form()}<button class="btn main wide" data-a="abok">احفظ</button>`); }
export const GOALS = [['cut', 'أنزل دهون', 'تنشيف'], ['bulk', 'أبني عضل', 'تضخيم'], ['keep', 'أقوى وأثبت وزني', 'تثبيت']];
// Reads the answers; says what is missing, or stores them. Changing the goal starts the count of the weeks again.
export function keep() {
  const a = draft(), kg = +a.kg, cm = +a.cm, age = +a.age;
  if (!(age >= 13 && age <= 90)) return 'اكتب عمرك.'; if (!(cm >= 130 && cm <= 220)) return 'اكتب طولك بالسنتيمتر، مثل 172.'; if (!(kg >= 35 && kg <= 250)) return 'اكتب وزنك بالكيلو، مثل 72.'; if (a.exp == null) return 'تمرنت من قبل؟ اختر إيه أو أول مرة.'; if (!a.goal) return 'اختر هدفك.';
  const q = S.food || (S.food = N.blank()), was = q.goal, own = q.mine; Object.assign(q, { sex: a.sex, kg, cm, age, mine: true }); if (!own || a.goal !== was) { Object.assign(q, { goal: a.goal, pace: 1, adj: 0, ph: null, since: today() }); if (own) q.to = ''; } S.exp = +a.exp; if (!S.bw.length) { S.bw = [{ d: today(), kg }]; save('bw'); } N.remember(q); ab = null; save(); return '';
}
export function weighSheet() {
  const l = S.bw[S.bw.length - 1], v = l ? l.kg : S.food?.mine ? +S.food.kg : ''; sheet('وزن اليوم', `<div class="st big"><label for="wg">كجم، الصباح قبل الأكل</label><div><button data-a="wg" data-v="-0.1" aria-label="أقل">−</button><input id="wg" inputmode="decimal" autocomplete="off" value="${v === '' ? '' : nf(v)}" placeholder="70"><button data-a="wg" data-v="0.1" aria-label="أكثر">+</button></div></div><button class="btn main wide" data-a="wgok">احفظ</button>`);
}

const acts = {
  about: aboutSheet, weigh: weighSheet, ab(v, b) { const [k, x] = v.split('.'); draft()[k] = k === 'exp' ? +x : x; $$('button', b.parentNode).forEach(z => z.setAttribute('aria-pressed', z === b)); },
  abok() { const m = keep(); if (m) return toast(m); closeSheet(); show(); toast('انحفظت، وانحسبت أرقامك.'); },
  wg(v) { const i = $('#wg'), x = parseFloat(digits(i.value)); if (x > 0) i.value = nf(x + +v); }, wgok() { const x = parseFloat(digits($('#wg').value)); if (!(x >= 30 && x <= 300)) return toast('اكتب وزنك بالكيلو، مثل 72.4'); if (farKg(x)) return; setKg(x); closeSheet(); show(); toast('انحفظ وزنك.'); },
  notnow(v) { if (v === 'week') S.wk = Date.now(); else S.hush[v] = Date.now() + ({ about: 30, gap: 4, weigh: 7, backup: 21, cal: 7, days: 42, ram: 3 }[v] || 5) * day; save(); show(); },
  hush(v) { const [id, n] = v.split('.'); S.hush[id] = Date.now() + n * day; save(); show(); }, fit() { fit(); show(); }, unfit() { unfit(); show(); }, phase(v) { phase(v); show(); },
  light() { S.light = { a: Date.now(), z: Date.now() + 7 * day }; save(); closeSheet(); show(); toast('بدأ أسبوعك الخفيف.'); }, lightoff() { S.light = null; save(); closeSheet(); show(); toast('رجع جدولك كامل.'); },
  ram(v) { S.food.ram = +v; save(); show(); toast(N.ramadan().on ? 'تحوّل أكلك لفطور وسحور.' : 'جاهز. أكلك يتحوّل مع أول ليلة برمضان.'); }, fewer(v) { S.prog = +v; S.moved = Date.now(); S.pick = null; S.mins = 0; save(); show(); toast(`صار جدولك ${v} أيام.`); },
  verdict() { S.wk = Date.now(); save(); location.hash = 'progress'; setTimeout(() => $('#verdict')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 520); }, go(v) { location.hash = v; }
};
export function youAct(a, v, b) { if (!(a in acts)) return false; acts[a](v, b); return true; }
export function youInput(e) { const k = e.target.dataset?.ab; if (!k) return false; draft()[k] = digits(e.target.value).slice(0, 6); return true; }
