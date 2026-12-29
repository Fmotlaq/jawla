import { EX, PROGS, GROUPS, PICK, REST, CLIPS } from './data.js';
import { S, had, put, save, cloud, synced, backup, restore, canSave } from './store.js';
import * as L from './logic.js';
import * as C from './coach.js';
import * as Y from './you.js';
import { $, $$, esc, ic, num, rich, nf, wt, cnt, many, W, digits, today, ago, mmss, unit, toast, sheet, closeSheet, chart } from './ui.js';
import * as stage from './stage.js';
import { foodPage, foodAct, foodInput } from './food.js';
import { still, wakeAudio, bell as ring, clank, count, buzz, mark, change, grow } from './feel.js';

const view = $('#view'), player = $('#player');
const prog = () => PROGS[S.prog || 5], day = () => prog().days.find(d => d.key === S.pick) || prog().days.find(d => d.key === L.week(S.log, prog().n).next);
// A picture exists for each exercise in its own colour and in the colour of every day that uses it.
const made = new Set(Object.values(PROGS).flatMap(p => p.days.flatMap(d => d.ex.map(e => e.id + d.world))).concat(Object.keys(EX).map(id => id + EX[id].world)));
const tint = (id, w) => made.has(id + w) ? w : EX[id].world;
export const thumb = (id, w) => `img/${id.replace(/_/g, '-')}-${tint(id, w)}.webp`;
const th = (id, w) => `<span class="th w-${tint(id, w)}"><i style="background-image:url(${thumb(id, w)})"></i></span>`;
const range = e => `<span class="n">${e.sets || 0} × ${e.lo}–${e.hi}</span>`;
// The jump of the + button, and what a row says about the weight: his own from last time, or nothing at all.
const stepOf = id => L.stepOf(S.log, id, EX[id].inc * (S.opt.unit === 'رطل' ? 2 : 1));
const past = (id, n, lo, hi) => L.recall(S.log, id, n, lo, hi, stepOf(id));
const mine = e => { const { last } = past(e.id, e.sets, e.lo, e.hi), w = last && L.before(last, [], e.lo, e.hi).w; return w ? `${num(wt(w))} ${unit()}` : EX[e.id].start ? 'وزن جسمك' : ''; };
const giant = t => `<span class="giant" aria-hidden="true">${t}</span>`;
// The day's name is set as large as the screen allows, whatever its length or font.
// Its ink, not its line box, starts just under the top bar, so tall letters never touch the buttons.
const pen = document.createElement('canvas').getContext('2d');
function fitGiant() {
  const g = $('.giant'); if (!g) return; const W0 = g.clientWidth, fam = getComputedStyle(g).fontFamily, at = px => { pen.font = `400 ${px}px ${fam}`; return pen.measureText(g.textContent); };
  let fs = Math.min(300, W0 * .5), m = at(fs); const w = Math.max(m.width, m.actualBoundingBoxLeft + m.actualBoundingBoxRight); if (w > W0 * .92) { fs = Math.floor(fs * W0 * .92 / w); m = at(fs); }
  const f = $('.hero .foot'), room = f ? f.offsetTop + parseFloat(getComputedStyle(f).paddingTop) - (g.offsetTop - (parseFloat(g.style.marginTop) || 0)) - 6 : 1e3, ink = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; if (ink > room && room > 40) { fs = Math.floor(fs * room / ink); m = at(fs); } // on a low screen it stays above the words
  const up = m.actualBoundingBoxAscent - (fs + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2; g.style.setProperty('--fs', fs + 'px'); g.style.marginTop = (Number.isFinite(up) ? Math.round(up) : 0) + 'px';
}
addEventListener('load', () => setTimeout(fitGiant, 700)); document.fonts?.ready.then(fitGiant); document.fonts?.addEventListener?.('loadingdone', fitGiant);
// The same files run inside Claude and on their own address; only sharing, saving and installing differ.
const inClaude = !!window.claude, installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), webkit = apple || (/Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Android/.test(navigator.userAgent));
const volatile = () => inClaude && webkit && !synced(); // Safari forgets a framed page's data when it closes
const share = inClaude ? `<claude-share hidden><button class="icon" aria-label="شارك الموقع">${ic('share')}</button></claude-share>` : `<button class="icon" data-a="share" aria-label="شارك الموقع">${ic('share')}</button>`;
let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (player.hidden && where === 'today' && $('#sheet').hidden) route(); });
const inApp = /Instagram|FBAN|FBAV|Snapchat|musical_ly|TikTok|Twitter|Telegram|WhatsApp|Line\/|; wv\)/i.test(navigator.userAgent) || (/iPhone|iPad/.test(navigator.userAgent) && !/Safari\//.test(navigator.userAgent) && !installed);
const HOME = 'https://fmotlaq.github.io/jawla/'; // the lasting address; the copy inside Claude points there
const install = () => {
  if (inClaude) return `<section class="wrap" style="padding-bottom:0"><div class="note inst"><b>الموقع صار له رابط ثابت</b><p>يحفظ سجلك بجوالك ويشتغل بدون نت.${S.log.length ? ' انسخ سجلك من هنا، واسترجعه هناك من الإعدادات.' : ''}</p><div class="btns"><a class="btn main" href="${HOME}" target="_blank" rel="noopener">افتحه</a>${S.log.length ? '<button class="btn" data-a="copy">انسخ سجلي</button>' : ''}</div></div></section>`;
  if (installed) return '';
  if (inApp) return `<section class="wrap" style="padding-bottom:0"><div class="note inst"><b>افتحه بالمتصفح</b><p>أنت داخل تطبيق ثاني، وسجلك ممكن يضيع. من القائمة فوق اختر «فتح في ${apple ? 'Safari' : 'Chrome'}».</p></div></section>`;
  if (S.opt.noinst || !(ask || apple)) return '';
  return `<section class="wrap" style="padding-bottom:0"><div class="note inst"><b>خلّه تطبيق بجوالك</b><p>يشتغل بدون نت، وسجلك ما يضيع.</p><div class="btns"><button class="btn main" data-a="${ask ? 'install' : 'howinst'}">${ask ? 'ثبّته' : 'كيف؟'}</button><button class="btn" data-a="noinst">مو الآن</button></div></div></section>`;
};
const early = () => inClaude || installed || S.opt.noinst || !(ask || apple || inApp) ? '' : `<button class="lnk" data-a="${inApp ? 'inapp' : ask ? 'install' : 'howinst'}">${inApp ? 'افتحه بالمتصفح أول عشان ينحفظ سجلك' : 'ثبّته كتطبيق أول'}</button>`;
const worldOf = id => { const d = S.prog && day(); return d && d.ex.some(e => (S.swap[e.id] || e.id) === id) ? d.world : EX[id].world; };
const slug = id => 'x-' + id.replace(/_/g, '-');

/* ------------------------------------------------------------- today */
function pageToday() {
  if (!S.prog) return welcome();
  const P = prog(), D = day(), wk = L.week(S.log, P.n), light = C.lightNow(S), full = L.ease(L.planOf(P.n, D.key, S.swap), { settle: L.settling(S.log, P.n, S.exp), light }), opts = L.choices(full); if (!opts.includes(S.mins)) S.mins = 0;
  const plan = L.squeeze(full, S.mins === opts[0] ? 0 : S.mins), sets = plan.reduce((a, e) => a + e.sets, 0), live = S.cur && S.cur.p === P.n;
  const note = live ? `عندك حصة مفتوحة: ${dayName(S.cur)}.` : light ? 'أسبوع خفيف: نص الجولات، ووقّف قبل ما تتعب.' : wk.today && !S.pick ? `خلّصت حصة اليوم. الجاية ${D.ar}.` : wk.rest ? 'اليوم راحة بالجدول، وتقدر تتمرن لو جسمك جاهز.' : wk.last ? `آخر حصة ${dayName(wk.last)}، ${ago(wk.last.t0)}.` : '<button class="lnk" data-a="first">أول مرة بالنادي؟</button>', time = L.minutes(plan);
  view.innerHTML = `<div class="page"><section class="world hero w-${D.world}">${giant(D.ar)}<div class="stagehost" id="st"><div class="noimg" style="background-image:url(${thumb(D.ex[0].id, D.world)})"></div></div>
    <div class="bar"><span class="brand">${ic('plate')}جولة</span>${share}<button class="icon" data-a="opts" aria-label="الإعدادات">${ic('gear')}</button></div>
    <div class="foot"><h1 class="subs">${D.sub.map(x => `<span>${x}</span>`).join('')}</h1>
      ${live ? '<button class="go" data-a="resume">كمّل الحصة</button>' : `<button class="go two" data-a="start"><span>ابدأ الحصة</span><span class="t">${num(time)}دقيقة</span></button>`}<p class="when">${note}</p></div></section>
   <div class="side">${first1()}${Y.tiles()}<section class="week"><div class="hd"><h2>أسبوعك</h2><span class="mute">${wk.done.size === P.n ? 'كمّلت الأسبوع' : `${num(wk.done.size)} من ${num(P.n)}`}</span></div>${bell(P, wk.done, D.key)}</section>
    <section class="wrap" style="padding-top:20px"><div class="hd"><h2>تمارين ${D.ar}</h2><span class="mute" dir="ltr"><bdi>جولات</bdi> × <bdi>عدّات</bdi></span></div>
     <div class="seg" role="group" aria-label="كم وقتك اليوم" style="margin:14px 0 8px">${opts.map((m, i) => `<button data-a="mins" data-v="${i ? m : 0}" aria-pressed="${(S.mins || opts[0]) === m}">${i ? `${num(m)} دقيقة` : 'الحصة كاملة'}</button>`).join('')}</div>
     ${S.mins && S.mins !== opts[0] ? '<p class="small mute">خلّينا الجولات الأهم، وشلنا الباقي.</p>' : ''}
     <div>${plan.map(e => `<a class="row ${e.sets ? '' : 'cut'}" href="#${slug(e.id)}">${th(e.id, D.world)}<span><b>${EX[e.id].ar}</b><span class="en">${EX[e.id].en}</span></span><span class="rt">${range(e)}<small>${e.sets ? mine(e) : ''}</small></span></a>`).join('')}</div>
    </section></div></div>`;
  const hi = {}; plan.forEach(e => { if (e.sets) for (const g in EX[e.id].vol) for (const m in GROUPS[g].hi) hi[m] = Math.max(hi[m] || 0, GROUPS[g].hi[m] * (EX[e.id].vol[g] >= 1 ? 1 : .42)); });
  stage.mount($('#st'), { reveal: first(), world: D.world, hi, spin: true, yaw: /^(pull|post)/.test(D.key) ? 196 : 20, margin: [.02, .02, .115, underFeet()] });
}
// Share of the hero that the numbers and the button take, so the man stands just above them on any screen.
const underFeet = () => { const f = $('.hero .foot'); return Math.min(.62, (f.offsetHeight - parseFloat(getComputedStyle(f).paddingTop) + 18) / $('.hero').clientHeight); };
let opened = 0; const first = () => !opened++; // the lights come up once, when the site opens
const dayName = s => PROGS[s.p]?.days.find(d => d.key === s.d)?.ar || '';
const bell = (P, done, sel, fresh) => `<div class="bell"><span class="col"></span>${P.days.map(d => `<button class="plate w-${d.world} ${done.has(d.key) ? 'done' : ''} ${fresh === d.key ? 'new' : ''}" data-a="pick" data-v="${d.key}" aria-pressed="${d.key === sel}"><span class="dot">${done.has(d.key) ? ic('check') : ''}</span>${d.ar}</button>`).join('')}<span class="end"></span></div>`;

const FIRST = [
  ['العدّة والجولة', 'العدّة حركة كاملة وحدة. الجولة عدّات ورا بعض بدون توقف، وبعدها راحة محسوبة لك.'],
  ['اضبط الجهاز', 'المقعد والمسند لهم دبوس أو ذراع. وزن الجهاز يحدده دبوس الأوزان: كل ما نزل زاد الوزن.'],
  ['اختر وزنك', `كل تمرين له نطاق عدّات، مثل ${num('8–12')}. اختر وزن توقف معه داخل النطاق: آخر عدّتين صعبة، وحركتك نظيفة.`],
  ['متى تزيد', 'خلّك على وزنك، وزد عدّة متى ما قدرت. لما توصل أعلى النطاق بكل الجولات زد الوزن. وطبيعي تقعد أسابيع على نفس الوزن.'],
  ['متى توقّف', 'حرقان العضلة طبيعي. ألم حاد بمفصل لا: وقّف وبدّله من زر «بدّل التمرين». ولو عندك إصابة أو مرض، اسأل طبيبك قبل تبدأ.'],
  ['قبل ما تمشي', 'امسح الجهاز ورجّع الأوزان مكانها.']
];
// One card at a time: storage that does not work, then what the coach finds urgent, then a safe home for the app, then the rest.
const first1 = () => deaf() || (inClaude ? install() + Y.card() : inApp || !S.log.length || Y.canWait() ? install() || Y.card() : Y.card() || install());
const deaf = () => canSave() ? '' : '<section class="wrap" style="padding-bottom:0"><div class="note inst"><b>متصفحك ما يحفظ</b><p>غالبًا أنت بالتصفح الخاص. افتح الموقع بصفحة عادية عشان ينحفظ سجلك.</p></div></section>';
const firstSheet = go => sheet('أول مرة بالنادي', `<div class="how" style="margin:0">${FIRST.map(([a, b]) => `<div><h3>${a}</h3><p>${b}</p></div>`).join('')}</div>${go === true ? '<button class="btn main wide" data-a="start" data-v="go">فهمت، ابدأ الحصة</button>' : ''}`);

// Three short questions: goal, body, days. From them come the programme and the calories.
let ob = 0; const WELCOME = ['blue', 'yellow', 'green'];
function welcome() {
  const w = WELCOME[ob], n = Y.draft().exp === 0 ? 3 : 4;
  const ask = ob === 0 ? `<h1 class="subs ask">وش هدفك؟</h1>${Y.GOALS.map(([k, t]) => `<button class="go" data-a="obgoal" data-v="${k}">${t}</button>`).join('')}<p class="when">جدول جاهز، وأكل محسوب على جسمك.</p><p class="when links">${early()}${inClaude ? '' : '<button class="lnk" data-a="paste">عندي سجل سابق</button>'}</p>`
    : ob === 1 ? `<h1 class="subs ask">عرّفنا عليك</h1><div class="obf">${Y.form()}</div><button class="go" data-a="obme">التالي</button><p class="when links"><button class="lnk" data-a="obgo" data-v="0">رجوع</button><button class="lnk" data-a="obgo" data-v="2">بعدين</button></p>`
      : `<h1 class="subs ask">كم يوم تقدر تتمرن بالأسبوع؟</h1><div class="grid3 days">${[3, 4, 5].map(k => `<button class="go" data-a="setprog" data-v="${k}"><span class="t">${num(k)}أيام</span></button>`).join('')}</div><p class="when">${n === 3 ? 'للبداية 3 أيام تكفيك، وتمر على كل عضلاتك.' : 'لو ما تضمن العدد كل أسبوع، خذ الأقل.'} تقدر تغيّره بأي وقت.</p>`;
  view.innerHTML = `<div class="page"><section class="world hero w-${w} ${ob < 2 ? 'tall' : ''}">${giant('جولة')}<div class="stagehost" id="st"><div class="noimg" style="background-image:url(${thumb('chest_press', 'blue')})"></div></div>
   <div class="bar"><span class="brand">${ic('plate')}جولة</span>${share}</div>
   <div class="foot">${ask}</div></section>
   <div class="side">${inClaude ? install() : ''}<section class="wrap"><h2>كل تمرين قدامك</h2><p style="margin:10px 0 16px">${num(Object.keys(EX).length)} تمرين بمجسّم يتحرك وتلفّه من أي زاوية. العضلة اللي تشتغل حمراء، والجزء اللي يتحرك من الجهاز ملوّن.</p>${['hack_squat', 'pulldown_neutral', 'pec_deck', 'preacher'].map(id => `<a class="row" href="#${slug(id)}">${th(id, EX[id].world)}<span><b>${EX[id].ar}</b><span class="en">${EX[id].en}</span></span>${ic('fwd')}</a>`).join('')}</section></div></div>`;
  stage.mount($('#st'), { reveal: first(), world: w, hi: { chest: 1, upperChest: 1, quads: 1, abs: 1, biceps: 1, sideDelt: 1, lats: 1, glutes: 1, triceps: 1, hams: 1, calves: 1 }, spin: true, margin: [.02, .02, .13, underFeet()] });
}

/* --------------------------------------------------------- exercises */
let group = null;
function pageMoves() {
  view.innerHTML = `<div class="page"><section class="world show w-white" style="height:min(58svh,520px)"><div class="stagehost" id="st"></div><div class="bar"><span class="brand">التمارين</span>${views([['قدّام', 20], ['ورا', 200]], 'margin:0')}</div><div class="cue"><b>${group ? GROUPS[group].ar : 'المس أي عضلة'}</b></div></section>
   <div class="side"><section class="wrap" style="padding-top:16px"><div class="pills" role="group" aria-label="العضلة"><button data-a="grp" data-v="" aria-pressed="${!group}">الكل</button>${Object.keys(GROUPS).map(g => `<button data-a="grp" data-v="${g}" aria-pressed="${g === group}">${GROUPS[g].ar}</button>`).join('')}</div><div id="list"></div></section></div></div>`;
  listMoves(); stage.mount($('#st'), { world: 'white', hi: group ? GROUPS[group].hi : {}, hold: true, free: true, yaw: 22, margin: [.03, .03, .13, .15], onPick: m => { const g = PICK[m]; if (g) setGroup(g === group ? null : g); } });
  if (BEHIND.has(group)) stage.default.yaw(200);
}
const BEHIND = new Set(['back', 'rdelt', 'tri', 'hams', 'glutes', 'calves', 'lowback']);
// Chosen by name, the man turns to show it. Touched on his body, it is already in sight.
function setGroup(g, turn) { if (turn && g) { stage.default.yaw(BEHIND.has(g) ? 200 : 20); $$('#view [data-a=yaw]').forEach(b => b.setAttribute('aria-pressed', false)); } group = g; $$('.pills button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.v || null) === g)); $('.cue b').textContent = g ? GROUPS[g].ar : 'المس أي عضلة'; stage.set({ hi: g ? GROUPS[g].hi : {} }); const b = $(`.pills [data-v="${g || ''}"]`); b?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); listMoves(); }
function listMoves() {
  const ids = Object.keys(EX).filter(id => !group || (EX[id].vol[group] || 0) >= .5).sort((a, b) => group ? EX[b].vol[group] - EX[a].vol[group] : 0);
  $('#list').innerHTML = ids.map(id => `<a class="row" href="#${slug(id)}">${th(id, EX[id].world)}<span><b>${EX[id].ar}</b><span class="en">${EX[id].en}</span></span><span class="rt"><small>${Object.keys(EX[id].vol).filter(g => EX[id].vol[g] >= 1).map(g => GROUPS[g].ar).join('، ')}</small></span></a>`).join('');
}

const cueFor = (id, p) => p === 0 ? `${EX[id].verb} وازفر` : p === 1 ? 'اعصر لحظة' : p === 2 ? 'ارجع ببطء' : p === 3 ? 'تمدّد زين' : '';
const views = (l, st = '') => `<div class="views" role="group" aria-label="زاوية المجسّم"${st ? ` style="${st}"` : ''}>${l.map(([t, y]) => `<button data-a="yaw" data-v="${y}" aria-pressed="false">${t}</button>`).join('')}</div>`;
const tempo = '<span class="tempo" aria-hidden="true"><i></i></span>', pace = el => r => el?.style.setProperty('--k', r.s.toFixed(3));
const FLIP = new Set(['hack_squat', 'leg_press', 'goblet_squat', 'db_rdl']); // these start by going down
const free = id => id.startsWith('db_') || id === 'goblet_squat' || id === 'bb_hip_thrust' || id === 'incline_curl';
const under = new Set(['glutes', 'hams', 'quads']); // these sit under the shorts, where a helping muscle is a deep red, not pink
const keyLine = (id, w) => { const v = EX[id].vol, a = Object.keys(v).filter(g => v[g] >= 1).map(g => GROUPS[g].ar), h = Object.keys(v).filter(g => v[g] < 1), b = h.map(g => GROUPS[g].ar), dk = h.filter(g => under.has(g)).length; return `<div class="key"><span><i></i>${a.join('، ')}</span>${b.length ? `<span class="two${dk ? dk === h.length ? ' dk' : ' mx' : ''}"><i></i>يساعد: ${b.join('، ')}</span>` : ''}${w && !free(id) ? `<span class="mv" style="--mv:${w === 'white' || w === 'yellow' ? '#1b3ea9' : '#f2b61c'}"><i></i>يتحرّك من الجهاز</span>` : ''}</div>`; };
const howTo = id => { const x = EX[id]; return `<div class="how"><div><h3>قبل ما تبدأ</h3><ul>${x.set.map(t => `<li>${t}</li>`).join('')}</ul></div><div><h3>الحركة</h3><ol class="steps" id="go">${x.go.map(t => `<li>${t}</li>`).join('')}</ol></div><div><h3>انتبه من</h3><ul class="no">${x.no.map(t => `<li>${t}</li>`).join('')}</ul></div></div>`; };
// Where this exercise could stand in his programme: the slot it can fill, or the slot it was taken out of.
const seatFor = id => { if (!S.prog) return null; const all = [...new Set(prog().days.flatMap(d => d.ex.map(e => e.id)))], now = k => S.swap[k] || k; return all.some(k => now(k) === id) ? null : all.find(k => k === id) || all.find(k => EX[k].alt.includes(id)) || null; };
const adoptBtn = id => { const k = seatFor(id); return k ? `<button class="btn wide" style="margin-top:18px" data-a="adopt" data-v="${k}|${id}">${ic('swap')}خلّه بجدولي بدل ${EX[S.swap[k] || k].ar}</button>` : ''; };
function pageMove(id) {
  const x = EX[id], w = worldOf(id), h = L.history(S.log, id);
  view.innerHTML = `<div class="page"><section class="world show w-${w}"><div class="stagehost" id="st" role="img" aria-label="مجسّم متحرك لتمرين ${x.ar}، اسحبه عشان تلفّه"><div class="noimg" style="background-image:url(${thumb(id, w)})"></div></div><div class="bar"><button class="icon" data-a="back" aria-label="رجوع">${ic('back')}</button>${views([['قدّام', 12], ['جنب', 88], ['ورا', 168]])}<button class="icon" data-a="play" aria-label="وقّف الحركة أو شغّلها">${ic(still.matches ? 'play' : 'pause')}</button></div><div class="cue"><b id="cue"></b>${tempo}</div></section>
   <div class="side"><section class="wrap"><div class="title"><h1>${x.ar}</h1><span class="en">${x.en}</span></div>${keyLine(id, w)}${adoptBtn(id)}${howTo(id)}
    ${CLIPS[id] ? `<div class="box"><a class="btn wide" href="https://www.youtube.com/watch?v=${CLIPS[id][0]}" target="_blank" rel="noopener">${ic('play')}شاهد مدرّب يشرحه</a><p class="small mute" style="text-align:center;margin-top:6px">يوتيوب بالإنجليزي، قناة <span class="en">${CLIPS[id][1]}</span></p></div>` : ''}
    <div class="box"><h3>لو الجهاز مشغول أو مو موجود</h3>${x.alt.map(a => `<a class="row" href="#${slug(a)}">${th(a, EX[a].world)}<span><b>${EX[a].ar}</b><span class="en">${EX[a].en}</span></span>${ic('fwd')}</a>`).join('')}</div>
    ${h.length ? `<div class="box"><h3>سجلك</h3>${h.length > 1 ? `<svg class="chart" id="hx" role="img" aria-label="تطوّر قوتك بالتمرين"></svg><p class="small mute">${L.gauge(h).reps ? 'أكثر عدّات سوّيتها بجولة.' : 'أقصى وزن متوقع لعدّة وحدة، محسوب من جولاتك.'}</p>` : ''}${h.slice(-4).reverse().map(k => `<div class="opt"><span class="mute">${ago(k.t)}</span><span class="sets">${k.s.map(q => `<span>${dose(q)}</span>`).join('')}</span></div>`).join('')}</div>` : ''}</section></div></div>`;
  const H = $('.show').clientHeight || 500, go = $$('#go li'), flip = FLIP.has(id) ? 1 : 0;
  stage.mount($('#st'), { move: id, world: w, margin: [.05, .05, Math.min(.2, 66 / H), Math.min(.26, 92 / H)], onTap: () => A.play(null, $('[data-a=play]')), onTick: pace($('.tempo i')),
    onPhase: p => { const c = $('#cue'); if (c) c.textContent = cueFor(id, p); if (p < 0) return; go[0]?.parentNode.classList.add('live'); go.forEach((l, i) => l.classList.toggle('now', i === (p < 2 ? 0 : 1) ^ flip)); } });
  if (h.length > 1) { const g = L.gauge(h); chart($('#hx'), h.slice(-20).map(k => ({ x: k.t, y: g.of(k.s), l: ago(k.t) })), g.reps ? { fmt: Math.round } : {}); }
}

/* ---------------------------------------------------------- progress */
let lift = null; const half = x => nf(Math.round(x * 2) / 2);
function pageProgress() {
  const P = prog(), pv = L.planVolume(P.n), wk = S.log.filter(s => Date.now() - s.t0 < 7 * 864e5), v = L.volume(wk), any = wk.length > 0, hi = {}, mx = Math.max(...Object.values(pv));
  for (const g in GROUPS) { const r = any ? Math.min(1, (v[g] || 0) / (pv[g] || 1)) : (pv[g] || 0) / mx; if (r > 0) for (const m in GROUPS[g].hi) hi[m] = Math.max(hi[m] || 0, (.40 + .6 * r) * (GROUPS[g].hi[m] > .7 ? 1 : .4)); }
  const ids = [...new Set(S.log.flatMap(s => s.x.map(x => x.e)))].filter(id => EX[id]); if (!ids.includes(lift)) lift = ids[ids.length - 1] || null;
  const h = lift ? L.history(S.log, lift) : [], g = L.gauge(h), t = S.log.length, mins = S.log.reduce((a, s) => a + (s.t1 - s.t0) / 6e4, 0);
  view.innerHTML = `<div class="page"><section class="world show w-black" style="height:min(60svh,540px)"><div class="stagehost" id="st"></div><div class="bar"><span class="brand">تقدّمي</span>${share}<button class="icon" data-a="opts" aria-label="الإعدادات">${ic('gear')}</button></div><div class="cue"><b>${any ? 'شغل عضلاتك آخر 7 أيام' : 'توزيع جدولك بالأسبوع'}</b></div></section>
   <div class="side"><section class="wrap">${Y.verdictBox()}${any ? '' : '<p class="small mute" style="margin-bottom:14px">ابدأ أول حصة، وتمتلي عضلات المجسّم بالمنجز.</p>'}
     <details class="fold" ${t ? '' : 'open'}><summary><h2>${any ? 'جولات كل عضلة هذا الأسبوع' : 'جولات كل عضلة بالأسبوع'}</h2>${ic('fwd')}</summary><div class="vol">${Object.keys(GROUPS).filter(g => pv[g]).map(g => `<div><span>${GROUPS[g].ar}</span>${num(any ? `${half(v[g] || 0)}<small> / ${half(pv[g])}</small>` : half(pv[g]))}<span class="tr"><i style="width:${any ? Math.min(100, (v[g] || 0) / pv[g] * 100) : pv[g] / mx * 100}%"></i></span></div>`).join('')}</div></details>
     ${t ? `<div class="box"><h2>من أول ما بدأت</h2><div class="stat" style="margin-top:12px"><div>${num(t)}${many(t, W.ses)}</div><div>${num(nf(mins / 60))}ساعة تمرين</div><div>${num(nf(S.log.reduce((a, s) => a + L.load(s), 0) / 1000))}${S.opt.unit === 'رطل' ? 'ألف رطل' : 'طن مرفوع'}</div></div></div>` : ''}
     ${lift ? `<div class="box"><h2>قوتك بكل تمرين</h2><div class="pills" style="margin-top:10px">${ids.map(id => `<button data-a="lift" data-v="${id}" aria-pressed="${id === lift}">${EX[id].ar}</button>`).join('')}</div>${h.length > 1 ? '<svg class="chart" id="hx" role="img" aria-label="تطوّر قوتك" style="margin-top:12px"></svg>' : `<div class="stat" style="margin-top:16px"><div>${num(half(g.of(h[0].s)))}${g.reps ? 'عدّة' : unit()}</div></div>`}<p class="small mute" style="margin-top:6px">${g.reps ? 'أكثر عدّات سوّيتها بجولة.' : `أقصى وزن متوقع لعدّة وحدة (${unit()}).`}${h.length > 1 ? '' : ' الرسم يبدأ من حصتك الثانية.'}</p></div>` : ''}
     ${t ? `<div class="box"><h2>حصصك</h2>${S.log.slice(-30).reverse().map(s => { const d = PROGS[s.p]?.days.find(k => k.key === s.d); return `<button class="opt" data-a="sess" data-v="${esc(s.id)}"><span style="display:flex;gap:12px;align-items:center"><span class="day w-${d?.world || 'black'}"></span><b>${d?.ar || ''}</b></span><span class="mute">${cnt(s.x.reduce((a, x) => a + x.s.length, 0), W.set)}، ${ago(s.t0)}</span></button>`; }).join('')}</div>` : ''}</section></div></div>`;
  if (t && Date.now() - (S.wk || 0) > 6.5 * 864e5) { S.wk = Date.now(); put(); }
  stage.mount($('#st'), { world: 'black', hi, spin: true, yaw: 20, margin: [.03, .03, .12, .15] });
  $('.pills [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  if (h.length > 1) chart($('#hx'), h.slice(-24).map(k => ({ x: k.t, y: g.of(k.s), l: ago(k.t) })), g.reps ? { fmt: Math.round } : {});
}
function sessionSheet(id) {
  const s = S.log.find(x => x.id === id); if (!s) return;
  sheet(`${dayName(s)}، ${ago(s.t0)}`, `<p class="mute">${cnt(Math.max(1, Math.round((s.t1 - s.t0) / 6e4)), W.min)}. اضغط أي رقم وعدّله.</p><div>${s.x.map((x, i) => `<div class="opt"><span>${EX[x.e]?.ar || ''}</span><span class="sets" style="justify-content:flex-end">${x.s.map((q, j) => `<button data-a="fix" data-v="${esc(id)}|${i}|${j}">${dose(q)}</button>`).join('')}</span></div>`).join('')}</div><button class="btn" data-a="delsess" data-v="${esc(id)}">احذف الحصة</button>`);
}
function fixSheet(v) {
  const [id, i, j] = v.split('|'), x = S.log.find(k => k.id === id)?.x[i], q = x?.s[j]; if (!q) return;
  sheet(EX[x.e]?.ar || 'تعديل', `<div class="grid2"><label class="fld"><span>الوزن (${unit()})</span><input id="fx-w" inputmode="decimal" autocomplete="off" value="${wt(q[0])}"></label><label class="fld"><span>العدّات</span><input id="fx-r" inputmode="numeric" autocomplete="off" value="${q[1]}"></label></div><button class="btn main wide" data-a="fixok" data-v="${esc(v)}">احفظ</button><button class="btn wide" data-a="fixdel" data-v="${esc(v)}">احذف الجولة</button>`);
}
function fixDone(v, del) {
  const [id, i, j] = v.split('|'), s = S.log.find(k => k.id === id), x = s?.x[i]; if (!x) return closeSheet();
  if (del) { x.s.splice(j, 1); if (!x.s.length) s.x.splice(i, 1); } else { const r = Math.round(clean($('#fx-r').value)), w = clean($('#fx-w').value); if (!r) { toast('اكتب كم عدّة سوّيت.'); return; } if (slip(w, r, x.s.filter((q, i) => i !== +j), 15)) return; x.s[j] = [w, r]; }
  if (!s.x.length) { S.log = S.log.filter(k => k !== s); S.dead[id] = Date.now(); } s.u = Date.now(); save(id); closeSheet(); route(true); if (s.x.length) sessionSheet(id);
}

/* ------------------------------------------------------------ player */
let tick = 0, wl = null, shown = '', fresh = -1; // fresh: the set that was just written down
const cx = () => S.cur.x[S.cur.i];
function startSession() {
  const D = day(), light = C.lightNow(S), full = L.ease(L.planOf(prog().n, D.key, S.swap), { settle: L.settling(S.log, prog().n, S.exp), light }), plan = L.squeeze(full, S.mins && S.mins < L.minutes(full) ? S.mins : 0).filter(e => e.sets);
  S.cur = { t0: Date.now(), p: prog().n, d: D.key, w: D.world, ...(light ? { l: 1 } : {}), i: 0, x: plan.map(e => ({ e: e.id, n: e.sets, lo: e.lo, hi: e.hi, s: [] })), rest: null, edit: null, in: null }; S.pick = null; S.mins = 0; put(); plan.forEach(e => { new Image().src = thumb(e.id, D.world); }); location.hash = 'session';
}
function openPlayer() {
  const c = S.cur; player.hidden = false; document.body.classList.add('lifting'); document.body.style.overflow = 'hidden'; shown = ''; fresh = -1; if (!c.x[c.i]) c.i = 0;
  player.innerHTML = `<section class="world pstage w-${c.w}"><i class="shade"></i><div class="stagehost" id="pst"><div class="noimg"></div></div><div class="bar"><button class="icon" data-a="leave" aria-label="اطلع من الحصة">${ic('x')}</button><button class="name" data-a="all" aria-label="تمارين ${dayName(c)}">${dayName(c)}<span class="n" id="nx"></span></button><span class="chip" aria-label="وقت الحصة"><span class="n" id="clk"></span></span></div><div class="prog" id="prg"></div><div class="count" aria-hidden="true"><span class="n" id="rt"></span></div><div class="cue"><b id="pcue"></b>${tempo}</div></section><section class="panel w-${c.w}" id="pnl"></section>`;
  drawPlayer(); clearInterval(tick); tick = setInterval(beat, 250); beat(); try { navigator.wakeLock?.request('screen').then(x => { wl = x; }, () => {}); } catch {}
}
const nextOpen = () => { const c = S.cur; for (let k = 0; k < c.x.length; k++) { const j = (c.i + k) % c.x.length; if (c.x[j].s.length < c.x[j].n) return j; } return -1; };
const dose = ([a, b]) => num(a ? `${wt(a)} × ${b}` : `× ${b}`);
// One slot for each set. Grey: what he did last time. Coloured: done now, and a tap corrects it.
const slots = (c, x, k, last) => `<div class="slots low" role="group" aria-label="الجولات">${Array.from({ length: Math.max(x.n, x.s.length, k + 1) }, (_, q) => x.s[q] ? `<button class="slot done w-${c.w} ${c.edit === q ? 'now' : ''} ${q === fresh ? 'pop' : ''}" data-a="edit" data-v="${q}" aria-label="عدّل الجولة ${q + 1}">${dose(x.s[q])}</button>` : `<span class="slot ${q === k ? 'now' : ''}">${last?.[q] ? dose(last[q]) : num(q + 1)}</span>`).join('')}</div>`;
const foot = `<div class="pfoot"><button data-a="busy">${ic('swap')}بدّل التمرين</button><button data-a="how">شرح التمرين</button></div>`;
// The exercise he is at: what he did last time, and what stands in the boxes before he touches them.
const coming = (c, x) => { const m = past(x.e, x.n, x.lo, x.hi); return { m, b: L.before(m.last, x.s, x.lo, x.hi, c.l) }; };
// After a set that missed the range it says which way to move, never how much: he can see the plates. That is for the first day, while he finds his weight.
// Later it speaks only when the miss is large, and not if he did the same last time.
const missed = (c, x) => {
  const i = x.s.length - 1, p = x.s[i]; if (!p || c.l) return ''; const { last } = past(x.e, x.n, x.lo, x.hi), prev = last?.[Math.min(i, last.length - 1)], k = L.off(p, x.lo, x.hi, i, !!last), bodily = EX[x.e].start && !p[0];
  if (!k || (prev && L.off(prev, x.lo, x.hi, i, true) === k)) return ''; return k > 0 ? bodily ? 'كانت سهلة عليك. امسك وزن إضافي.' : 'كانت خفيفة عليك. زد الوزن.' : bodily ? '' : 'كانت ثقيلة عليك. خفف الوزن.';
};
const LASTONE = () => `آخر جولة: كمّل لين ما يبقى لك إلا ${L.settling(S.log, prog().n, S.exp) ? 'عدّتين' : 'عدّة وحدة'}.`;
const after = (c, x) => [missed(c, x), x.s.length === x.n - 1 && !c.l ? LASTONE() : ''].filter(Boolean).join(' ');
const was = m => m.last ? `آخر مرة، ${ago(m.t)}.` : '';
const opening = (m, x, E) => !m.last ? E.start || `اختر وزن تقدر عليه من ${num(x.lo)} إلى ${cnt(x.hi, W.rep)}، وآخر عدّتين صعبة.` : m.away ? 'رجعت بعد انقطاع. ابدأ أخف من آخر مرة.'
  : m.top ? `وصلت ${num(x.hi)} بكل الجولات آخر مرة. ${m.top > 0 ? 'زد الوزن لو حبيت، وطبيعي تنزل عدّاتك.' : 'الوزن الجاي بعيد، فزد عدّات أول.'}` : `${was(m)}${m.n < 3 ? ' نفس الوزن، وزد عدّة لو قدرت.' : ''}`;
// Resting: the lights go down and the man waits. A new exercise stays half lit, so its machine can be seen on the way to it.
const lights = () => { const { rest } = S.cur, next = !!rest && !cx().s.length, st = $('.pstage', player); st.classList.toggle('dim', !!rest); st.classList.toggle('next', next); return { light: rest ? next ? .74 : .17 : 1, park: !!rest && !next }; };
function drawPlayer() {
  const c = S.cur, x = cx(), E = EX[x.e], k = c.edit ?? x.s.length, mood = lights(); $('#nx').textContent = `${c.i + 1}/${c.x.length}`;
  $('#prg').innerHTML = c.x.map((y, j) => `<button data-a="jump" data-v="${j}" ${j === c.i ? 'aria-current="true"' : ''} aria-label="${EX[y.e].ar}">${Array.from({ length: y.n }, (_, q) => `<i class="${q < y.s.length ? 'f' : ''}"></i>`).join('')}</button>`).join('');
  if (shown !== x.e) { shown = x.e; const el = $('#pst'), H = el.clientHeight || 440; $('.noimg', el).style.backgroundImage = `url(${thumb(x.e, c.w)})`;
    stage.mount(el, { move: x.e, world: c.w, free: true, margin: [.04, .04, Math.min(.30, 90 / H), Math.min(.28, ($('.pstage .cue').offsetHeight || 22) / H + .02)], loose: 1.3, ...mood, onTap: () => stage.default.toggle(), onTick: pace($('.pstage .tempo i')), onPhase: p => { const q = $('#pcue'); if (q) q.textContent = cueFor(x.e, p); } });
  } else stage.set(mood);
  tintBar(); if (c.rest && c.edit == null) return drawRest();
  const { m, b } = coming(c, x), was0 = c.edit != null ? x.s[k] : [b.w, b.r];
  if (!c.in || c.in.k !== `${c.i}.${k}`) c.in = { k: `${c.i}.${k}`, w: was0[0], r: was0[1], w0: was0[0], r0: was0[1] };
  const tip = c.edit != null ? '' : c.l ? `أسبوع خفيف: ${m.last ? 'نفس وزنك' : 'وزن مريح'}، ووقّف وباقي لك ${num(3)} أو ${num(4)} عدّات.` : x.s.length ? after(c, x) || was(m) : opening(m, x, E);
  const big = E.kind === 'c' && !x.s.length && c.edit == null && c.x.slice(0, c.i).every(y => EX[y.e].kind !== 'c' || !Object.keys(EX[y.e].vol).some(g => E.vol[g] >= 1 && EX[y.e].vol[g] >= .5)), q = S.opt.unit === 'رطل' ? 5 : 2.5, part = k => num(nf(Math.round(c.in.w * k / q) * q));
  const warm = !big ? '' : c.in.w > 0 ? `إحماء: ${part(.5)} ${unit()} × ${num(8)}، ثم ${part(.75)} × ${num(4)}.` : `إحماء قبلها: جولة بنص الوزن × ${num(8)}.`;
  $('#pnl').innerHTML = `<header class="pn"><b>${E.ar}</b><span class="en">${E.en}</span></header>
   ${tip || warm ? `<div>${tip ? `<p class="tip">${tip}</p>` : ''}${warm ? `<p class="tip">${warm}</p>` : ''}</div>` : ''}${slots(c, x, k, m.last)}
   <div class="steps2">${[['w', E.each ? `وزن الدمبل (${unit()})` : E.start ? `وزن إضافي (${unit()})` : `الوزن (${unit()})`, c.in.w], ['r', `العدّات ${num(`${x.lo}–${x.hi}`)}${E.side ? ' لكل يد' : ''}`, c.in.r]].map(([f, t, v]) => `<div class="st"><label for="in-${f}">${t}</label><div><button data-a="dec" data-v="${f}" aria-label="أقل">−</button><input id="in-${f}" data-f="${f}" inputmode="${f === 'r' ? 'numeric' : 'decimal'}" autocomplete="off" value="${v == null ? '' : wt(v)}" placeholder="${f === 'r' ? '' : E.start ? 0 : 'كم؟'}"><button data-a="inc" data-v="${f}" aria-label="أكثر">+</button></div></div>`).join('')}</div>
   <button class="setok" data-a="done">${ic('check')}<span>${c.edit != null ? `احفظ الجولة ${num(k + 1)}` : k >= x.n ? 'سجّل جولة إضافية' : `تمّت الجولة ${num(k + 1)} من ${num(x.n)}`}</span></button>
   ${c.edit != null ? `<div class="pfoot"><button data-a="delset">${ic('x')}احذف الجولة</button><button data-a="noedit">إلغاء</button></div>` : foot}`; $$('.st input', player).forEach(snug);
}
// A long weight like 142.5 gets smaller figures instead of being cut.
const snug = i => { if (!i) return; i.style.fontSize = ''; const n = [...i.value].reduce((a, c) => a + (c === '.' ? .23 : .46), 0), room = (i.clientWidth - 4 - 2 * i.value.length) / n; if (n && room < parseFloat(getComputedStyle(i).fontSize)) i.style.fontSize = room.toFixed(1) + 'px'; };
const aim = (w, x) => w > 0 ? num(`${wt(w)} × ${x.lo}–${x.hi}`) : `${num(`${x.lo}–${x.hi}`)} ${many(x.hi, W.rep)}`;
function drawRest() {
  const c = S.cur, x = cx(), E = EX[x.e], next = !x.s.length, { m, b } = coming(c, x), k = x.s.length, over = k >= x.n;
  $('#pnl').innerHTML = `<i class="drain w-${c.w}" id="rg"></i>${over ? `<header class="pn"><span class="mute">كمّلت جولاته. اضغط أي جولة وعدّلها</span><b>${E.ar}</b><span class="en">${E.en}</span></header>${slots(c, x, -1)}` : next ? `<header class="pn"><span class="mute">راحة، والتمرين الجاي</span><b>${E.ar}</b><span class="en">${E.en}</span></header><p class="then">${aim(b.w, x)}</p><ul>${E.set.map(t => `<li>${t}</li>`).join('')}</ul>`
    : `<header class="pn"><span class="mute">الجولة ${num(k + 1)} من ${num(Math.max(x.n, k + 1))}</span><p class="then">${c.l && b.w > 0 ? dose([b.w, b.r]) : aim(missed(c, x) ? 0 : b.w, x)}</p><span>${after(c, x)}</span></header>${slots(c, x, -1, m.last)}`}
   <div class="btns ${next ? 'low' : ''}"><button class="btn" data-a="more" aria-label="زد الراحة 15 ثانية">${num('+15')}</button>${over ? '<button class="btn main" data-a="onward">كمّل حصتك</button>' : '<button class="btn main" data-a="skip">ابدأ الآن</button>'}</div>${foot}`; fresh = -1; beat();
}
function beat() {
  const c = S.cur; if (!c || player.hidden) return; const k = $('#clk'); if (k) k.textContent = mmss((Date.now() - c.t0) / 1000);
  if (!c.rest) return; const left = (c.rest.end - Date.now()) / 1000, rt = $('#rt');
  if (left <= 0) { c.rest = null; put(); ring(); buzz([180, 90, 180]); if (c.edit != null) { stage.set(lights()); return tintBar(); } drawPlayer(); stage.flash(); const p = $('#pnl'); p.classList.remove('hit'); void p.offsetWidth; p.classList.add('hit'); return; }
  const s = Math.ceil(left); if (s <= 3 && rt?.dataset.s !== String(s)) { rt.dataset.s = s; count(); if (!still.matches) rt.animate([{ transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  if (rt) { rt.textContent = mmss(s); $('#rg')?.style.setProperty('--k', Math.min(1, left / c.rest.dur)); }
}
let bare = null; // the exercise he confirmed doing without any weight; whoever logged it that way last time is not asked again
let quiet = 0; // a double tap on «done» must not press what appears under the finger
const clean = v => { const n = parseFloat(digits(v)); return Number.isFinite(n) ? Math.min(n, 999) : 0; };
// A number far from what he does is nearly always a slip of the thumb, like 525 for 52.5. It would spoil his records, so it asks once.
let sure = '';
function slip(w, r, near, hi) {
  const l = near.map(q => q[0]).filter(x => x > 0), odd = l.length && w > 0 && (w > Math.max(...l) * 1.8 + 5 || w < Math.min(...l) * .3) ? `${wt(w)} ${unit()}` : r > Math.max(45, hi * 2.5) ? `${r} عدّة` : '', k = `${w}.${r}`;
  if (!odd || sure === k) { sure = ''; return false; } sure = k; toast(`${odd}؟ راجع الرقم. لو صحيح اضغط مرة ثانية.`); return true;
}
function finishSet() {
  const c = S.cur, x = cx(), w = clean($('#in-w').value), r = Math.round(clean($('#in-r').value)); if (!r) { toast('اكتب كم عدّة سوّيت.'); $('#in-r').focus(); return; }
  if (!w && !EX[x.e].start && bare !== x.e && past(x.e, x.n, x.lo, x.hi).last?.[0][0] !== 0) { bare = x.e; toast('اكتب الوزن. ولو بدون وزن اضغط مرة ثانية.'); $('#in-w').focus(); return; }
  if (slip(w, r, x.s.filter((q, i) => i !== c.edit).concat(past(x.e, x.n, x.lo, x.hi).last || []), x.hi)) return;
  if (c.edit != null) { x.s[c.edit] = [w, r]; return A.noedit(); }
  quiet = Date.now() + 320; clank(); buzz(18); x.s.push([w, r]); fresh = x.s.length - 1; c.in = null; c.last = Date.now(); const j = nextOpen(); if (j < 0) { put(); return finish(); }
  const dur = Math.round(REST[EX[x.e].kind] * (S.opt.rest || 1)); c.i = j; c.rest = { end: Date.now() + dur * 1000, dur }; put(); drawPlayer();
}
function tidy() { // a session forgotten open is saved as it stands
  const c = S.cur; if (c?.in && !('w0' in c.in)) c.in = null; if (!c || Date.now() - (c.last || c.t0) < 5 * 36e5) return; const x = c.x.filter(y => y.s.length).map(y => ({ e: y.e, s: y.s })); S.cur = null;
  if (x.length) { const s = { id: 's' + c.t0, t0: c.t0, t1: c.last || c.t0 + 36e5, p: c.p, d: c.d, x, ...(c.l ? { l: 1 } : {}), u: Date.now() }; S.log.push(s); S.log.sort((a, b) => a.t0 - b.t0); save(s.id); } else put();
}
function shutPlayer() { clearInterval(tick); wl?.release?.().catch?.(() => {}); wl = null; player.hidden = true; player.innerHTML = ''; document.body.classList.remove('lifting'); document.body.style.overflow = ''; }
function closePlayer() { if (location.hash === '#session') location.replace('#today'); else { shutPlayer(); route(); } }
// Numbers climb to their value while the plate slides onto the bar.
function climb(root) { if (still.matches) return; $$('[data-up]', root).forEach(e => { const to = +e.dataset.up, t0 = performance.now() + 420; e.textContent = 0; const f = t => { if (!e.isConnected) return; const k = Math.max(0, Math.min(1, (t - t0) / 1100)); e.textContent = nf(k < 1 ? Math.round(to * (1 - (1 - k) ** 3)) : to); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }); setTimeout(() => { clank(1.2); buzz(30); }, 900); }
function finish() {
  const c = S.cur, x = c.x.filter(y => y.s.length).map(y => ({ e: y.e, s: y.s })); clearInterval(tick); S.cur = null;
  if (!x.length) { put(); closePlayer(); return; }
  const s = { id: 's' + c.t0, t0: c.t0, t1: Date.now(), p: c.p, d: c.d, x, ...(c.l ? { l: 1 } : {}), u: Date.now() }; S.log.push(s); S.log.sort((a, b) => a.t0 - b.t0); save(s.id);
  const P = PROGS[c.p], wk = L.week(S.log, c.p), pr = L.records(S.log, s), sets = x.reduce((a, y) => a + y.s.length, 0), mins = Math.max(1, Math.round((s.t1 - s.t0) / 6e4)); stage.unmount();
  const hi = {}; x.forEach(y => { for (const g in EX[y.e].vol) for (const m in GROUPS[g].hi) hi[m] = Math.max(hi[m] || 0, GROUPS[g].hi[m] * (EX[y.e].vol[g] >= 1 ? 1 : .42)); });
  const legs = /^legs/.test(c.d); // he turns to show what he trained: his back, or the whole of him on a leg day
  player.innerHTML = `<section class="world fin w-${c.w}"><h1>${wk.full ? 'كمّلت الأسبوع' : 'كفو عليك'}</h1><p class="when">${wk.full ? 'كل الأوزان على البار.' : `ركّبت وزن ${dayName(s)} على البار.`}</p>${bell(P, wk.done, null, c.d)}
    <div class="facts">${[[mins, many(mins, W.min)], [sets, many(sets, W.set)], [Math.round(L.load(s)), `${unit()} مرفوعة`]].filter(f => f[0]).map(([n, t]) => `<div><span class="n" data-up="${n}">${nf(n)}</span>${t}</div>`).join('')}</div>
    <div class="finman ${legs ? 'whole' : ''}"><div class="stagehost" id="fst"></div></div>
    ${pr.length ? `<div class="prs"><h2>أرقام جديدة</h2>${pr.slice(0, 4).map(id => { const old = L.history(S.log, id).slice(0, -1).flatMap(k => k.s); return `<div class="opt"><span>${EX[id].ar}</span><span>${dose(L.topSet(x.find(y => y.e === id).s))}<small>بدل ${dose(L.topSet(old))}</small></span></div>`; }).join('')}</div>` : ''}
    ${volatile() ? '<div class="prs"><p style="font-size:16px;line-height:1.6">متصفحك يمسح سجلك إذا انقفل. انسخه الآن والصقه بالملاحظات، وترجعه من الإعدادات.</p><button class="btn wide" data-a="copy" style="margin-top:10px">انسخ سجلي</button></div>' : ''}
    <div class="finend"><button class="go" data-a="closefin">تم</button></div></section>`; climb(player); stage.mount($('#fst'), { win: true, reveal: true, world: c.w, hi, yaw: /^(pull|post)/.test(c.d) ? 180 : 0, hold: true, frame: legs ? [-.02, 1.86] : [.80, 1.86], margin: [.02, .02, .03, legs ? .02 : .0] }); $$('.fin .plate').forEach(b => { b.disabled = true; });
}

/* ----------------------------------------------------------- dialogs */
const seg = (a, opts, v) => `<div class="seg" role="group">${opts.map(([k, t]) => `<button data-a="${a}" data-v="${k}" aria-pressed="${String(k) === String(v)}">${t}</button>`).join('')}</div>`;
let dl = null;
function options() {
  sheet('الإعدادات', `<div><h3>جدولك</h3>${seg('setprog', [[3, '3 أيام'], [4, '4 أيام'], [5, '5 أيام']], S.prog)}<p class="small mute" style="margin-top:6px">${{ 3: 'الجسم كامل كل حصة. يناسب البداية والأسبوع المزحوم.', 4: 'أمامي وخلفي: كل عضلة مرتين بالأسبوع.', 5: 'دفع، سحب، سفلي، علوي، سفلي.' }[S.prog]}</p></div>
   <button class="opt" data-a="about"><span>عنك</span><span class="mute">${S.food?.mine ? `${num(esc(S.food.kg))} كجم، ${Y.GOALS.find(g => g[0] === S.food.goal)[2]}` : 'هدفك وجسمك'}</span></button>
   <button class="opt" role="switch" aria-checked="${C.lightNow(S)}" data-a="${C.lightNow(S) ? 'lightoff' : 'light'}"><span>أسبوع خفيف<small class="mute" style="display:block">نص الجولات وبدون ما توصل آخرك، إذا تراكم تعبك</small></span><span class="sw"></span></button>
   <div><h3>الراحة بين الجولات</h3>${seg('optrest', [[.75, 'أقصر'], [1, 'عادية'], [1.25, 'أطول']], S.opt.rest)}</div><div><h3>وحدة الوزن</h3>${seg('optunit', [['كجم', 'كيلو'], ['رطل', 'رطل']], S.opt.unit)}</div>
   <button class="opt" role="switch" aria-checked="${!!S.opt.sound}" data-a="optsound"><span>الأصوات</span><span class="sw"></span></button>
   ${Object.keys(S.swap).length ? `<button class="btn" data-a="unswap">رجّع التمارين الأصلية</button>` : ''}
   <div><h3>بياناتك</h3><p class="small mute">${synced() ? 'محفوظة بحسابك، وما يشوفها أحد غيرك.' : volatile() ? 'متصفحك يمسح سجلك إذا انقفل. انسخ نسخة احتياطية بعد كل حصة.' : !inClaude && !installed && apple ? 'محفوظة بهذا المتصفح. لو بتضيف الموقع للشاشة الرئيسية، انسخ نسخة واسترجعها هناك.' : 'محفوظة على هذا الجهاز فقط. انسخ نسخة احتياطية كل فترة.'}</p><div class="btns" style="margin-top:10px"><button class="btn" data-a="copy">انسخ نسخة احتياطية</button>${dl ? '<button class="btn" data-a="dlfile">نزّلها كملف</button>' : ''}<button class="btn" data-a="paste">استرجع نسخة</button></div>${inClaude ? '' : '<button class="btn" data-a="wipe" style="margin-top:10px;background:none;color:var(--mute);padding:0">امسح كل بياناتي</button>'}</div>`);
}
function allSheet() { sheet('تمارين الحصة', `<div>${S.cur.x.map((y, j) => `<button class="row" data-a="jump" data-v="${j}" ${j === S.cur.i ? 'aria-current="true"' : ''}>${th(y.e, S.cur.w)}<span><b>${EX[y.e].ar}</b><span class="en">${EX[y.e].en}</span></span><span class="rt"><span class="n">${y.s.length}/${y.n}</span><small>${y.s.length >= y.n ? 'خلص' : 'جولات'}</small></span></button>`).join('')}</div>`); }
const others = (x, a) => EX[x.e].alt.filter(k => !S.cur.x.some(y => y.e === k)).map(k => `<button class="row" data-a="${a}" data-v="${k}">${th(k, EX[k].world)}<span><b>${EX[k].ar}</b><span class="en">${EX[k].en}</span></span>${ic('swap')}</button>`).join('');
function busySheet() {
  const x = cx(), later = S.cur.x.some((y, j) => j !== S.cur.i && y.s.length < y.n), l = others(x, 'swapto');
  sheet('بدّل التمرين', `${later && !x.s.length ? '<button class="btn main wide" data-a="later">الجهاز مشغول، أجّله لآخر الحصة</button>' : ''}${l ? `<div><h3>تمرين لنفس العضلة</h3>${l}</div><button class="opt" role="switch" aria-checked="false" data-a="keep"><span>خلّه البديل دايم بجدولي</span><span class="sw"></span></button>` : ''}<button class="btn wide" data-a="pain">يعوّرني هذا التمرين</button>`);
}
// Pain in a joint: stop, try something else lightly, and say when a doctor is due.
function painSheet() {
  const x = cx(), l = others(x, 'painswap');
  sheet('يعوّرك التمرين؟', `<p>حرقان العضلة وتعبها طبيعي. الألم الحاد بمفصل أو وتر لا.</p><div class="how" style="margin:0"><ol class="steps"><li>وقّف هذا التمرين اليوم.</li><li>جرّب بديل بوزن خفيف. لو عوّرك هو الثاني، وقّفه بعد.</li><li>لو استمر أكثر من أسبوع، أو معه تورّم أو تنميل، راجع طبيب.</li></ol></div>${l ? `<div><h3>البديل، ويبقى بجدولك</h3>${l}</div>` : ''}<button class="btn wide" data-a="skipx">تخطَّ التمرين اليوم</button>`);
}

/* ------------------------------------------------------------ events */
const studio = () => $('#player:not([hidden]) .world') || $('#view .world');
// The new colour spreads from what was pressed.
const flood = (b, fn) => { const k = b.getBoundingClientRect(); mark(studio()); change(() => { fn(); mark(studio()); }, { x: k.left + k.width / 2, y: k.top + k.height / 2 }); };
const again = () => { const y = scrollY; mark(studio()); change(() => { route(); scrollTo(0, y); mark(studio()); }); };
const A = {
  prog: options, opts: options, first: firstSheet, close: closeSheet, start(v) { if (S.exp === 0 && !S.log.length && v !== 'go') return firstSheet(true); closeSheet(); wakeAudio(); buzz(18); startSession(); }, resume() { wakeAudio(); location.hash = 'session'; },
  setprog(v, b) { S.prog = +v; S.pick = null; S.mins = 0; save(); if (!$('#sheet').hidden) { options(); return route(); } buzz(12); flood(b, () => { route(); scrollTo(0, 0); }); }, pick(v, b, e) { S.pick = v; S.mins = 0; put(); clank(.5); buzz(12); const y = scrollY; flood(b, () => { route(); scrollTo(0, y); $(`.plate[data-v="${v}"]`)?.focus({ preventScroll: true }); }); }, mins(v) { S.mins = +v; put(); again(); },
  back() { history.length > 1 && been > 1 ? history.back() : (location.hash = '#today'); }, grp: v => setGroup(v || null, true), lift(v) { lift = v; again(); }, sess: sessionSheet, fix: fixSheet, fixok: v => fixDone(v), fixdel: v => fixDone(v, 1),
  delsess(v, b) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'متأكد؟ اضغط مرة ثانية'; return; } S.log = S.log.filter(s => s.id !== v); S.dead[v] = Date.now(); save(v); closeSheet(); route(); },
  play(v, b) { const on = stage.default.toggle(); if (b) b.innerHTML = ic(on ? 'pause' : 'play'); },
  yaw(v, b) { const on = b.getAttribute('aria-pressed') === 'true'; $$('[data-a=yaw]', b.parentNode).forEach(k => k.setAttribute('aria-pressed', false)); if (on) stage.default.reset(); else { b.setAttribute('aria-pressed', true); stage.default.yaw(+v); } },
  inc(v) { bump(v, 1); buzz(6); }, dec(v) { bump(v, -1); buzz(6); }, done() { wakeAudio(); finishSet(); }, edit(v) { const c = S.cur; c.edit = c.edit === +v ? null : +v; c.in = null; put(); drawPlayer(); }, noedit() { const c = S.cur; c.edit = null; c.in = null; put(); if (cx().s.length >= cx().n && nextOpen() >= 0) return A.onward(); drawPlayer(); }, delset() { cx().s.splice(S.cur.edit, 1); A.noedit(); },
  onward() { const c = S.cur; c.i = Math.max(0, nextOpen()); c.in = null; put(); drawPlayer(); },
  all: allSheet, jump(v) { closeSheet(); const c = S.cur; c.i = +v; if (!$('#pst')) return; c.edit = null; c.in = null; put(); drawPlayer(); }, more() { const r = S.cur.rest; if (r) { r.end += 15000; r.dur = Math.max(r.dur, (r.end - Date.now()) / 1000); put(); beat(); } }, skip() { S.cur.rest = null; put(); drawPlayer(); },
  adopt(v) { const [k, id] = v.split('|'); if (k === id) delete S.swap[k]; else S.swap[k] = id; save(); buzz(12); again(); toast(k === id ? 'رجع لجدولك.' : 'صار بجدولك.'); },
  busy: busySheet, pain: painSheet, painswap(v) { A.swapto(v, null, null, true); }, skipx() { const c = S.cur, x = cx(); if (x.s.length) x.n = x.s.length; else c.x.splice(c.i, 1); closeSheet(); if (!c.x.length) { S.cur = null; put(); return closePlayer(); } if (c.i >= c.x.length) c.i = 0; const j = nextOpen(); c.in = null; c.rest = null; if (j < 0) { put(); return finish(); } c.i = j; shown = ''; put(); drawPlayer(); },
  obgoal(v, b) { Y.draft().goal = v; buzz(12); flood(b, () => { ob = 1; route(); scrollTo(0, 0); }); }, obme(v, b) { const m = Y.keep(); if (m) return toast(m); buzz(12); flood(b, () => { ob = 2; route(); scrollTo(0, 0); }); }, obgo(v, b) { flood(b, () => { ob = +v; route(); scrollTo(0, 0); }); },
  short() { const f = L.ease(L.planOf(prog().n, day().key, S.swap), { settle: L.settling(S.log, prog().n, S.exp), light: C.lightNow(S) }); S.mins = Math.min(...L.choices(f)); A.start(); },
  keep(v, b) { b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); },
  later() { const c = S.cur, [x] = c.x.splice(c.i, 1); c.x.push(x); c.i = 0; c.i = nextOpen(); c.in = null; put(); closeSheet(); drawPlayer(); },
  swapto(v, b, e, stay) { const c = S.cur, x = cx(), keep = stay || $('[data-a=keep]')?.getAttribute('aria-checked') === 'true'; if (keep) { const slot = Object.keys(S.swap).find(k => S.swap[k] === x.e) || x.e; if (slot === v) delete S.swap[slot]; else S.swap[slot] = v; save(); } if (x.s.length) { const n = x.n - x.s.length; x.n = x.s.length; c.x.splice(c.i + 1, 0, { e: v, n: Math.max(1, n), ...L.reps(v, x.lo, x.hi), s: [] }); c.i++; } else Object.assign(x, { e: v }, L.reps(v, x.lo, x.hi)); c.in = null; put(); closeSheet(); drawPlayer(); },
  how() { const id = cx().e; sheet(EX[id].ar, keyLine(id) + howTo(id)); },
  leave() { const n = S.cur.x.reduce((a, x) => a + x.s.length, 0); sheet('تطلع من الحصة؟', `<button class="btn main wide" data-a="later2">أرجع لها بعدين</button>${n ? `<button class="btn wide" data-a="endnow">خلّصها واحفظ ${cnt(n, W.set)}</button>` : ''}<button class="btn wide" data-a="drop">الغِ الحصة</button>`); },
  later2() { closeSheet(); closePlayer(); }, endnow() { closeSheet(); finish(); }, drop() { S.cur = null; put(); closeSheet(); closePlayer(); }, closefin() { scrollTo(0, 0); closePlayer(); },
  optrest(v) { S.opt.rest = +v; save(); options(); }, optunit(v) { if (v !== S.opt.unit) toUnit(v); options(); route(); }, optsound() { S.opt.sound = S.opt.sound ? 0 : 1; save(); options(); }, unswap() { S.swap = {}; save(); closeSheet(); route(); toast('رجعت التمارين الأصلية.'); },
  async copy() { try { await navigator.clipboard.writeText(backup()); toast('انتسخت. الصقها بالملاحظات.'); if (player.hidden && where === 'today' && $('#sheet').hidden) route(true); } catch { sheet('نسختك الاحتياطية', `<p>حدّد النص كله وانسخه.</p><textarea readonly rows="8" style="width:100%;font:14px monospace;direction:ltr;border-radius:14px;border:1px solid var(--line);background:var(--well);color:var(--ink);padding:12px">${esc(backup())}</textarea>`); } },
  share() { const u = $('meta[name=site]')?.content; if (!u) return A.send(); sheet('شارك الموقع', `<img class="qr" src="icons/qr.svg" alt="رمز يفتح الموقع" width="232" height="232"><p class="mute" style="text-align:center">يمسحه بالكاميرا ويفتح عنده.</p><button class="btn main wide" data-a="send">أرسل الرابط</button>`); },
  async send() { const url = $('meta[name=site]')?.content || location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: 'جولة', text: 'جدول تمرين بمجسّم يتحرك لكل تمرين', url }); else { await navigator.clipboard.writeText(url); toast('انتسخ الرابط.'); } } catch {} },
  async install() { const p = ask; ask = null; try { await p.prompt(); } catch {} route(); }, inapp() { sheet('افتحه بالمتصفح', `<p>أنت داخل تطبيق ثاني، وسجلك ممكن يضيع إذا طلعت منه.</p><div class="how" style="margin:0"><ol class="steps"><li>اضغط القائمة أو النقط الثلاث فوق.</li><li>اختر «فتح في ${apple ? 'Safari' : 'Chrome'}» أو «فتح في المتصفح».</li></ol></div>`); },
  howinst() { sheet('ثبّته على الآيفون', `<div class="how" style="margin:0"><ol class="steps"><li>اضغط زر المشاركة <span class="mini">${ic('share')}</span> بسفاري.</li><li>انزل واختر «إضافة إلى الشاشة الرئيسية».</li><li>افتحه من أيقونته، وابدأ تسجّل من هناك.</li></ol></div>${S.log.length ? '<p class="mute">عندك سجل هنا؟ انسخ نسخة من الإعدادات، واسترجعها داخل التطبيق بعد ما تثبّته.</p>' : ''}`); }, noinst() { S.opt.noinst = 1; save(); route(); },
  async dlfile() { try { await dl.save({ filename: `jawla-${today()}.json`, data: backup() }); } catch {} },
  wipe(v, b) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'ينحذف سجلك كله. اضغط مرة ثانية للتأكيد'; b.style.color = 'var(--red)'; return; } try { localStorage.clear(); } catch {} location.replace(location.pathname); },
  paste() { sheet('استرجع نسخة', `<p>الصق النسخة اللي نسختها قبل. ما ينحذف شي من سجلك الحالي.</p><textarea id="bk" rows="7" aria-label="نص النسخة" style="width:100%;font:16px monospace;direction:ltr;border-radius:14px;border:1px solid var(--line);background:var(--well);color:var(--ink);padding:12px"></textarea><button class="btn main wide" data-a="dorestore">استرجع</button>`); },
  dorestore() { try { const n = restore($('#bk').value.trim()); closeSheet(); route(); toast(n ? 'رجعت حصصك.' : 'النسخة ما فيها حصص.'); } catch { toast('النص ناقص. انسخ النسخة كاملة وجرّب.'); } }
};
// Changing the unit converts what is already logged.
function toUnit(v) {
  const k = v === 'رطل' ? 2.20462 : 1 / 2.20462, cv = l => l.map(([w, ...r]) => [Math.round(w * k * 2) / 2, ...r]); S.opt.unit = v;
  S.log.forEach(s => { s.x.forEach(x => { x.s = cv(x.s); }); s.u = Date.now(); save(s.id); }); if (S.cur) { S.cur.x.forEach(x => { x.s = cv(x.s); }); S.cur.in = null; } save();
}
// What he types or steps to. A heavier weight starts from the bottom of the range, until he sets the reps himself.
function typed(f, v) {
  const n = S.cur.in, x = cx(), p = x.s[x.s.length - 1]; n[f] = v; if (f === 'r') n.own = 1; if (f !== 'w' || n.own || S.cur.edit != null || !(n.w0 > 0) || (p && L.off(p, x.lo, x.hi, x.s.length - 1) > 0)) return;
  n.r = v > n.w0 ? Math.min(n.r0, x.lo) : n.r0; $('#in-r').value = n.r; snug($('#in-r'));
}
function bump(f, d) { const c = S.cur, i = $('#in-' + f), st = f === 'w' ? stepOf(cx().e) : 1, v = Math.max(f === 'r' ? 1 : 0, Math.round((clean(i.value) + d * st) * 100) / 100); i.value = wt(v); snug(i); typed(f, v); put(); }
const STEPS = '[data-a=inc],[data-a=dec],[data-a=wg]'; let held = 0, ran = false;
const press = b => { const a = b.dataset.a; if (a in A) A[a](b.dataset.v, b); else Y.youAct(a, b.dataset.v, b); }, release = () => { clearTimeout(held); held = 0; };
document.addEventListener('pointerdown', e => { ran = false; release(); const b = e.button ? null : e.target.closest(STEPS); if (!b) return; let n = 0; const go = () => { if (!b.isConnected) return; ran = true; press(b); held = setTimeout(go, ++n < 8 ? 130 : 60); }; held = setTimeout(go, 420); });
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, release);
document.addEventListener('contextmenu', e => { if (e.target.closest?.(STEPS)) e.preventDefault(); });
document.addEventListener('click', e => { if (Date.now() < quiet) return; const b = e.target.closest('[data-a]'); if (e.target.id === 'sheet') return closeSheet(); if (!b || b.disabled) return; if (ran && b.matches(STEPS)) { ran = false; return; } const a = b.dataset.a; if (a in A) A[a](b.dataset.v, b, e); else if (!Y.youAct(a, b.dataset.v, b)) foodAct(a, b.dataset.v, b); });
document.addEventListener('input', e => { const f = e.target.dataset?.f; if (f && S.cur?.in) { snug(e.target); typed(f, clean(e.target.value)); put(); } else if (!Y.youInput(e)) foodInput(e); });
document.addEventListener('focusin', e => { if (e.target.matches?.('.st input,.fld input')) setTimeout(() => e.target.select?.(), 0); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); } if (e.key === 'Enter' && e.target.matches?.('.st input')) { e.preventDefault(); e.target.blur(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !player.hidden && S.cur) { beat(); try { navigator.wakeLock?.request('screen').then(x => { wl = x; }, () => {}); } catch {} } });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); fitGiant(); rz = setTimeout(() => { $$('.st input').forEach(snug); const c = $('#hx'); if (c && player.hidden) route(true); }, 200); });

