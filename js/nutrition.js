// Calories, macros and a gram-by-gram menu. Food values are per 100 g, from standard USDA tables (typical figures).
// [arabic name, protein, carbs, fat, kcal, step g, min g, max g, unit name(s), g per unit]
const F = (ar, p, c, f, k, step, min, max, unit, g) => ({ ar, p, c, f, k, step, min, max, unit, g });
export const FOODS = {
  egg: F('بيض كامل', 12.6, .7, 9.5, 143, 50, 50, 250, ['بيضة', 'بيضتين', 'بيضات', 'بيضة'], 50),
  white: F('بياض بيض', 10.9, .7, .2, 52, 33, 66, 330, ['بياض بيضة', 'بياض بيضتين', 'بياضات', 'بياض'], 33),
  chicken: F('صدر دجاج مطبوخ', 31, 0, 3.6, 165, 5, 50, 260), thigh: F('ورك دجاج مطبوخ بدون جلد', 24.8, 0, 8.2, 179, 5, 50, 260),
  beef: F('لحم مفروم قليل الدهن مطبوخ', 26, 0, 11.5, 214, 5, 50, 240), fish: F('سمك أبيض مطبوخ', 26, 0, 2.7, 128, 5, 60, 300), shrimp: F('روبيان مطبوخ', 24, .2, .3, 99, 5, 60, 300),
  tuna: F('تونة بالماء مصفّاة', 19.4, 0, 1, 86, 10, 50, 260), yogurt: F('زبادي يوناني قليل الدسم', 10, 3.9, 1.9, 73, 10, 80, 400), cottage: F('جبن قريش قليل الدسم', 10.5, 4.8, 2.3, 81, 10, 80, 350),
  foul: F('فول مدمّس', 5.5, 12.4, .4, 71, 10, 80, 400), lentil: F('عدس مطبوخ', 9, 20, .4, 116, 10, 80, 400), whey: F('واي بروتين', 80, 8, 6, 400, 5, 15, 45),
  rice: F('رز أبيض مطبوخ', 2.7, 28.2, .3, 130, 10, 50, 450), pasta: F('مكرونة مطبوخة', 5.8, 30.9, .9, 158, 10, 50, 400), potato: F('بطاطس مسلوقة', 1.7, 20, .1, 86, 10, 80, 550),
  toast: F('توست أبيض', 9, 49, 3.2, 265, 32.5, 32.5, 195, ['شريحة', 'شريحتين', 'شرايح', 'شريحة'], 32.5), brown: F('توست بر', 12.4, 42.7, 3.5, 252, 32.5, 32.5, 195, ['شريحة', 'شريحتين', 'شرايح', 'شريحة'], 32.5),
  samoli: F('صامولي', 8.6, 50.2, 4.3, 277, 30, 30, 180, null, 60), pita: F('خبز عربي', 9.1, 55.7, 1.2, 275, 15, 30, 200), oats: F('شوفان', 13.2, 67.7, 6.5, 379, 5, 20, 120),
  flakes: F('كورن فليكس', 7.5, 84, .4, 360, 5, 20, 110), banana: F('موز بدون قشر', 1.1, 22.8, .3, 89, 50, 50, 300, null, 100), dates: F('تمر منزوع النوى', 2, 75, .3, 280, 10, 20, 120), apple: F('تفاح', .3, 13.8, .2, 52, 50, 100, 350),
  honey: F('عسل', .3, 82.4, 0, 304, 5, 5, 40), jam: F('مربى', .4, 68.9, .1, 278, 5, 10, 50),
  milk: F('حليب قليل الدسم', 3.4, 5, 1.5, 46, 50, 100, 400, ['مل'], 1), milkf: F('حليب كامل الدسم', 3.2, 4.8, 3.3, 61, 50, 100, 400, ['مل'], 1),
  oil: F('زيت زيتون', 0, 0, 100, 884, 1, 2, 20), peanut: F('زبدة فول سوداني', 22, 22, 51, 598, 5, 5, 45), almond: F('لوز', 21.2, 21.6, 49.9, 579, 5, 10, 60)
};
export const ROLES = {
  prot: ['chicken', 'thigh', 'tuna', 'beef', 'fish', 'shrimp', 'egg', 'white', 'yogurt', 'cottage', 'foul', 'lentil', 'whey'],
  carb: ['rice', 'pasta', 'potato', 'toast', 'brown', 'samoli', 'pita', 'oats', 'flakes', 'banana', 'dates', 'apple'],
  sweet: ['honey', 'jam', 'dates', 'banana'], milk: ['milk', 'milkf', 'yogurt'], fat: ['oil', 'peanut', 'almond']
};
// [food, role, starting grams]
export const MENU = {
  3: [['الفطور', 'نفس اليوم', [['egg', 'prot', 150], ['toast', 'carb', 97.5], ['oil', 'fat', 4]]], ['الغدا', 'جاهز من الثلاجة', [['chicken', 'prot', 150], ['rice', 'carb', 240], ['oil', 'fat', 5]]], ['العشا', 'جاهز من الثلاجة', [['chicken', 'prot', 150], ['rice', 'carb', 240], ['oil', 'fat', 5]]]],
  4: [['الفطور', 'نفس اليوم', [['egg', 'prot', 150], ['toast', 'carb', 65], ['oil', 'fat', 4]]], ['قبل التمرين', 'بساعة إلى ساعتين', [['flakes', 'carb', 50], ['milk', 'milk', 200], ['banana', 'carb', 100], ['honey', 'sweet', 15]]], ['الغدا', 'جاهز من الثلاجة', [['chicken', 'prot', 120], ['rice', 'carb', 180], ['oil', 'fat', 4]]], ['العشا', 'جاهز من الثلاجة', [['chicken', 'prot', 120], ['rice', 'carb', 180], ['oil', 'fat', 4]]]],
  5: [['الفطور', 'نفس اليوم', [['egg', 'prot', 150], ['toast', 'carb', 65], ['oil', 'fat', 4]]], ['قبل التمرين', 'بساعة إلى ساعتين', [['flakes', 'carb', 50], ['milk', 'milk', 200], ['banana', 'carb', 100], ['honey', 'sweet', 15]]], ['الغدا', 'جاهز من الثلاجة', [['chicken', 'prot', 110], ['rice', 'carb', 170], ['oil', 'fat', 4]]], ['العشا', 'جاهز من الثلاجة', [['chicken', 'prot', 110], ['rice', 'carb', 170], ['oil', 'fat', 4]]], ['سناك', 'أي وقت', [['yogurt', 'prot', 150], ['dates', 'carb', 30]]]]
};
export const blank = () => ({ sex: 'm', age: 20, cm: 175, kg: 75, bf: '', act: 1, goal: 'cut', pace: 1, n: 4, menu: null, adj: 0, days: 6, mine: false });
const ACT = [1.4, 1.5, 1.6, 1.72]; // everyday movement with 4-5 lifting days included
export const PACE = { cut: [.15, .20, .25], keep: [0, 0, 0], bulk: [-.05, -.08, -.12] };

