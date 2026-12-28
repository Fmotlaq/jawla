// The food page: numbers in, a weighed menu out, then shopping, cooking and the scale.
import { S, save } from './store.js';
import * as N from './nutrition.js';
import { $, $$, esc, ic, num, nf, cnt, W, digits, today, sheet, closeSheet, toast, chart } from './ui.js';

const q = () => S.food || (S.food = N.blank());
let view = null, stg = null, plan = null, tg = null;
const amount = (id, g) => { const x = N.FOODS[id]; if (x.unit?.[0] === 'مل') return `${num(nf(g))}<u>مل</u>`; if (x.unit) { const n = g / x.g; return `${num(nf(n))}<u>${n === 1 ? x.unit[0] : n <= 10 ? x.unit[2] : x.unit[3]}</u>`; } return `${num(nf(g))}<u>جم</u>`; };
const spoon = n => { const h = Math.round(n * 2) / 2; return h < .5 ? 'أقل من نص ملعقة صغيرة' : h === .5 ? 'نص ملعقة صغيرة' : h === 1 ? 'ملعقة صغيرة' : h === 1.5 ? 'ملعقة صغيرة ونص' : h === 2 ? 'ملعقتين صغيرة' : `${num(h)} ملاعق صغيرة`; };
const extra = (id, g) => { const x = N.FOODS[id]; return x.unit && x.unit[0] !== 'مل' ? `${num(nf(g))} جم` : id === 'banana' ? (['', 'نص حبة', 'حبة وسط', 'حبة ونص', 'حبتين', 'حبتين ونص', '3 حبات'][Math.round(g / 50)] || '') : id === 'oil' ? spoon(g / 4.5) : id === 'honey' ? spoon(g / 7) : ''; };
export function foodPage(v, stage) {
  view = v; stg = stage; stage.unmount(); const p = q(); calc();
  view.innerHTML = `<div class="page"><section class="world fhero w-green"><div class="bar"><span class="brand">الأكل</span></div><div id="fh"></div></section>
   <div class="side"><section class="wrap" style="padding-bottom:12px"><details class="me" ${p.mine ? '' : 'open'}><summary><b id="fm"></b><u>عدّل</u></summary><div class="in">
    <div class="grid3">${[['kg', 'الوزن (كجم)'], ['cm', 'الطول (سم)'], ['age', 'العمر']].map(([k, t]) => `<label class="fld"><span>${t}</span><input id="f-${k}" data-q="${k}" inputmode="decimal" autocomplete="off" value="${esc(p[k])}"></label>`).join('')}</div>
    <div class="grid2" style="margin-top:10px"><label class="fld"><span>الدهون % (اختياري)</span><input id="f-bf" data-q="bf" inputmode="decimal" autocomplete="off" placeholder="—" value="${esc(p.bf)}"></label><label class="fld"><span>الجنس</span><select id="f-sex" data-q="sex"><option value="m" ${p.sex === 'm' ? 'selected' : ''}>ذكر</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>أنثى</option></select></label></div>
    <label class="fld" style="margin-top:10px"><span>خطواتك باليوم تقريبًا</span><select id="f-act" data-q="act">${['أقل من 5,000', 'من 5,000 إلى 8,000', 'من 8,000 إلى 11,000', 'أكثر من 11,000'].map((t, i) => `<option value="${i}" ${+p.act === i ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <div style="margin-top:14px" id="fg"></div></div></details></section>
    <section class="wrap" style="padding-top:10px"><h2>أكل يومك</h2><div id="fn" style="margin:12px 0 4px"></div><div id="fmenu"></div></section>
    <section class="wrap" style="padding-top:4px"><h2>تجهيز الدفعة</h2><div id="fshop"></div></section>
    <section class="wrap" style="padding-top:4px"><h2>المشي</h2><p id="fwalk" style="margin-top:8px"></p></section>
    <section class="wrap" style="padding-top:4px"><h2>وزنك</h2><div id="fbw"></div></section></div></div>`;
  paint();
}
function calc() { tg = N.target(q()); plan = tg.bad ? null : N.build(q(), tg); }
const seg = (a, opts, v) => `<div class="seg" role="group">${opts.map(([k, t]) => `<button data-a="${a}" data-v="${k}" aria-pressed="${String(k) === String(v)}">${t}</button>`).join('')}</div>`;
// Steps still missing from 8,000 a day, at a brisk 110 a minute.
function walk() { const k = [4500, 1500, 0, 0][+q().act], t = Math.round(k / 110 / 5) * 5; $('#fwalk').innerHTML = k ? `هدفك ${num('8,000')} خطوة باليوم. ناقصك تقريبًا ${num(k.toLocaleString('en-US'))}، يعني ${cnt(t, W.min)} مشي سريع. امشها بعد الحديد أو برّا النادي، ويكفيك قبله ${num(5)} دقايق إحماء.` : `خطواتك كافية، ما تحتاج سير بالنادي. يكفيك ${num(5)} دقايق إحماء قبل الحديد.`; }
function paint() {
  const p = q(); calc(); walk(); who();
  $('#fg').innerHTML = `${seg('goal', [['cut', 'تنشيف'], ['keep', 'تثبيت'], ['bulk', 'تضخيم']], p.goal)}${p.goal !== 'keep' ? `<div style="margin-top:8px">${seg('pace', p.goal === 'cut' ? [[0, 'هادي'], [1, 'متوازن'], [2, 'سريع']] : [[0, 'نظيف'], [1, 'متوازن'], [2, 'سريع']], p.pace)}</div>` : ''}<p class="small mute" style="margin-top:10px">${tg.bad ? 'اكتب وزنك وطولك وعمرك عشان نحسب لك.' : tg.why === 'young' ? 'تحت 18 ما نحسب تنشيف. كل كفايتك وتمرّن، ولو تبي تنزل وزن خذ رأي طبيب أو أخصائي تغذية.' : tg.why === 'light' ? 'وزنك أقل من الطبيعي لطولك، والتنشيف ما يناسبك الآن. حسبنا لك سعرات التثبيت.' : tg.why === 'floor' ? 'وقفنا عند أقل حد آمن من السعرات.' : tg.goal === 'cut' ? `المتوقع تنزل ${num(nf(Math.abs(Math.round(tg.perWeek * 10) / 10)))} كجم بالأسبوع تقريبًا.` : tg.goal === 'bulk' ? `المتوقع تزيد ${num((Math.round(tg.perWeek * 100) / 100).toFixed(2))} كجم بالأسبوع تقريبًا.` : `هذي السعرات تثبّت وزنك.`}${p.sex === 'f' && tg.goal === 'cut' ? ' لو أنتِ حامل أو مرضع، التنشيف ما يناسبك إلا بإشراف طبيبتك.' : ''}</p>`;
  if (tg.bad) { $('#fh').innerHTML = `<div class="kcal"><span class="n">—</span><span>سعرة باليوم</span></div>`; ['fn', 'fmenu', 'fshop'].forEach(i => { $('#' + i).innerHTML = ''; }); weigh(); return; }
  const got = plan.reduce((a, m) => { for (const k in a) a[k] += m.s[k]; return a; }, { p: 0, c: 0, f: 0, k: 0 }), W3 = [['p', 'p', 'بروتين', tg.p * 4], ['yellow', 'c', 'كارب', tg.c * 4], ['blue', 'f', 'دهون', tg.f * 9]], mx = Math.max(...W3.map(x => x[3]));
  $('#fh').innerHTML = `<div class="kcal"><span class="n">${tg.k.toLocaleString('en-US')}</span><span>سعرة باليوم</span></div><div class="mbar">${W3.map(([w, k, t, e]) => `<div class="mp ${w === 'p' ? 'p' : 'w-' + w}" style="--h:${Math.round(88 + 44 * e / mx)}px;width:${Math.round(74 + 46 * e / mx)}px">${num(tg[k])}<span>${t}</span></div>`).join('')}</div><p class="when" style="margin-top:12px">بالجرام، كل يوم نفس الأرقام</p>`;
  $('#fn').innerHTML = seg('meals', [[3, '3 وجبات'], [4, '4 وجبات'], [5, '5 وجبات']], p.n);
  $('#fmenu').innerHTML = plan.map((m, i) => `<div class="meal"><div class="hd"><h3>${m.name}</h3><small>${m.when}</small></div>${m.items.map(([id, , g], j) => `<button class="it" data-a="item" data-v="${i}.${j}" aria-label="بدّل ${N.FOODS[id].ar}"><span>${amount(id, g)}</span><span>${N.FOODS[id].ar}<em>${extra(id, g)}</em></span>${ic('swap')}</button>`).join('')}<div class="macs"><span>${num(Math.round(m.s.k).toLocaleString('en-US'))} سعرة</span><span>${num(Math.round(m.s.p))} بروتين</span><span>${num(Math.round(m.s.c))} كارب</span><span>${num(Math.round(m.s.f))} دهون</span></div></div>`).join('') + `<p class="note">مجموع اليوم ${num(Math.round(got.k).toLocaleString('en-US'))} سعرة و${num(Math.round(got.p))} جم بروتين. ${got.k < tg.k * .96 ? `ناقص عن هدفك ${num(Math.round((tg.k - got.k) / 10) * 10)} سعرة، ${p.n < 5 ? 'زد وجبة من فوق.' : 'بدّل صنف بشي أدسم.'}` : 'اضغط أي صنف وبدّله، ونعيد وزن الباقي.'} السلطة والخضار براحتك.</p>`;
  shop(); weigh();
}
function shop() {
  const p = q(), list = N.shopping(plan, p.days), kg = g => g >= 1000 ? `${num((g / 1000).toFixed(1).replace('.0', ''))}<u>كجم</u>` : `${num(Math.ceil(g / 10) * 10)}<u>جم</u>`, boxes = plan.filter((m, i) => i >= plan.length - (p.n === 5 ? 3 : 2) && m.items.some(x => x[1] === 'prot') && m.name !== 'سناك').length * p.days, hasC = list.some(x => x.id === 'chicken');
  $('#fshop').innerHTML = `<label for="f-days" style="display:flex;justify-content:space-between;margin-top:10px"><span>كم يوم تجهّز؟</span><b>${cnt(+p.days, W.day)}</b></label><input class="rng" type="range" id="f-days" data-q="days" min="1" max="7" value="${p.days}">
   ${list.map(x => `<div class="it" style="grid-template-columns:minmax(104px,auto) 1fr"><span>${x.unit && x.unit[0] !== 'مل' ? `${num(Math.ceil(x.g / x.per))}<u>${Math.ceil(x.g / x.per) <= 10 ? x.unit[2] : x.unit[3]}</u>` : x.unit ? `${num((x.g / 1000).toFixed(1))}<u>لتر</u>` : kg(x.g)}</span><span>${x.ar}${x.cooked ? `<em>يطلع ${kg(x.cooked)} مطبوخ</em>` : ''}</span></div>`).join('')}
   <div class="how" style="margin-top:16px"><div><h3>طبخ ${boxes > 2 ? cnt(boxes, ['علبة', 'علبتين', 'علب', 'علبة']) : 'الوجبات'}</h3><ol class="steps">${hasC ? '<li>قطّع الدجاج قطع متساوية وتبّله.</li><li>قلاية هوائية على 180 درجة من 14 إلى 16 دقيقة مع التقليب، لين يستوي من داخل (74 درجة).</li>' : '<li>اطبخ البروتين لين يستوي من داخل.</li>'}<li>زن بعد الطبخ ووزّع على العلب، ودخّلها الثلاجة خلال ساعة.</li><li>${p.days > 3 ? 'خلّ وجبات أول 3 أيام بالثلاجة والباقي بالفريزر، ونزّل علب بكرة للثلاجة من الليل.' : 'خلّها بالثلاجة، وكلها خلال 3 أيام.'}</li><li>سخّنها لين تصير حارة تمام.</li></ol></div></div>`;
}
function weigh() {
  const l = S.bw, tr = N.trend(l), adv = tg && !tg.bad ? N.advise(tg, tr) : 0, last = l[l.length - 1];
  $('#fbw').innerHTML = `<p class="small mute" style="margin:6px 0 12px">زن نفسك الصباح قبل الأكل. الوزن يطلع وينزل كل يوم، والمهم اتجاهه.</p><div style="display:flex;gap:10px"><label class="fld" style="flex:1"><span>وزن اليوم (كجم)</span><input id="f-bw" inputmode="decimal" autocomplete="off" value="${last && last.d === today() ? nf(last.kg) : ''}" placeholder="${last ? nf(last.kg) : '—'}"></label><button class="btn main" data-a="bw" style="min-height:auto;border-radius:16px">سجّل</button></div>
   ${l.length > 1 ? '<svg class="chart" id="bwc" role="img" aria-label="اتجاه وزنك" style="margin-top:18px"></svg>' : ''}
   ${tr ? `<p style="margin-top:12px">اتجاهك ${Math.abs(tr.rate) < .05 ? 'ثابت' : `${tr.rate < 0 ? 'نازل' : 'طالع'} ${num(Math.abs(tr.rate).toFixed(1))} كجم بالأسبوع`}.${adv ? '' : tr.span >= 13 ? ' ماشي على الخطة.' : ''}</p>` : l.length ? '<p class="small mute" style="margin-top:12px">بعد أسبوعين من التسجيل نقول لك هل تعدّل سعراتك.</p>' : ''}
   ${adv ? `<div class="note" style="margin-top:12px;display:grid;gap:12px"><span>${tg.goal === 'cut' ? (adv > 0 ? 'تنزل أسرع من اللازم، وهذا يأخذ من عضلك.' : 'النزول أبطأ من الخطة.') : (adv > 0 ? 'الزيادة أقل من الخطة.' : 'تزيد أسرع من الخطة.')} ${adv > 0 ? 'زد' : 'نقّص'} ${num(Math.abs(adv))} سعرة باليوم.</span><button class="btn main" data-a="adj" data-v="${adv}">طبّقها على أكلي</button></div>` : ''}
   ${last ? `<button class="btn" style="margin-top:12px" data-a="bwdel"><span>احذف آخر وزن (${num(nf(last.kg))})</span></button>` : ''}
   ${+q().adj ? `<button class="btn" style="margin-top:12px" data-a="adj0"><span>ألغِ التعديل (${num((q().adj > 0 ? '+' : '−') + Math.abs(q().adj))})</span></button>` : ''}`;
  if (l.length > 1) { const t = d => { const [y, m, k] = d.split('-').map(Number); return new Date(y, m - 1, k).getTime(); }; chart($('#bwc'), l.slice(-60).map(x => ({ x: t(x.d), y: x.kg, l: x.d.slice(5).split('-').reverse().map(Number).join('/') })), { dots: l.length < 30 }); }
}
const GOAL = { cut: 'تنشيف', keep: 'تثبيت', bulk: 'تضخيم' };
function who() { const p = q(), m = $('#fm'); if (m) m.innerHTML = p.mine ? `${num(esc(p.kg))} كجم، ${num(esc(p.cm))} سم، ${GOAL[p.goal]}` : 'اكتب أرقامك. هذي أرقام مثال'; }
function touch() { q().mine = true; save(); }
export function foodInput(e) {
  const k = e.target.dataset?.q; if (!k) return; const p = q(); let v = e.target.value;
  if (['kg', 'cm', 'age', 'bf'].includes(k)) v = digits(v).slice(0, 6); else if (k === 'act' || k === 'days') v = +v; p[k] = v; if (k !== 'days') touch(); else save();
  if (k === 'days') { shop(); const r = $('#f-days'); r?.focus({ preventScroll: true }); return; } paint();
}
export function foodAct(a, v) {
  const p = q();
  if (a === 'goal') { p.goal = v; p.pace = 1; p.adj = 0; touch(); paint(); } else if (a === 'pace') { p.pace = +v; touch(); paint(); } else if (a === 'meals') { p.n = +v; p.menu = null; save(); paint(); }
  else if (a === 'item') { const [i, j] = v.split('.').map(Number), [id, role] = plan[i].items[j]; sheet(`بدل ${N.FOODS[id].ar}`, `<div>${N.ROLES[role].map(f => `<button class="opt" data-a="take" data-v="${v}.${f}" ${f === id ? 'aria-current="true"' : ''}><span>${N.FOODS[f].ar}</span><span class="mute small">${role === 'fat' || role === 'sweet' || role === 'carb' ? `${num(nf(N.FOODS[f].c))} كارب` : `${num(nf(N.FOODS[f].p))} بروتين`} لكل ${num(100)} جم</span></button>`).join('')}</div>${plan[i].items.length > 1 ? `<button class="btn wide" data-a="dropitem" data-v="${v}">شيله من الوجبة</button>` : ''}`); }
  else if (a === 'take' || a === 'dropitem') { const [i, j, f] = v.split('.'); const m = plan.map(x => [x.name, x.when, x.items.map(k => k.slice())]), old = m[i][2][j][0]; if (a === 'take') { const seat = N.MENU[p.n].flatMap(x => x[2]).find(k => k[0] === f)?.[2]; m[i][2][j] = [f, m[i][2][j][1], seat || guess(f, old, m[i][2][j][2])]; } else m[i][2].splice(j, 1); p.menu = m; save(); closeSheet(); paint(); }
  else if (a === 'bw') { const kg = parseFloat(digits($('#f-bw').value)); if (!(kg >= 30 && kg <= 300)) { toast('اكتب وزنك بالكيلو، مثل 72.4'); return; } S.bw = S.bw.filter(x => x.d !== today()).concat({ d: today(), kg }).sort((x, y) => x.d < y.d ? -1 : 1); save('bw'); if (S.bw.length >= 3 || !p.mine) { p.kg = kg; const f = $('#f-kg'); if (f) f.value = kg; touch(); } paint(); toast('انحفظ وزنك.'); }
  else if (a === 'bwdel') { S.bw = S.bw.slice(0, -1); save('bw'); paint(); toast('انحذف.'); }
  else if (a === 'adj') { p.adj = (+p.adj || 0) + +v; save(); paint(); toast('تعدّلت سعراتك وأوزان أكلك.'); } else if (a === 'adj0') { p.adj = 0; save(); paint(); }
}
// A sensible first amount when one food replaces another: match protein for protein foods, energy otherwise.
function guess(f, old, g) { const a = N.FOODS[old], b = N.FOODS[f]; return a.p > 9 && b.p > 5 ? g * a.p / b.p : g * a.k / b.k; }