/* ------------------------------------------------------------ router */
let been = 0; const tops = {}; let where = '';
const dusk = h => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * .40 + 3).toString(16).padStart(2, '0')).join('');
const tintBar = () => { const m = $('meta[name=theme-color]'), w = studio(); if (m && w) { const c = getComputedStyle(w).getPropertyValue('--bg').trim(); m.content = w.classList.contains('dim') && c[0] === '#' ? dusk(c) : c; } };
export function route(stay) {
  const h = location.hash.slice(1) || 'today'; if (h === 'session') { if (S.cur) { if (player.hidden) openPlayer(); tintBar(); } else if (player.hidden) location.replace('#today'); return; }
  if (!player.hidden) shutPlayer();
  const id = h.startsWith('x-') ? h.slice(2).replace(/-/g, '_') : null, same = h === where; if (!same) tops[where] = scrollY; where = h;
  if (id && EX[id]) pageMove(id); else if (h === 'moves') pageMoves(); else if (h === 'progress') pageProgress(); else if (h === 'food') foodPage(view, stage); else pageToday();
  const tab = id ? 'moves' : ['moves', 'progress', 'food'].includes(h) ? h : 'today'; $$('#tabs a').forEach(a => a.getAttribute('href') === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (!same) scrollTo(0, id ? 0 : tops[h] || 0);
  fitGiant(); tintBar();
}
try { history.scrollRestoration = 'manual'; } catch {} // each page remembers its own place
let swiped = false; addEventListener('popstate', e => { swiped = !!e.hasUAVisualTransition; }); // the phone already showed its own back animation
let pressed = null; document.addEventListener('click', e => { pressed = e.target.closest('a.row')?.querySelector('.th') || null; }, true);
addEventListener('hashchange', () => {
  been++; closeSheet(); const from = where, to = location.hash.slice(1) || 'today', tap = pressed?.isConnected ? pressed : null; pressed = null; mark(tap || studio());
  const swipe = swiped; swiped = false; const go = () => {
    route(); const home = !tap && from.startsWith('x-') && !to.startsWith('x-') ? $(`#view a[href="#${from}"] .th`) : null, b = home?.getBoundingClientRect(), near = b && b.bottom > 0 && b.top < innerHeight - 70;
    if (tap || near) grow(); mark(near ? home : studio());
  };
  if (swipe) { go(); mark(null); } else change(go);
});
Y.you(() => { if (player.hidden) route(true); });
function boot(d) { if (d?.S && !had) Object.assign(S, d.S); been = 1; tidy(); route(); if (d?.open && S.cur) location.hash = 'session'; stage.start(); cloud(() => { if (player.hidden) route(); }); if (inClaude) window.claude.use?.('downloads').then(x => { dl = x; }, () => {}); else alone(); }
// On its own address: a real download, storage the browser is asked to keep, and files kept for use without a connection.
function alone() {
  dl = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } };
  navigator.storage?.persist?.().catch(() => {}); if (!('serviceWorker' in navigator) || !$('link[rel=manifest]')) return;
  const sw = navigator.serviceWorker, live = !!sw.controller; let done = false, reg = null, seen = Date.now(), busy = false; addEventListener('pointerdown', () => { busy = true; }, true); // never swaps under a finger
  const swap = () => { const w = reg?.waiting; if (w && live && !busy && player.hidden && $('#sheet').hidden) w.postMessage('go'); };
  sw.addEventListener('controllerchange', () => { if (live && !done) { done = true; try { sessionStorage.setItem('fresh', 1); } catch {} location.reload(); } });
  try { if (sessionStorage.getItem('fresh')) { sessionStorage.removeItem('fresh'); setTimeout(() => toast('وصلك آخر تحديث، وسجلك مثل ما هو.'), 1600); } } catch {}
  const watch = () => reg.installing?.addEventListener('statechange', swap);
  sw.register('sw.js').then(x => { reg = x; swap(); watch(); x.addEventListener('updatefound', watch); if (live) x.update().catch(() => {}); }, () => {});
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; busy = false; swap(); if (Date.now() - seen > 36e5) { seen = Date.now(); reg?.update().catch(() => {}); } });
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S: JSON.parse(JSON.stringify(S)), open: !player.hidden }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