export function target(q) {
  const kg = +q.kg, cm = +q.cm, age = +q.age, bf = +q.bf, ok = kg >= 35 && kg <= 250 && cm >= 130 && cm <= 220 && age >= 13 && age <= 90;
  if (!ok) return { bad: true };
  const lean = bf >= 4 && bf <= 60 ? kg * (1 - bf / 100) : 0, bmi = kg / (cm / 100) ** 2;
  const rest = lean ? 370 + 21.6 * lean : 10 * kg + 6.25 * cm - 5 * age + (q.sex === 'f' ? -161 : 5);
  const keep = rest * ACT[q.act]; let goal = q.goal, why = '';
  if (age < 18 && goal === 'cut') { goal = 'keep'; why = 'young'; } else if (goal === 'cut' && bmi < 18.5) { goal = 'keep'; why = 'light'; }
  const floor = Math.max(q.sex === 'f' ? 1200 : 1500, rest * .95), cutK = PACE[goal][q.pace] || 0;
  let k = keep * (1 - cutK) + (+q.adj || 0); if (goal !== 'bulk' && k < floor) { k = floor; if (goal === 'cut') why = why || 'floor'; }
  k = Math.round(k / 10) * 10;
  // Protein: 1.6 g/kg covers most of the benefit, a little more in a deficit; heavier people are counted at a leaner weight.
  const ref = lean ? Math.min(kg, lean / .8) : Math.min(kg, 25 * (cm / 100) ** 2 + .25 * Math.max(0, kg - 25 * (cm / 100) ** 2));
  const p = Math.round(ref * (goal === 'cut' ? 1.9 : goal === 'bulk' ? 1.8 : 1.6)), f = Math.round(Math.max(ref * (goal === 'cut' ? .75 : .9), k * .2 / 9)), c = Math.max(0, Math.round((k - 4 * p - 9 * f) / 4));
  const perWeek = (k - keep) * 7 / 7700; // kg per week
  return { k, p, c, f, keep: Math.round(keep / 10) * 10, goal, why, perWeek, bmi };
}
export const sum = items => items.reduce((a, [id, , g]) => { const x = FOODS[id]; a.p += x.p * g / 100; a.c += x.c * g / 100; a.f += x.f * g / 100; a.k += x.k * g / 100; return a; }, { p: 0, c: 0, f: 0, k: 0 });

