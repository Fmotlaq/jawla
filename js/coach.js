// What a coach would say today, the weightiest thing first. No screen code: it reads the log, the scale and the plate, and returns words and one action.
import { EX, PROGS } from './data.js';
import * as L from './logic.js';
import * as N from './nutrition.js';
const DAY = 864e5, days = (a, b) => Math.floor((b - a) / DAY), big = x => Math.round(x).toLocaleString('en-US'), one = x => (Math.round(x * 10) / 10).toFixed(1).replace(/\.0$/, ''), ten = x => big(Math.round(x / 10) * 10);
const many = (n, a, b, c, d) => n === 1 ? a : n === 2 ? b : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? c : d}`, DAYS = n => many(n, 'يوم', 'يومين', 'أيام', 'يوم'), WEEKS = n => many(n, 'أسبوع', 'أسبوعين', 'أسابيع', 'أسبوع'), LIFTS = n => many(n, 'تمرين واحد', 'تمرينين', 'تمارين', 'تمرين');

// The person as the training rules need him. His example numbers do not count until he has made them his.
export function person(S) { const q = S.food || {}, own = !!q.mine; return { kg: own ? +q.kg || 0 : 0, cm: own ? +q.cm || 0 : 0, age: own ? +q.age || 0 : 0, sex: q.sex || 'm', exp: S.exp ?? null, cut: own && q.goal === 'cut', u: S.opt?.unit === 'رطل' ? 2.20462 : 1 }; }
export const lightNow = (S, now = Date.now()) => !!S.light && now >= S.light.a && now < S.light.z;
export const ramNow = (S, now = Date.now()) => { if (!S.food?.ram) return false; const r = N.ramadan(now - 12 * 36e5); return r.on && r.y === S.food.ram; };
// Everything the food side knows, worked out once.
export function body(S, now = Date.now()) { const q = S.food; if (!q?.mine) return null; const t = N.target(q); if (t.bad) return null; const x = N.learn(q, S.bw || [], S.eat || {}, now), w = N.weight(S.bw || []); return { q, t, x, r: N.review(q, x), w, rate: x ? x.rate : N.trend(S.bw || [])?.rate ?? null, kg: x ? x.now : w && now - Date.parse(w.d) < 21 * DAY ? w.kg : +q.kg }; }

export function advice(S, now = Date.now(), { synced = false } = {}) {
  const out = [], add = (id, title, why, ...acts) => { if (!(S.hush?.[id] > now)) out.push({ id, title, why, acts }); }, P = PROGS[S.prog]; if (!P) return out;
  const real = S.log, last = real[real.length - 1], q = S.food, b = body(S, now), me = person(S), away = last ? days(last.t0, now) : 0;
  if (!q?.mine || S.exp == null) add('about', 'عرّفنا عليك', `دقيقة وحدة: جسمك وخبرتك وهدفك. منها نحسب ${real.length ? 'أوزان أي تمرين جديد' : 'أوزان البداية'} وسعراتك.`, ['ابدأ', 'about']);
  const c = b?.r?.kind === 'change' ? b.r : null, asked = b?.x?.share >= .5 || S.adh?.v === 2 && now - S.adh.t < 10 * DAY;
  if (c?.fast) add('cal', 'تنزل أسرع من اللازم', `معدلك ${one(-c.rate)} كجم بالأسبوع، وهذا يأخذ من عضلك. نرفع أكلك من ${ten(b.t.k)} إلى ${ten(c.k)} سعرة.`, ['ارفعها', 'fit']);
  const go = b && N.arrive(q, b.kg, b.x, now); if (go?.done && (S.bw || []).length >= 3) add('done', `وصلت هدفك: ${one(+q.to)} كجم`, b.t.goal === 'cut' ? 'الجاي أسبوعين تثبيت يرتاح فيها جسمك ويثبت وزنك، وبعدها زيادة هادية.' : 'ثبّت وزنك الجديد أسبوعين، وبعدها تقرر.', ['ابدأ التثبيت', 'phase', 'keep']);
  if (q?.ph && q.goal === 'keep' && now - Date.parse(q.ph.d) >= 14 * DAY) add('next', 'خلص التثبيت', 'وزنك ثابت من أسبوعين. نبدأ زيادة هادية: سعرات أعلى بشوي عشان الزيادة تروح للعضل قدر الإمكان.', ['ابدأ الزيادة', 'phase', 'bulk'], ['أكمّل تثبيت', 'phase', 'stay']);
  const fell = !lightNow(S, now) && L.tired(real, now, me.cut); if (fell) add('tired', 'خذ أسبوع خفيف', `${LIFTS(fell.length)} نزلت مع بعض، وهذا تعب متراكم مو ضعف. نص الجولات ووزن أخف، وبعد أسبوع ترجع لأوزانك.`, ['ابدأه', 'light']);
  if (last && away >= 5 && away <= 90 && !S.cur) add('gap', `لك ${DAYS(away)} بدون تمرين`, `أصعب شي الرجعة. حصة قصيرة اليوم تكفي${away >= 21 ? '، والأوزان خففناها لك' : ''}.`, ['ابدأ حصة قصيرة', 'short']);
  const r = N.ramadan(now); if (q?.mine && (r.on || r.soon) && q.ram !== r.y) add('ram', r.on ? 'رمضان مبارك' : `رمضان بعد ${DAYS(r.soon)}`, 'نحوّل أكلك لفطور وسحور بنفس السعرات، ويرجع لحاله بعد رمضان. وأفضل وقت لتمرينك بعد الفطور.', [r.on ? 'حوّله' : 'جهّزه', 'ram', r.y]);
  if (c && !c.fast) { const now1 = Math.abs(c.rate) < .06 ? 'وزنك ثابت' : `وزنك ${c.rate < 0 ? 'ينزل' : 'يزيد'} ${one(Math.abs(c.rate))} كجم بالأسبوع`, plan = c.plan ? `والخطة ${one(Math.abs(c.plan)) === '0' ? '0.1' : one(Math.abs(c.plan))}` : 'والخطة تثبيت', new1 = `${c.by < 0 ? 'ننزّل' : 'نرفع'} أكلك من ${ten(b.t.k)} إلى ${ten(c.k)} سعرة`;
    if (asked) add('cal', `جسمك يحرق ${ten(c.keep)} سعرة تقريبًا`, `${now1}، ${plan}. ${new1}.`, ['طبّقها', 'fit']); else add('cal', 'مشيت على أكلك أغلب الأيام؟', `${now1}، ${plan}. إذا كنت ماشي عليه ${new1}.`, ['إيه، عدّلها', 'fit'], ['لا، مو تمام', 'unfit']); }
  if (b?.r?.kind === 'eat') add('eat', 'الخطة صحيحة، بس أكلك غيرها', `متوسط أكلك ${ten(b.r.eaten)} سعرة، والخطة ${ten(b.r.k)}. قرّب منها أسبوعين قبل ما نغيّر الأرقام.`, ['افتح أكلي', 'go', 'food']);
  if (b?.r?.kind === 'floor') add('floor', 'ما ننزّل أكلك أكثر', 'وصلت أقل حد آمن. زد 2,000 خطوة باليوم بدل ما تنقص أكلك.', ['تمام', 'hush', 'floor.21']);
  const avg = L.pace(real, now); if (avg != null && S.prog > 3 && avg < S.prog - 1.1 && avg >= 1 && away < 14 && !(S.moved && now - S.moved < 21 * DAY)) { const to = Math.max(3, Math.min(S.prog - 1, Math.round(avg))); add('days', `جدول ${to} أيام أنسب لك`, `تتمرن ${one(avg)} مرات بالأسبوع فعليًا. بجدول ${to} أيام تمر على كل عضلاتك كل أسبوع، وما يفوتك شي.`, ['حوّلني', 'fewer', to], ['خلّني على جدولي', 'hush', 'days.42']); }
  if (last && days(real[0].t0, now) >= 7 && now - (S.wk || 0) >= 6.5 * DAY && away < 10) add('week', 'تقييم أسبوعك جاهز', 'تمرينك وقوتك ووزنك، وش نغيّر الأسبوع الجاي.', ['شفه', 'verdict']);
  const w = S.bw?.[S.bw.length - 1], idle = w ? days(Date.parse(w.d + 'T12:00'), now) : 99; if (q?.mine && b && b.t.goal !== 'keep' && real.length && idle >= 4) add('weigh', w ? `ما وزنت نفسك من ${DAYS(idle)}` : 'سجّل وزنك', 'وزنتين أو ثلاث بالأسبوع، الصباح قبل الأكل. منها نعرف كم يحرق جسمك فعليًا.', ['سجّل وزنك', 'weigh']);
  if (!synced && real.length >= 12 && now - Math.max(S.saved || 0, real[0].t0) > 35 * DAY) add('backup', 'احفظ نسخة من سجلك', `${many(real.length, 'حصة', 'حصتين', 'حصص', 'حصة')} محفوظة على هذا الجهاز فقط. انسخها والصقها بالملاحظات.`, ['انسخها', 'copy']);
  return out;
}

// The last seven days, judged: 2 right on it, 1 near, 0 needs work, null not enough to say.
export function verdict(S, now = Date.now()) {
  const P = PROGS[S.prog]; if (!P || !S.log.length) return null; const from = now - 7 * DAY, wk = S.log.filter(s => s.t0 > now - 7.6 * DAY).slice(-P.n), young = days(S.log[0].t0, now) < 6, b = body(S, now), rows = [];
  const run = L.streak(S.log, P.n, now), light = wk.some(s => s.l); rows.push({ id: 'gym', t: 'التمرين', v: `${wk.length} من ${P.n}`, s: run >= 2 ? `${WEEKS(run)} ورا بعض بدون انقطاع` : wk.length >= P.n ? 'كل الحصص' : wk.length >= P.n - 1 ? 'حصة وحدة فاتتك' : 'فاتتك أكثر من حصة', ok: young ? null : wk.length >= P.n ? 2 : wk.length >= P.n - 1 ? 1 : 0 });
  const f = L.strength(S.log, now), cut = b?.t.goal === 'cut'; if (f.n >= 2) { const held = f.n - f.down; rows.push({ id: 'force', t: 'القوة', v: f.down > f.n / 2 ? `نزلت بـ ${f.down} من ${LIFTS(f.n)}` : f.up ? `زادت بـ ${f.up} من ${LIFTS(f.n)}` : 'ثابتة', s: light ? 'أسبوع خفيف، ما ينحسب' : cut && f.up < f.n / 2 ? 'ثباتها بالتنشيف ممتاز' : 'آخر خمس أسابيع', ok: light ? null : f.down > f.n / 2 ? 0 : cut ? (held >= f.n * .7 ? 2 : 1) : f.up >= f.n * .5 ? 2 : 1 }); } else rows.push({ id: 'force', t: 'القوة', v: 'قريب', s: 'تبان بعد 3 حصص من نفس التمرين', ok: null });
  if (b) { const r = b.r, plan = b.t.goal === 'keep' ? 'الخطة تثبيت' : `الخطة ${b.t.goal === 'cut' ? 'نزول' : 'زيادة'} ${b.t.goal === 'bulk' ? Math.abs(b.t.perWeek).toFixed(2) : one(Math.abs(b.t.perWeek))}`; rows.push(r ? { id: 'kg', t: 'الوزن', v: Math.abs(r.rate) < .05 ? 'ثابت' : `${r.rate < 0 ? 'نازل' : 'طالع'} ${one(Math.abs(r.rate))} كجم بالأسبوع`, s: plan, ok: r.kind === 'ok' ? 2 : r.kind === 'wait' ? 1 : 0 } : { id: 'kg', t: 'الوزن', v: b.w ? `${one(b.w.kg)} كجم` : 'ما سجّلته', s: 'نحكم عليه بعد أسبوعين إلى ثلاثة من التسجيل', ok: null });
    const e = Object.entries(S.eat || {}).filter(([d, x]) => x.k && Date.parse(d + 'T12:00') > from).map(x => x[1].k); if (e.length >= 3) { const a = e.reduce((x, y) => x + y, 0) / e.length, d = a / b.t.k - 1; rows.push({ id: 'eat', t: 'الأكل', v: `متوسطك ${ten(a)} سعرة`, s: `الخطة ${ten(b.t.k)}، سجّلت ${DAYS(e.length)}`, ok: Math.abs(d) <= .06 ? 2 : Math.abs(d) <= .12 ? 1 : 0 }); } }
  const seen = rows.filter(r => r.ok != null), zero = seen.filter(r => !r.ok).length, state = young || !seen.length ? 'new' : zero ? 'fix' : seen.every(r => r.ok === 2) ? 'top' : 'ok';
  const todo = advice({ ...S, hush: {} }, now).find(a => ['cal', 'done', 'next', 'tired', 'eat', 'floor', 'days'].includes(a.id)), gym = rows[0].ok === 0;
  return { state, title: { new: 'أول أسبوع', fix: 'يحتاج تعديل', top: 'ماشي على الخطة', ok: 'ماشي، وتقدر أحسن' }[state], rows, todo: young ? null : todo, next: young ? 'سجّل كل حصة ووزنك مرتين، والتقييم يجيك بعد أسبوع.' : todo ? '' : gym ? `أهم شي الأسبوع الجاي: ${P.n} حصص، حتى لو قصيرة.` : 'لا تغيّر شي. نفس الخطة أسبوع ثاني.' };
}

// After a session: what goes up next time he meets each exercise.
export function ahead(S, s, now = Date.now()) {
  if (s.l) return []; const me = person(S), out = []; for (const x of s.x) { if (!EX[x.e]) continue; const n = x.s.length, st = L.stepOf(S.log, x.e, EX[x.e].inc * (me.u > 1 ? 2 : 1), S.gear), D = PROGS[s.p]?.days.flatMap(d => d.ex).find(e => (S.swap?.[e.id] || e.id) === x.e), r = L.reps(x.e, D?.lo || 8, D?.hi || 12), g = L.suggest(S.log, x.e, Math.max(n, D?.sets || n), r.lo, r.hi, st, now + 3 * DAY, me), top = Math.max(...x.s.map(k => k[0])); if (g.up && g.w > top) out.push({ id: x.e, from: top, to: g.w, one: g.why === 'ladder' }); }
  return out;
}