// Light things that join the standard menu, one at a time, when the plates alone cannot carry the calories.
const EXTRA = [['الفطور', 'honey', 'sweet', 20], ['الفطور', 'milk', 'milk', 250], ['الغدا', 'banana', 'carb', 100], ['العشا', 'dates', 'carb', 40], ['الفطور', 'peanut', 'fat', 15]];
const energy = m => m.reduce((a, x) => a + x.s.k, 0);
export function build(q, t) {
  const own = q.menu && q.menu.length === q.n, menu = (own ? q.menu : MENU[q.n]).map(m => [m[0], m[1], m[2].map(i => i.slice())]); let out = weigh(menu, t);
  if (!own) for (const [name, id, role, g] of EXTRA) { if (energy(out) >= t.k * .975) break; const m = menu.find(x => x[0] === name); if (!m || m[2].some(i => i[0] === id)) continue; m[2].push([id, role, g]); out = weigh(menu, t); }
  return out;
}
// Choose grams so the whole day lands on the target. Same food in lunch and dinner stays the same amount.
function weigh(from, t) {
  const roomy = Math.min(1.6, Math.max(1, t.k / 2800)), most = id => id === 'egg' ? FOODS.egg.max : Math.floor(FOODS[id].max * roomy / FOODS[id].step) * FOODS[id].step; // a big eater gets bigger plates
  const clampStep = (id, g) => { const x = FOODS[id]; return Math.min(most(id), Math.max(x.min, Math.round(g / x.step) * x.step)); };
  const menu = from.map(m => [m[0], m[1], m[2].map(i => i.slice())]), main = i => menu[i][0] === 'الغدا' || menu[i][0] === 'العشا';
  const vars = []; menu.forEach((m, mi) => m[2].forEach(it => { const twin = vars.find(v => v.id === it[0] && v.role === it[1] && main(mi) && main(v.mi)); if (twin) twin.items.push(it); else vars.push({ id: it[0], role: it[1], mi, items: [it], g0: clampStep(it[0], it[2]) }); }));
  const base = sum(vars.flatMap(v => v.items.map(() => [v.id, 0, v.g0]))), kx = t.k / Math.max(1, base.k);
  vars.forEach(v => { v.g0 = clampStep(v.id, v.g0 * (v.role === 'sweet' ? 1 : kx)); v.g = v.g0; });
  const cost = () => { const s = { p: 0, c: 0, f: 0, k: 0 }; let reg = 0; for (const v of vars) { const x = FOODS[v.id], g = v.g * v.items.length / 100; s.p += x.p * g; s.f += x.f * g; s.k += x.k * g; reg += ((v.g - v.g0) / v.g0) ** 2; } const dp = (s.p - t.p) / t.p, dk = (s.k - t.k) / t.k, df = (s.f - t.f) / t.f; return (dp < 0 ? 60 : 26) * dp * dp + 70 * dk * dk + 5 * df * df + .012 * reg; };
  let cur = cost();
  for (let n = 0; n < 200; n++) {
    let bestC = cur, mv = null;
    const tryIt = moves => { const old = moves.map(([v]) => v.g); for (const [v, d] of moves) { const x = FOODS[v.id]; v.g = Math.min(most(v.id), Math.max(x.min, +(v.g + d * x.step).toFixed(1))); } const c = cost(); if (c < bestC - 1e-9) { bestC = c; mv = moves.map(([v]) => [v, v.g]); } moves.forEach(([v], i) => { v.g = old[i]; }); };
    for (const v of vars) for (const d of [1, -1, 3, -3]) tryIt([[v, d]]);
    for (const a of vars) for (const b of vars) if (a !== b) for (const [i, j] of [[1, -1], [1, 1], [2, -1], [1, -2]]) tryIt([[a, i], [b, j]]);
    if (!mv) break; mv.forEach(([v, g]) => { v.g = g; }); cur = bestC;
  }
  vars.forEach(v => v.items.forEach(it => { it[2] = v.g; }));
  return menu.map(([name, when, items]) => ({ name, when, items, s: sum(items) }));
}

// What to buy and cook for a batch. Cooked weight -> raw weight.
const RAW = { chicken: ['صدور دجاج نيئة', 1 / .72], thigh: ['أوراك دجاج نيئة بدون جلد وعظم', 1 / .72], beef: ['لحم مفروم نيء', 1 / .73], fish: ['فيليه سمك نيء', 1 / .78], shrimp: ['روبيان نيء مقشّر', 1 / .8], rice: ['رز ناشف', 1 / 2.8], pasta: ['مكرونة ناشفة', 1 / 2.3], potato: ['بطاطس نيئة', 1.12], lentil: ['عدس ناشف', 1 / 2.6] };
export function shopping(meals, days) {
  const m = {}; meals.forEach(x => x.items.forEach(([id, , g]) => { m[id] = (m[id] || 0) + g * days; }));
  return Object.entries(m).map(([id, g]) => ({ id, cooked: RAW[id] ? g : 0, ar: RAW[id] ? RAW[id][0] : FOODS[id].ar, g: RAW[id] ? g * RAW[id][1] : g, unit: FOODS[id].unit, per: FOODS[id].g }));
}
// Weight trend by least squares over the last three weeks, kg per week.
export function trend(bw) {
  if (bw.length < 5) return null; const day = d => { const [y, m, k] = d.split('-').map(Number); return Date.UTC(y, m - 1, k) / 864e5; }, end = day(bw[bw.length - 1].d), l = bw.filter(x => end - day(x.d) <= 21); const span = day(l[l.length - 1].d) - day(l[0].d);
  if (l.length < 5 || span < 10) return null; const n = l.length, mx = l.reduce((a, x) => a + day(x.d), 0) / n, my = l.reduce((a, x) => a + x.kg, 0) / n; let a = 0, b = 0; l.forEach(x => { a += (day(x.d) - mx) * (x.kg - my); b += (day(x.d) - mx) ** 2; }); return { rate: a / b * 7, now: my + a / b * (end - mx), span };
}
export function advise(t, tr) { // calorie change worth making, or 0
  if (!tr || tr.span < 13) return 0; const gap = t.perWeek - tr.rate; if (Math.abs(gap) < .15) return 0; const d = Math.round(gap * 7700 / 7 / 50) * 50 * .6; return Math.max(-200, Math.min(200, Math.round(d / 50) * 50));
}
