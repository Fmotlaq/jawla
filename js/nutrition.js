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
  turkey: F('حبش شرايح', 18, 3.5, 1.9, 103, 10, 40, 150), steak: F('ستيك أحمر مطبوخ', 29, 0, 7, 183, 5, 60, 240), lamb: F('لحم غنم أحمر مطبوخ', 28, 0, 7.7, 186, 5, 60, 220), liver: F('كبدة دجاج مطبوخة', 24.5, .9, 6.5, 167, 5, 50, 150),
  salmon: F('سلمون مطبوخ', 22.1, 0, 12.4, 206, 5, 60, 220), sardine: F('ساردين مصفّى', 24.6, 0, 11.5, 208, 10, 50, 180), cheese: F('جبن أبيض خفيف', 17, 3.5, 11, 181, 10, 20, 120), chickpea: F('حمص حب مسلوق', 8.9, 27.4, 2.6, 164, 10, 50, 300), beans: F('فاصوليا مطبوخة', 8.7, 22.8, .5, 127, 10, 60, 350),
  bulgur: F('برغل مطبوخ', 3.1, 18.6, .2, 83, 10, 60, 450), jareesh: F('جريش مطبوخ', 5.1, 15.7, 3.9, 120, 10, 100, 500), sweetpot: F('بطاطا حلوة مشوية', 2, 20.7, .2, 90, 10, 80, 500), quinoa: F('كينوا مطبوخة', 4.4, 21.3, 1.9, 120, 10, 60, 400), wpita: F('خبز بر', 9.8, 55, 2, 264, 15, 30, 200), tortilla: F('تورتيلا', 8, 50, 8, 304, 25, 25, 200),
  corn: F('ذرة حلوة', 3.4, 19, 1.5, 96, 10, 40, 250), orange: F('برتقال', .9, 11.8, .1, 47, 50, 100, 400), berries: F('فراولة', .7, 7.7, .3, 32, 50, 100, 400), grapes: F('عنب', .7, 18, .2, 69, 50, 50, 350), mango: F('مانجو', .8, 15, .4, 60, 50, 100, 350), melon: F('بطيخ', .6, 7.6, .2, 30, 50, 100, 600),
  laban: F('لبن قليل الدسم', 3.3, 4.8, 1, 41, 50, 100, 500, ['مل'], 1), labneh: F('لبنة', 6.5, 4.5, 12, 152, 5, 15, 90), avocado: F('أفوكادو', 2, 8.5, 14.7, 160, 10, 30, 150), tahini: F('طحينة', 17, 21, 54, 595, 5, 5, 40), choc: F('شوكولاتة داكنة', 7.8, 46, 42.6, 598, 5, 5, 30),
  oil: F('زيت زيتون', 0, 0, 100, 884, 1, 2, 20), peanut: F('زبدة فول سوداني', 22, 22, 51, 598, 5, 5, 45), almond: F('لوز', 21.2, 21.6, 49.9, 579, 5, 10, 60)
};
export const ROLES = {
  prot: ['chicken', 'thigh', 'turkey', 'beef', 'steak', 'lamb', 'liver', 'fish', 'salmon', 'tuna', 'sardine', 'shrimp', 'egg', 'white', 'yogurt', 'cottage', 'cheese', 'whey', 'foul', 'lentil', 'chickpea', 'beans'],
  carb: ['rice', 'pasta', 'potato', 'sweetpot', 'bulgur', 'jareesh', 'quinoa', 'toast', 'brown', 'samoli', 'pita', 'wpita', 'tortilla', 'oats', 'flakes', 'corn', 'banana', 'dates', 'apple', 'orange', 'mango', 'grapes', 'berries', 'melon'],
  sweet: ['honey', 'jam', 'dates', 'banana', 'choc'], milk: ['milk', 'milkf', 'laban', 'yogurt'], fat: ['oil', 'peanut', 'almond', 'avocado', 'tahini', 'labneh']
};
// What people leave out: an allergy, a rule or a dislike. One tap removes the whole family.
export const FAMILY = [['دجاج', ['chicken', 'thigh', 'turkey', 'liver']], ['لحم أحمر', ['beef', 'steak', 'lamb']], ['سمك وتونة', ['fish', 'salmon', 'tuna', 'sardine']], ['روبيان', ['shrimp']], ['بيض', ['egg', 'white']], ['حليب وألبان', ['milk', 'milkf', 'laban', 'yogurt', 'cottage', 'cheese', 'labneh', 'whey', 'choc', 'jareesh']],
  ['قمح وجلوتين', ['toast', 'brown', 'samoli', 'pita', 'wpita', 'tortilla', 'pasta', 'bulgur', 'jareesh', 'oats', 'flakes']], ['فول وبقوليات', ['foul', 'lentil', 'chickpea', 'beans', 'peanut']], ['مكسرات', ['peanut', 'almond', 'choc']], ['سمسم', ['tahini']]];
// The same amounts without a scale: a palm, a cup, a piece. [grams in one, unit, how finely it is told]
const UNIT = { cup: ['كوب', 'كوبين', 'أكواب'], palm: ['كفّ', 'كفّين', 'كفوف'], piece: ['حبة', 'حبتين', 'حبات'], can: ['علبة', 'علبتين', 'علب'], loaf: ['رغيف', 'رغيفين', 'أرغفة'], slice: ['شريحة', 'شريحتين', 'شرايح'], tbsp: ['ملعقة أكل', 'ملعقتين أكل', 'ملاعق أكل'], tsp: ['ملعقة صغيرة', 'ملعقتين صغيرة', 'ملاعق صغيرة'], scoop: ['سكوب', 'سكوبين', 'سكوبات'], square: ['مربع', 'مربعين', 'مربعات'] };
const HAND = { rice: [160, 'cup'], pasta: [140, 'cup'], bulgur: [180, 'cup'], quinoa: [185, 'cup'], jareesh: [240, 'cup'], foul: [240, 'cup'], lentil: [200, 'cup'], chickpea: [165, 'cup'], beans: [175, 'cup'], corn: [160, 'cup'], oats: [80, 'cup'], flakes: [30, 'cup'], berries: [150, 'cup'], grapes: [150, 'cup'], mango: [165, 'cup'], melon: [150, 'cup'], milk: [240, 'cup'], milkf: [240, 'cup'], laban: [240, 'cup'], cottage: [225, 'cup'], yogurt: [170, 'can'], tuna: [120, 'can'], sardine: [90, 'can'],
  chicken: [100, 'palm'], thigh: [100, 'palm'], beef: [100, 'palm'], steak: [110, 'palm'], lamb: [100, 'palm'], liver: [100, 'palm'], fish: [110, 'palm'], salmon: [110, 'palm'], shrimp: [10, 'piece', 1], potato: [150, 'piece', 2], sweetpot: [130, 'piece', 2], pita: [60, 'loaf'], wpita: [60, 'loaf'], samoli: [60, 'piece', 2], tortilla: [50, 'piece', 2], dates: [8, 'piece', 1], almond: [1.2, 'piece', 1], banana: [100, 'piece', 2], apple: [150, 'piece', 2], orange: [130, 'piece', 2], avocado: [140, 'piece', 4],
  honey: [7, 'tsp', 2], jam: [7, 'tsp', 2], oil: [4.5, 'tsp', 2], peanut: [16, 'tbsp', 2], tahini: [15, 'tbsp', 2], labneh: [20, 'tbsp', 2], choc: [10, 'square', 2], cheese: [30, 'slice', 2], turkey: [25, 'slice', 1], whey: [30, 'scoop', 2] };
export function hand(id, g) {
  const h = HAND[id]; if (!h) return ''; const [per, u, fine = 4] = h, w = UNIT[u], n = Math.round(g / per * fine) / fine; if (n <= 0) return `أقل من ${fine === 2 ? 'نص' : 'ربع'} ${w[0]}`; const k = Math.floor(n + .001), f = Math.round((n - k) * 4), part = ['', 'ربع', 'نص', 'ثلاث أرباع'][f];
  if (!k) return `${part} ${w[0]}`; const [head, tail] = w[k === 1 ? 0 : k === 2 ? 1 : 2].split(' '), many = k <= 2 ? head : `${k} ${k > 10 ? w[0].split(' ')[0] : head}`, name = tail ? `${many} ${tail}` : many; return f === 3 && k === 1 ? `${w[1]} إلا ربع` : part ? `${name} و${part}` : name;
}
// [food, role, starting grams]
export const MENU = {
  3: [['الفطور', 'نفس اليوم', [['egg', 'prot', 150], ['toast', 'carb', 97.5], ['oil', 'fat', 4]]], ['الغدا', 'جاهز من الثلاجة', [['chicken', 'prot', 150], ['rice', 'carb', 240], ['oil', 'fat', 5]]], ['العشا', 'جاهز من الثلاجة', [['chicken', 'prot', 150], ['rice', 'carb', 240], ['oil', 'fat', 5]]]],
  4: [['الفطور', 'نفس اليوم', [['egg', 'prot', 150], ['toast', 'carb', 65], ['oil', 'fat', 4]]], ['قبل التمرين', 'بساعة إلى ساعتين', [['flakes', 'carb', 50], ['milk', 'milk', 200], ['banana', 'carb', 100], ['honey', 'sweet', 15]]], ['الغدا', 'جاهز من الثلاجة', [['chicken', 'prot', 120], ['rice', 'carb', 180], ['oil', 'fat', 4]]], ['العشا', 'جاهز من الثلاجة', [['chicken', 'prot', 120], ['rice', 'carb', 180], ['oil', 'fat', 4]]]],
  5: [['الفطور', 'نفس اليوم', [['egg', 'prot', 150], ['toast', 'carb', 65], ['oil', 'fat', 4]]], ['قبل التمرين', 'بساعة إلى ساعتين', [['flakes', 'carb', 50], ['milk', 'milk', 200], ['banana', 'carb', 100], ['honey', 'sweet', 15]]], ['الغدا', 'جاهز من الثلاجة', [['chicken', 'prot', 110], ['rice', 'carb', 170], ['oil', 'fat', 4]]], ['العشا', 'جاهز من الثلاجة', [['chicken', 'prot', 110], ['rice', 'carb', 170], ['oil', 'fat', 4]]], ['سناك', 'أي وقت', [['yogurt', 'prot', 150], ['dates', 'carb', 30]]]]
};
// Ramadan: everything between sunset and dawn.
MENU.r = [['الفطور', 'وقت المغرب', [['dates', 'carb', 30], ['chicken', 'prot', 150], ['rice', 'carb', 200], ['oil', 'fat', 5]]], ['بعد التراويح', 'أو بعد تمرينك', [['yogurt', 'prot', 200], ['oats', 'carb', 40], ['banana', 'carb', 100], ['honey', 'sweet', 10]]], ['السحور', 'قبل الفجر', [['egg', 'prot', 150], ['brown', 'carb', 65], ['foul', 'prot', 150], ['oil', 'fat', 4]]]];
export const menuFor = (q, ram) => ram ? MENU.r : MENU[q.n];
const KIND = { 'الفطور': 'am', 'السحور': 'am', 'قبل التمرين': 'pre', 'الغدا': 'main', 'العشا': 'main', 'سناك': 'snack', 'بعد التراويح': 'snack' };
export const KINDS = Object.keys(KIND);
export const kindOf = (name, ram) => ram && name === 'الفطور' ? 'main' : KIND[name] || 'main';
// Dishes: [name, [food, role, starting grams]..., how, cost 1-3, minutes, how long it fills 1-3]. Whatever is picked is weighed again to the same numbers.
const P = (id, g) => [id, 'prot', g], A = (id, g) => [id, 'carb', g], T = (id, g) => [id, 'fat', g], H = (id, g) => [id, 'sweet', g], M = (id, g) => [id, 'milk', g];
export const READY = {
  am: [
    ['بيض وتوست', [P('egg', 150), A('toast', 65), T('oil', 4)], 'اخفق البيض واطبخه بالزيت على نار هادية.', 1, 7, 2],
    ['فول وبيض', [P('foul', 200), P('egg', 100), A('pita', 60), T('oil', 5)], 'سخّن الفول مع كمون وليمون، وحط الزيت على الوجه. البيض مسلوق أو مقلي.', 1, 8, 3],
    ['فول وخبز', [P('foul', 350), A('pita', 60), T('oil', 5)], 'سخّن الفول مع كمون وليمون وطماطم، والزيت على الوجه.', 1, 5, 3],
    ['شوفان وزبادي وموز', [A('oats', 50), P('yogurt', 250), A('banana', 100), T('peanut', 15)], 'اخلط الشوفان بالزبادي وخلّه بالثلاجة من الليل. قطّع الموز فوقه الصباح.', 2, 5, 3],
    ['بان كيك شوفان', [A('oats', 60), P('egg', 100), P('white', 99), A('banana', 100), H('honey', 15)], 'اخلط الشوفان والبيض والموز بالخلاط، واطبخها بمقلاة ما تلصق دقيقتين لكل وجه. العسل فوقها.', 1, 12, 3],
    ['تونة وتوست بر', [P('tuna', 120), A('brown', 65), T('oil', 6)], 'صفّ التونة، واخلطها بليمون وخيار وفلفل، واحشِ التوست.', 1, 5, 3],
    ['شكشوكة وخبز', [P('egg', 150), A('pita', 60), T('oil', 6)], 'حمّس البصل والطماطم والفلفل بالزيت، واكسر البيض فوقها وغطّها 4 دقايق.', 1, 12, 2],
    ['لبنة وبيض وخبز بر', [P('egg', 100), P('white', 99), A('wpita', 60), T('labneh', 40)], 'ادهن الخبز لبنة، وحط البيض والخيار والنعناع.', 1, 8, 2],
    ['كبدة وخبز', [P('liver', 110), A('pita', 75), T('oil', 6)], 'حمّس البصل والفلفل بالزيت، وأضف الكبدة وكمون 7 دقايق لين تستوي تمام.', 1, 12, 2],
    ['حبش وجبن بالتوست', [P('turkey', 80), P('cheese', 30), A('brown', 97.5), T('avocado', 30)], 'رتّبها وحمّصها 3 دقايق.', 2, 5, 2],
    ['جبن قريش وتمر', [P('cottage', 250), A('brown', 65), A('dates', 30), T('almond', 15)], 'الجبن على التوست، والتمر واللوز معه.', 2, 3, 2],
    ['بليلة حمص وبيض', [P('chickpea', 150), P('egg', 100), P('white', 66), A('pita', 45), T('tahini', 10)], 'سخّن الحمص مع كمون وليمون، والطحينة فوقه، والبيض مسلوق.', 1, 10, 3],
    ['كورن فليكس وواي', [A('flakes', 50), M('milk', 250), P('whey', 25), A('berries', 100)], 'ذوّب الواي بالحليب وصبّه على الكورن فليكس والفراولة.', 2, 2, 1]
  ],
  pre: [
    ['كورن فليكس وحليب', [A('flakes', 50), M('milk', 200), A('banana', 100), H('honey', 15)], 'جاهزة. خذها قبل التمرين بساعة إلى ساعتين.', 1, 2, 1], ['تمر وحليب', [A('dates', 50), M('milk', 250)], 'جاهزة، وخفيفة على المعدة.', 1, 1, 1], ['تمر ولبن', [A('dates', 50), M('laban', 300)], 'جاهزة.', 1, 1, 1],
    ['توست وموز وعسل', [A('toast', 65), A('banana', 100), H('honey', 15)], 'قطّع الموز على التوست والعسل فوقه.', 1, 3, 1], ['شوفان وموز', [A('oats', 45), M('milk', 200), A('banana', 100)], 'اطبخ الشوفان بالحليب 3 دقايق، وقطّع الموز فوقه.', 1, 5, 2],
    ['زبادي وموز وعسل', [P('yogurt', 150), A('banana', 150), H('honey', 15)], 'اخلطها وكلها.', 2, 2, 2], ['توست ومربى', [A('toast', 65), H('jam', 20), M('milk', 200)], 'التوست بالمربى، والحليب معه.', 1, 3, 1], ['رز ودجاج خفيف', [P('chicken', 50), A('rice', 200)], 'من علب الدفعة. كلها قبل التمرين بساعتين.', 2, 3, 2], ['بطاطس وعسل', [A('potato', 300), H('honey', 10)], 'بطاطس مسلوقة أو مشوية من الثلاجة، والعسل معها.', 1, 5, 2], ['فواكه', [A('banana', 100), A('grapes', 150), A('dates', 20)], 'جاهزة.', 2, 1, 1]
  ],
  main: [
    ['دجاج ورز', [P('chicken', 120), A('rice', 180), T('oil', 4)], 'الدجاج بالقلاية الهوائية على 180 من 14 إلى 16 دقيقة، والرز سادة.', 2, 25, 2],
    ['كبسة دجاج خفيفة', [P('chicken', 120), A('rice', 180), T('oil', 6)], 'حمّس البصل بالزيت، وأضف الطماطم والبهارات والدجاج، واطبخ الرز بمرقه. زن الدجاج والرز بعد الطبخ.', 2, 50, 2],
    ['مظبي دجاج ورز', [P('thigh', 120), A('rice', 180), T('oil', 2)], 'أوراك بدون جلد بالبهارات، 35 دقيقة بالفرن على 200 لين تتحمّر.', 2, 45, 2],
    ['سليق دجاج خفيف', [P('chicken', 120), A('rice', 180), M('milk', 150), T('oil', 3)], 'اطبخ الرز بمرق الدجاج لين يلين، وأضف الحليب وقلّبه. الدجاج فوقه محمّر.', 2, 45, 2],
    ['جريش ودجاج', [P('chicken', 110), A('jareesh', 280), T('oil', 2)], 'اطبخ الجريش بالماء واللبن لين يلين، والبصل المحمّر فوقه، والدجاج معه.', 1, 60, 3],
    ['دجاج وبطاطس', [P('thigh', 120), A('potato', 300), T('oil', 4)], 'قطّع البطاطس والدجاج بصينية مع الزيت والبهارات، 35 دقيقة بالفرن على 200.', 2, 45, 3],
    ['مكرونة بالدجاج', [P('chicken', 120), A('pasta', 170), T('oil', 5)], 'حمّر الدجاج، وأضف صلصة طماطم وثوم، واخلطها مع المكرونة.', 2, 25, 2],
    ['شاورما بيتية', [P('chicken', 120), A('tortilla', 75), P('yogurt', 80), T('oil', 3)], 'شرّح الدجاج وتبّله ببهارات الشاورما وحمّره. الزبادي مع ثوم وليمون يصير صوص، ولفّها مع خس ومخلل.', 2, 20, 2],
    ['ساندويتش دجاج', [P('chicken', 120), A('samoli', 120), P('yogurt', 80), T('oil', 3)], 'الزبادي مع ثوم وليمون يصير صوص. احشِ الصامولي وأضف خس وطماطم.', 2, 15, 2],
    ['دجاج وحمص وخبز', [P('chicken', 110), P('chickpea', 100), A('wpita', 60), T('tahini', 10)], 'اهرس الحمص مع الطحينة والليمون والثوم، والدجاج مشوي معه.', 2, 20, 3],
    ['لحم وبطاطس', [P('beef', 120), A('potato', 300), T('oil', 2)], 'حمّس اللحم مع البصل، والبطاطس مسلوقة أو بالفرن.', 3, 30, 3],
    ['مكرونة باللحم', [P('beef', 110), A('pasta', 170), T('oil', 2)], 'حمّس اللحم مع البصل، وأضف صلصة طماطم، واخلطها مع المكرونة.', 3, 25, 2],
    ['كفتة وبرغل', [P('beef', 110), A('bulgur', 230), P('yogurt', 80), T('oil', 2)], 'شكّل اللحم مع بصل وبقدونس وبهارات واشوِه، والبرغل ينطبخ مثل الرز. الزبادي معه.', 3, 30, 3],
    ['برجر بيتي وبطاطس', [P('beef', 110), A('samoli', 60), A('potato', 180), T('oil', 3)], 'شكّل اللحم واشوِه 4 دقايق لكل وجه، والبطاطس بالقلاية الهوائية.', 3, 25, 3],
    ['ستيك وبطاطا حلوة', [P('steak', 130), A('sweetpot', 280), T('oil', 5)], 'اشوِ الستيك 3 إلى 5 دقايق لكل وجه، والبطاطا بالفرن 40 دقيقة على 200.', 3, 45, 3],
    ['كبسة لحم خفيفة', [P('lamb', 110), A('rice', 180), T('oil', 3)], 'اسلق اللحم الأحمر بدون شحم لين يلين، واطبخ الرز بمرقه بعد ما تشيل الدهن من الوجه.', 3, 90, 2],
    ['سمك ورز', [P('fish', 160), A('rice', 180), T('oil', 8)], 'تبّل السمك بليمون وكمون، و12 دقيقة بالفرن على 200.', 3, 25, 3],
    ['سلمون وبطاطس', [P('salmon', 130), A('potato', 280), T('oil', 2)], 'السلمون 12 دقيقة بالفرن على 200 مع ليمون، والبطاطس قبله بنص ساعة.', 3, 40, 3],
    ['روبيان ومكرونة', [P('shrimp', 170), A('pasta', 170), T('oil', 9)], 'الروبيان مع الثوم والزيت 4 دقايق، ثم اخلطه بالمكرونة.', 3, 20, 2],
    ['مجبوس روبيان', [P('shrimp', 170), A('rice', 180), T('oil', 9)], 'حمّس البصل والبهارات، واطبخ الرز فيها، والروبيان آخر 4 دقايق.', 3, 35, 2],
    ['مكرونة بالتونة', [P('tuna', 150), A('pasta', 170), T('oil', 7)], 'اسلق المكرونة، واخلطها مع تونة مصفّاة وليمون وطماطم والزيت.', 1, 15, 2],
    ['سلطة تونة وبطاطس', [P('tuna', 150), A('potato', 200), A('corn', 80), T('oil', 8)], 'بطاطس مسلوقة ومكعبات، مع التونة والذرة وخيار وليمون والزيت.', 1, 15, 3],
    ['ساندويتش تونة وجبن', [P('tuna', 120), P('cheese', 30), A('brown', 97.5), T('oil', 3)], 'اخلط التونة بليمون وبصل، والجبن فوقها، وحمّصها.', 1, 6, 2],
    ['ساردين وخبز', [P('sardine', 110), A('wpita', 90), A('orange', 150), T('oil', 2)], 'صفّ الساردين وحط عليه ليمون وبصل. جاهزة بدون طبخ.', 1, 3, 2],
    ['عدس ورز ودجاج', [P('lentil', 180), P('chicken', 90), A('rice', 110), T('oil', 6)], 'اطبخ العدس مع بصل وكمون، وقدّمه مع الرز والدجاج.', 1, 35, 3],
    ['عدس ورز وزبادي', [P('lentil', 220), P('yogurt', 220), A('rice', 110), T('oil', 7)], 'كشري خفيف: عدس ورز وبصل محمّر، والزبادي معه.', 1, 35, 3],
    ['فاصوليا ورز ولحم', [P('beans', 160), P('beef', 80), A('rice', 120), T('oil', 3)], 'حمّس اللحم والبصل، وأضف الفاصوليا والطماطم 10 دقايق، وقدّمها مع الرز.', 2, 25, 3],
    ['بيض وبطاطس', [P('egg', 150), P('white', 132), A('potato', 280), T('oil', 3)], 'حمّر البطاطس المكعبات، واكسر البيض فوقها مع بقدونس.', 1, 20, 3],
    ['عدس ورز', [P('lentil', 300), A('rice', 120), T('oil', 6)], 'اطبخ العدس مع بصل وكمون، والرز معه، وبصل محمّر فوقها.', 1, 35, 3],
    ['فاصوليا ورز', [P('beans', 300), A('rice', 100), T('oil', 5)], 'حمّس البصل، وأضف الفاصوليا وصلصة الطماطم 10 دقايق.', 1, 20, 3],
    ['سلطة حمص وبرغل', [P('chickpea', 230), A('bulgur', 150), T('tahini', 10)], 'حمص مسلوق وبرغل بارد مع خيار وطماطم وبقدونس وليمون.', 1, 15, 3],
    ['كينوا ودجاج', [P('chicken', 120), A('quinoa', 200), T('avocado', 40)], 'الكينوا 15 دقيقة، والدجاج مشوي، مع خيار وطماطم وليمون.', 3, 25, 3],
    ['حبش وجبن بالتورتيلا', [P('turkey', 110), P('cheese', 40), A('tortilla', 75), T('avocado', 30)], 'لفّها مع خس وطماطم. جاهزة بدون طبخ.', 2, 4, 2]
  ],
  snack: [
    ['زبادي وتمر', [P('yogurt', 150), A('dates', 30)], 'جاهزة.', 1, 1, 2], ['زبادي وفراولة وعسل', [P('yogurt', 200), A('berries', 150), H('honey', 10)], 'اخلطها وكلها.', 2, 3, 2], ['زبادي وشوفان وعسل', [P('yogurt', 200), A('oats', 40), H('honey', 10)], 'اخلطها وكلها.', 1, 2, 3], ['زبادي وموز وشوكولاتة', [P('yogurt', 200), A('banana', 100), H('choc', 10)], 'ابشر الشوكولاتة فوق الموز والزبادي.', 2, 3, 2],
    ['واي وموز', [P('whey', 30), A('banana', 100)], 'اخلط الواي بالماء، والموز معه.', 2, 1, 1], ['واي وشوفان وحليب', [P('whey', 25), A('oats', 40), M('milk', 200)], 'اخلطها بالخلاط.', 2, 3, 2], ['جبن قريش وتفاح', [P('cottage', 150), A('apple', 150)], 'جاهزة.', 2, 1, 2], ['بيض مسلوق وتوست', [P('egg', 100), A('toast', 32.5)], 'اسلق البيض 9 دقايق.', 1, 10, 2],
    ['حبش وتفاح', [P('turkey', 80), A('apple', 150), T('almond', 10)], 'جاهزة.', 2, 1, 2], ['تونة وتوست', [P('tuna', 90), A('brown', 32.5)], 'تونة مصفّاة وليمون على التوست.', 1, 3, 2], ['حمص حب وليمون', [P('chickpea', 150), A('orange', 100)], 'حمص مع كمون وليمون، والبرتقال معه.', 1, 3, 3]
  ]
};
// Eaten outside the plan: [name, portion, kcal, protein, 1 when it is a bite, a sweet or a drink]. Usual portions, rounded; restaurants differ, so the app always calls them approximate.
// From USDA values and usual portions, the published menus of Saudi restaurants, a Saudi dish table (weshakalt.com) and an analysis of 25 traditional Saudi dishes (Front. Nutr. 2025, 1658078).
const O = (u, l, f) => l.map(([n, k, p, v]) => [n, v || u, k, p, ...(f ? [1] : [])]);
export const OUT = [
  ...O('صحن', [['كبسة دجاج', 680, 38], ['كبسة لحم', 760, 36], ['مندي دجاج', 700, 40], ['مندي لحم', 790, 38], ['مظبي دجاج', 620, 42], ['مضغوط دجاج', 690, 38], ['بخاري دجاج', 720, 38], ['برياني دجاج', 700, 34], ['برياني لحم', 740, 32], ['مقلوبة دجاج', 650, 32], ['نص دجاجة مشوية', 640, 78, 'بدون رز'], ['ربع دجاجة مشوية', 320, 39, 'بدون رز'], ['رز أبيض', 260, 5, 'كوب وربع'], ['جريش', 380, 16], ['مرقوق', 450, 24], ['قرصان', 400, 18], ['مطازيز', 440, 22], ['سليق', 600, 30], ['هريس', 350, 22], ['حنيني', 480, 8], ['عريكة', 620, 10], ['معصوب', 560, 10], ['محشي مشكّل', 350, 9], ['ملوخية بالدجاج', 380, 30]]),
  ...O('ساندويتش', [['شاورما دجاج', 520, 30], ['شاورما دجاج صغيرة', 300, 17], ['شاورما لحم', 550, 28], ['شاورما عربي', 770, 38, 'صحن'], ['برجر لحم', 500, 26], ['برجر لحم دبل', 750, 42], ['برجر دجاج', 480, 24], ['وجبة برجر مع بطاطس ومشروب', 1000, 30, 'وجبة'], ['بروستد', 1200, 58, '4 قطع مع البطاطس'], ['مسحب دجاج', 1010, 40, '7 قطع مع البطاطس'], ['دجاج مقلي', 290, 24, 'قطعة'], ['تندر دجاج', 480, 32, '4 قطع'], ['ناجتس', 290, 15, '6 قطع'], ['أجنحة دجاج', 480, 36, '6 حبات'], ['هوت دوق', 310, 11], ['كلوب ساندويتش', 650, 32], ['ساندويتش تونة', 380, 22], ['ساندويتش بيض', 330, 15], ['ساندويتش جبن', 330, 13], ['ساندويتش حلوم', 430, 18], ['تورتيلا دجاج', 480, 28], ['فلافل', 430, 14], ['بيتزا', 300, 12, 'قطعة'], ['بيتزا صغيرة كاملة', 900, 38, 'حبة'], ['فاهيتا دجاج', 550, 35, 'صحن']]),
  ...O('صحن', [['ستيك', 500, 54, 'قطعة وسط'], ['كباب', 500, 34], ['شيش طاووق', 320, 42, 'سيخين'], ['أوصال لحم', 400, 40, 'سيخين'], ['مشاوي مشكّلة', 850, 70], ['ريش غنم', 480, 36, '4 قطع'], ['سمك مشوي', 300, 45], ['سمك مقلي', 450, 38], ['روبيان مشوي', 200, 38], ['روبيان مقلي', 380, 22], ['كبدة', 300, 32], ['مكرونة بالكريمة', 620, 26], ['مكرونة بالصلصة الحمرا', 420, 14], ['مكرونة بشاميل', 520, 24, 'قطعة'], ['لازانيا', 500, 28, 'قطعة'], ['نودلز بالدجاج', 600, 28], ['رز مقلي', 550, 14], ['سوشي', 320, 10, '8 قطع'], ['دمبلنق', 300, 13, '6 حبات'], ['إندومي', 380, 8, 'كيس'], ['سلطة سيزر بالدجاج', 420, 32], ['سلطة سيزر', 330, 10], ['سلطة خضرا', 60, 2], ['فتوش', 180, 3], ['تبولة', 180, 3, 'صغير'], ['سلطة يونانية', 240, 7], ['حمص بالطحينة', 270, 11, 'صغير'], ['متبل', 190, 4, 'صغير'], ['ورق عنب', 210, 4, '6 حبات'], ['شوربة عدس', 210, 12], ['شوربة شوفان أو حب', 170, 9], ['شوربة كريمة', 250, 8]]),
  ...O('حبة', [['فول', 330, 17, 'صحن'], ['قلابة', 350, 18, 'صحن'], ['شكشوكة', 280, 15, 'صحن'], ['بيض مقلي', 190, 13, 'حبتين'], ['أومليت جبن', 320, 21], ['تميس', 415, 12, 'نص حبة'], ['مطبق لحم', 480, 20], ['مناقيش زعتر', 380, 9], ['مناقيش جبن', 450, 18], ['فطيرة جبن', 280, 10], ['كرواسون', 270, 5], ['بان كيك', 450, 9, '3 حبات'], ['وافل', 500, 8], ['كورن فليكس بالحليب', 230, 8, 'صحن']]),
  ...O('حبة', [['بيض مسلوق', 72, 6], ['زبادي يوناني', 130, 17, 'علبة'], ['زبادي عادي', 105, 6, 'علبة'], ['تونة', 100, 22, 'علبة صغيرة مصفّاة'], ['سكوب واي', 120, 24, 'بالماء'], ['بروتين بار', 210, 20], ['خبز عربي', 165, 5, 'رغيف'], ['صامولي', 165, 5], ['توست', 85, 3, 'شريحة'], ['سمبوسة', 260, 8, '3 حبات'], ['بطاطس مقلية', 350, 4, 'صغير'], ['بطاطس مقلية كبير', 500, 6, 'كبير'], ['كول سلو', 180, 1, 'صغير'], ['موز', 105, 1], ['تفاح', 95, 0], ['برتقال', 65, 1], ['عنب', 105, 1, 'كوب'], ['بطيخ', 90, 2, 'شريحتين'], ['مانجو', 200, 3], ['فراولة', 50, 1, 'كوب'], ['تمر', 85, 1, '3 حبات'], ['مكسرات', 180, 6, 'حفنة'], ['فصفص', 170, 6, 'حفنة'], ['شيبس', 215, 2, 'كيس'], ['فشار', 400, 5, 'وسط']], 1),
  ...O('قطعة', [['كنافة', 500, 9], ['بسبوسة', 350, 5], ['لقيمات', 260, 3, '5 حبات'], ['قطايف', 360, 7, 'حبتين'], ['أم علي', 450, 10, 'صحن'], ['بقلاوة', 230, 3, 'حبتين'], ['معمول', 240, 3, 'حبتين'], ['مهلبية', 220, 6, 'كاسة'], ['كيك', 350, 4], ['تشيز كيك', 400, 7], ['براوني', 320, 4], ['تيراميسو', 380, 6], ['دونات', 270, 4, 'حبة'], ['كوكيز', 245, 3, 'حبة كبيرة'], ['آيسكريم', 220, 4, 'بولتين'], ['كريب شوكولاتة', 480, 8, 'حبة'], ['شوكولاتة', 230, 3, 'لوح'], ['بسكويت', 160, 2, '4 حبات'], ['مطبق حلو', 500, 8, 'حبة']], 1),
  ...O('كوب', [['قهوة عربية', 5, 0, '3 فناجين'], ['قهوة سوداء', 5, 0], ['شاي بالسكر', 35, 0], ['كرك', 150, 4], ['لاتيه', 180, 10], ['سبانش لاتيه', 290, 9], ['كابتشينو', 100, 5], ['موكا', 290, 9], ['فرابيه', 380, 5], ['هوت شوكلت', 300, 11], ['حليب', 150, 8], ['لبن', 110, 8], ['مشروب غازي', 140, 0, 'علبة'], ['مشروب غازي دايت', 0, 0, 'علبة'], ['مشروب طاقة', 110, 0, 'علبة'], ['عصير برتقال', 130, 2], ['عصير مانجو', 200, 1], ['عصير كوكتيل', 250, 2], ['أفوكادو بالعسل', 400, 7], ['موهيتو', 160, 0], ['سموذي فواكه', 250, 3], ['ميلك شيك', 550, 12], ['فيمتو', 130, 0], ['سوبيا', 150, 1], ['قمر الدين', 150, 1]], 1)
];
export const blank = () => ({ sex: 'm', age: 20, cm: 175, kg: 75, bf: '', act: 1, goal: 'cut', pace: 1, n: 4, menu: null, adj: 0, days: 6, mine: false, to: '', no: [], late: 1, same: 1 });
const ACT = [1.4, 1.5, 1.6, 1.72]; // everyday movement with 4-5 lifting days included
export const PACE = { cut: [.15, .20, .25], keep: [0, 0, 0], bulk: [-.05, -.08, -.12] };

export function target(q) {
  const kg = +q.kg, cm = +q.cm, age = +q.age, bf = +q.bf, ok = kg >= 35 && kg <= 250 && cm >= 130 && cm <= 220 && age >= 13 && age <= 90;
  if (!ok) return { bad: true };
  const lean = bf >= 4 && bf <= 60 ? kg * (1 - bf / 100) : 0, bmi = kg / (cm / 100) ** 2;
  const rest = lean ? 370 + 21.6 * lean : 10 * kg + 6.25 * cm - 5 * age + (q.sex === 'f' ? -161 : 5);
  const keep = rest * ACT[q.act] * (+q.fit || 1); let goal = q.goal, why = '';
  if (age < 18 && goal === 'cut') { goal = 'keep'; why = 'young'; } else if (goal === 'cut' && bmi < 18.5) { goal = 'keep'; why = 'light'; }
  const floor = Math.max(q.sex === 'f' ? 1200 : 1500, rest * .95), cutK = PACE[goal][q.pace] || 0;
  let k = keep * (1 - cutK) + (+q.adj || 0); if (goal !== 'bulk' && k < floor) { k = floor; if (goal === 'cut') why = why || 'floor'; }
  k = Math.round(k / 10) * 10;
  // Protein: 1.6 g/kg covers most of the benefit, a little more in a deficit; heavier people are counted at a leaner weight.
  const ref = lean ? Math.min(kg, lean / .8) : Math.min(kg, 25 * (cm / 100) ** 2 + .25 * Math.max(0, kg - 25 * (cm / 100) ** 2));
  const p = Math.round(ref * (goal === 'cut' ? 2 : goal === 'bulk' ? 1.8 : 1.6)), f = Math.round(Math.max(ref * (goal === 'cut' ? .75 : .9), k * .2 / 9)), c = Math.max(0, Math.round((k - 4 * p - 9 * f) / 4));
  const perWeek = (k - keep) * 7 / 7700; // kg per week
  return { k, p, c, f, keep: Math.round(keep / 10) * 10, goal, why, perWeek, bmi };
}
export const sum = items => items.reduce((a, [id, , g]) => { const x = FOODS[id]; a.p += x.p * g / 100; a.c += x.c * g / 100; a.f += x.f * g / 100; a.k += x.k * g / 100; return a; }, { p: 0, c: 0, f: 0, k: 0 });

// Light things that join the standard menu, one at a time, when the plates alone cannot carry the calories.
const EXTRA = [['السحور', 'milk', 'milk', 250], ['السحور', 'honey', 'sweet', 20], ['بعد التراويح', 'peanut', 'fat', 15], ['الفطور', 'honey', 'sweet', 20], ['الفطور', 'milk', 'milk', 250], ['الغدا', 'banana', 'carb', 100], ['العشا', 'dates', 'carb', 40], ['الفطور', 'peanut', 'fat', 15]];
const energy = m => m.reduce((a, x) => a + x.s.k, 0), copy = l => l.map(i => i.slice()), has = (items, no) => items.some(i => no.includes(i[0]));
export const dishes = (kind, no = []) => READY[kind].filter(d => !has(d[1], no));
// A meal with something he does not eat becomes the nearest dish without it.
function clean(m, no, ram) {
  if (!no.length || !has(m[2], no)) return m; const mine = m[2].map(i => i[0]), like = d => d[1].filter(i => mine.includes(i[0])).length * 2 - d[3], d = dishes(kindOf(m[0], ram), no).sort((a, b) => like(b) - like(a))[0]; if (d) return [m[0], m[1], copy(d[1])];
  return [m[0], m[1], m[2].flatMap(([id, role, g]) => { if (!no.includes(id)) return [[id, role, g]]; const x = ROLES[role].find(k => !no.includes(k)); return x ? [[x, role, FOODS[x].min * 2]] : []; })];
}
// The meal before training sits beside lunch: ahead of it for those who train early, after it for the rest.
function order(menu, late) { const i = menu.findIndex(m => m[0] === 'قبل التمرين'); if (i < 0 || !menu.some(m => m[0] === 'الغدا')) return menu; const [x] = menu.splice(i, 1); menu.splice(menu.findIndex(m => m[0] === 'الغدا') + (late ? 1 : 0), 0, x); return menu; }
// A whole new day on the same numbers. style: mix, full, cheap or fast; have: what is at home. Dishes of the last days wait their turn,
// and the same meat or egg is not served twice in a day, unless one pot feeds lunch and dinner.
export function compose(q, t, ram = false, { style = 'mix', have = [], same = true } = {}, rnd = Math.random) {
  const no = q.no || [], std = menuFor(q, ram), now = build(q, t, ram).map(m => m.items.map(i => i[0]).join()), past = q.past || []; let best = null;
  for (let n = 0; n < 14; n++) {
    const today = [], meats = []; let main = null, cost = 0; const menu = std.map((m, i) => {
      const kind = kindOf(m[0], ram); if (kind === 'main' && same && main) { today.push(main[0]); return [m[0], m[1], copy(main[1])]; }
      const rate = d => (style === 'cheap' ? d[3] * 1.1 : style === 'fast' ? d[4] / 9 : style === 'full' ? (3 - d[5]) * 1.6 : 0) + rnd() * (style === 'mix' ? 1.8 : 1) + (past.includes(d[0]) ? .8 : 0) + (d[1].map(x => x[0]).join() === now[i] ? 1.3 : 0) + d[1].filter(x => x[1] === 'prot' && meats.includes(x[0] === 'white' ? 'egg' : x[0])).length * 1.1 + (have.length ? d[1].reduce((a, x) => a + (x[1] === 'fat' || x[1] === 'sweet' ? 0 : have.includes(x[0]) ? -1.1 : .9), 0) : 0);
      const l = dishes(kind, no).map(d => [rate(d), d]).sort((a, b) => a[0] - b[0]); if (!l.length) return clean([m[0], m[1], copy(m[2])], no, ram); const [r, d] = l[0]; cost += r; if (kind === 'main' && !main) main = d; d[1].forEach(x => x[1] === 'prot' && x[0] !== 'yogurt' && meats.push(x[0] === 'white' ? 'egg' : x[0])); today.push(d[0]); return [m[0], m[1], copy(d[1])];
    });
    const out = build({ ...q, [ram ? 'menur' : 'menu']: menu, nox: null }, t, ram), s = out.reduce((a, m) => ({ k: a.k + m.s.k, p: a.p + m.s.p }), { k: 0, p: 0 }), miss = Math.max(0, Math.abs(s.k - t.k) / t.k - .02) * 60 + Math.max(0, 1 - s.p / t.p - .03) * 40;
    // no odd plates: an amount far from its usual share of the dish counts against the day
    const scale = t.k / Math.max(1, menu.reduce((a, m) => a + sum(m[2]).k, 0)); let odd = 0; menu.forEach(m => { const o = out.find(x => x.name === m[0]); m[2].forEach(([id, role, g]) => { const got = o.items.find(x => x[0] === id)?.[2]; if (got && role !== 'fat') odd += Math.max(0, Math.abs(Math.log(got / (g * scale))) - .4) ** 2; }); });
    const score = miss * 3 + cost + odd * 6; if (!best || score < best.score) best = { score, menu, names: today };
  }
  return best;
}
export function build(q, t, ram = false) {
  const kept = ram ? q.menur : q.menu, std = menuFor(q, ram), own = kept && kept.length === std.length, no = q.no || [], menu = order((own ? kept : std).map(m => clean([m[0], m[1], copy(m[2])], no, ram)), q.late); let out = weigh(menu, t);
  for (const [name, id, role, g] of EXTRA) { if (energy(out) >= t.k * (own ? .96 : .975)) break; const m = menu.find(x => x[0] === name); if (!m || m[2].some(i => i[0] === id) || q.nox?.includes(id) || no.includes(id)) continue; m[2].push([id, role, g]); out = weigh(menu, t); }
  for (const f of [.9, .8, .7]) { if (energy(out) <= t.k * 1.04) break; out = weigh(menu, { ...t, p: t.p * f }); } // foods that cannot carry the protein must not break the calories
  return out;
}
// Choose grams so the whole day lands on the target. Same food in lunch and dinner stays the same amount.
function weigh(from, t, whole = t.k) {
  const roomy = Math.min(1.6, Math.max(1, whole / 2800)), most = id => id === 'egg' ? FOODS.egg.max : Math.floor(FOODS[id].max * roomy / FOODS[id].step) * FOODS[id].step; // a big eater gets bigger plates
  const clampStep = (id, g) => { const x = FOODS[id]; return Math.min(most(id), Math.max(x.min, Math.round(g / x.step) * x.step)); };
  const menu = from.map(m => [m[0], m[1], m[2].map(i => i.slice())]), main = i => menu[i][0] === 'الغدا' || menu[i][0] === 'العشا';
  const vars = []; menu.forEach((m, mi) => m[2].forEach(it => { const twin = vars.find(v => v.id === it[0] && v.role === it[1] && main(mi) && main(v.mi)); if (twin) twin.items.push(it); else vars.push({ id: it[0], role: it[1], mi, items: [it], g0: clampStep(it[0], it[2]) }); }));
  const base = sum(vars.flatMap(v => v.items.map(() => [v.id, 0, v.g0]))), kx = t.k / Math.max(1, base.k);
  vars.forEach(v => { v.g0 = clampStep(v.id, v.g0 * (v.role === 'sweet' ? 1 : kx)); v.g = v.g0; });
  // Best step or pair of steps, over and over. The totals are carried along, so trying a step costs next to nothing.
  const V = vars.map(v => { const x = FOODS[v.id], n = v.items.length / 100; return { p: x.p * n, f: x.f * n, k: x.k * n, step: x.step, lo: x.min, hi: most(v.id), g0: v.g0, g: v.g }; }), N = V.length, off = (v, g) => ((g - v.g0) / v.g0) ** 2, to = (v, d) => Math.min(v.hi, Math.max(v.lo, +(v.g + d * v.step).toFixed(1)));
  let P = 0, E = 0, G = 0, reg = 0; for (const v of V) { P += v.p * v.g; E += v.f * v.g; G += v.k * v.g; reg += off(v, v.g); }
  const cost = (p, f, k, r) => { const dp = (p - t.p) / t.p, dk = (k - t.k) / t.k, df = (f - t.f) / t.f; return (dp < 0 ? 60 : 26) * dp * dp + 70 * dk * dk + 5 * df * df + .012 * r; };
  const ONE = [1, -1, 3, -3], TWO = [[1, -1], [1, 1], [2, -1], [1, -2]]; let cur = cost(P, E, G, reg);
  for (let n = 0; n < 200; n++) {
    let low = cur - 1e-9, A = -1, B = -1, ga = 0, gb = 0;
    for (let a = 0; a < N; a++) for (const d of ONE) { const v = V[a], g = to(v, d), x = g - v.g; if (!x) continue; const c = cost(P + v.p * x, E + v.f * x, G + v.k * x, reg + off(v, g) - off(v, v.g)); if (c < low) { low = c - 1e-9; A = a; B = -1; ga = g; } }
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (a !== b) for (const [i, j] of TWO) { const v = V[a], w = V[b], g = to(v, i), h = to(w, j), x = g - v.g, y = h - w.g; if (!x && !y) continue; const c = cost(P + v.p * x + w.p * y, E + v.f * x + w.f * y, G + v.k * x + w.k * y, reg + off(v, g) - off(v, v.g) + off(w, h) - off(w, w.g)); if (c < low) { low = c - 1e-9; A = a; B = b; ga = g; gb = h; } }
    if (A < 0) break; V[A].g = ga; if (B >= 0) V[B].g = gb; P = E = G = reg = 0; for (const v of V) { P += v.p * v.g; E += v.f * v.g; G += v.k * v.g; reg += off(v, v.g); } cur = cost(P, E, G, reg);
  }
  vars.forEach((v, i) => { v.g = V[i].g; });
  vars.forEach(v => v.items.forEach(it => { it[2] = v.g; }));
  return menu.map(([name, when, items]) => ({ name, when, items, s: sum(items) }));
}

// What to buy and cook for a batch. Cooked weight -> raw weight.
const RAW = { chicken: ['صدور دجاج نيئة', 1 / .72], thigh: ['أوراك دجاج نيئة بدون جلد وعظم', 1 / .72], beef: ['لحم مفروم نيء', 1 / .73], fish: ['فيليه سمك نيء', 1 / .78], shrimp: ['روبيان نيء مقشّر', 1 / .8], rice: ['رز ناشف', 1 / 2.8], pasta: ['مكرونة ناشفة', 1 / 2.3], potato: ['بطاطس نيئة', 1.12], lentil: ['عدس ناشف', 1 / 2.6] };
export function shopping(meals, days) {
  const m = {}; meals.forEach(x => x.items.forEach(([id, , g]) => { m[id] = (m[id] || 0) + g * days; }));
  return Object.entries(m).map(([id, g]) => ({ id, cooked: RAW[id] ? g : 0, ar: RAW[id] ? RAW[id][0] : FOODS[id].ar, g: RAW[id] ? g * RAW[id][1] : g, unit: FOODS[id].unit, per: FOODS[id].g }));
}
/* ---- his body answers: what he really burns, and what to change ---- */
const num = d => { const [y, m, k] = d.split('-').map(Number); return Date.UTC(y, m - 1, k) / 864e5; }, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
export const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function line(l) { const mx = mean(l.map(x => x.d)), my = mean(l.map(x => x.kg)); let a = 0, b = 0; l.forEach(x => { a += (x.d - mx) * (x.kg - my); b += (x.d - mx) ** 2; }); const k = b ? a / b : 0, s = Math.sqrt(l.reduce((z, x) => z + (x.kg - my - k * (x.d - mx)) ** 2, 0) / Math.max(1, l.length - 2)); return { k, at: d => my + k * (d - mx), se: b ? Math.max(.35, s) * 1.35 / Math.sqrt(b) : 9 }; }
// Weight trend by least squares over the last three weeks, kg per week.
export function trend(bw) {
  if (bw.length < 5) return null; const end = num(bw[bw.length - 1].d), l = bw.map(x => ({ d: num(x.d), kg: x.kg })).filter(x => end - x.d <= 21), span = l[l.length - 1].d - l[0].d;
  if (l.length < 5 || span < 10) return null; const f = line(l); return { rate: f.k * 7, now: f.at(end), span };
}
// One weigh-in means little; the mean of the last seven days is his weight.
export function weight(bw) { if (!bw.length) return null; const end = num(bw[bw.length - 1].d), l = bw.filter(x => end - num(x.d) < 7).map(x => x.kg); return { kg: mean(l), n: l.length, d: bw[bw.length - 1].d }; }
const KG = 7700; // kcal in a kilo of body weight
// The scale and the plate together tell what he burns. The formula is only the first guess, and gives way as the days add up.
export function learn(q, bw, eat = {}, now = Date.now()) {
  const t = target(q); if (t.bad) return null; const end = num(iso(now)), from = Math.max(end - 28, q.since ? num(q.since) + 6 : -1e9), l = bw.map(x => ({ d: num(x.d), kg: x.kg })).filter(x => x.d >= from && x.d <= end); // the first days after a change are mostly water
  if (l.length < 6 || l[l.length - 1].d - l[0].d < 12) return null; const a = l[0].d, z = l[l.length - 1].d, f = line(l), k = [], hist = q.hist || [];
  let known = 0, ate = 0, plan = 0; for (let d = a; d <= z; d++) { const day = iso(d * 864e5 + 432e5), e = eat[day], p = hist.filter(h => h[0] <= day).pop()?.[1] || t.k; plan += p; if (e?.k) { known++; ate += e.k; } else k.push(p); }
  const n = z - a + 1, share = known / n; plan /= n; const eaten = known ? ate / known : 0, took = share >= .5 ? (ate + k.length * eaten) / n : plan, seen = took - f.k * KG, s1 = Math.hypot(f.se * KG, share >= .5 ? 110 : 190), s0 = t.keep * (q.fit ? .07 : .11), v = 1 / s0 ** 2 + 1 / s1 ** 2, keep = (t.keep / s0 ** 2 + seen / s1 ** 2) / v;
  return { keep, rate: f.k * 7, now: f.at(end), n: l.length, span: z - a, share, eaten, plan, sd: 1 / Math.sqrt(v) };
}
// Is the plan working? kind: ok, wait, eat (he eats another number than the plan), floor (no room to go lower), change.
export function review(q, x) {
  const t = target(q); if (!x || t.bad) return null; const p = +q.adj ? target({ ...q, adj: 0 }).perWeek : t.perWeek, r = x.rate, gap = r - p, fast = t.goal !== 'bulk' && r < -.011 * x.now && r < p * 1.35;
  const fine = !fast && (Math.abs(gap) <= .12 || (t.goal === 'cut' ? r <= p * .6 && r >= p * 1.5 : t.goal === 'bulk' ? r >= p * .35 && r <= p * 1.8 : Math.abs(r) <= .15)); if (fine) return { kind: 'ok', rate: r, plan: p };
  if (!fast && x.share >= .5 && Math.abs(x.eaten - x.plan) > x.plan * .08) return { kind: 'eat', rate: r, plan: p, eaten: Math.round(x.eaten / 10) * 10, k: t.k };
  const next = { ...q, adj: 0, kg: Math.round(x.now * 10) / 10 }, aim = keep => target({ ...next, fit: (+q.fit || 1) * keep / t.keep }).k; let keep = x.keep, k = aim(keep); if (Math.abs(k - t.k) > 250) { const d = Math.sign(k - t.k) * 250; for (let i = 0; i < 24 && Math.abs(k - t.k - d) > 8; i++) { keep += (t.k + d - k) * .9; k = aim(keep); } }
  const by = k - t.k, right = r > p ? by < 0 : by > 0; if (!fast && right && by < 0 && t.why === 'floor') return { kind: 'floor', rate: r, plan: p };
  if (!right || Math.abs(by) < 60) return { kind: r > p && t.why === 'floor' ? 'floor' : 'wait', rate: r, plan: p };
  return { kind: 'change', rate: r, plan: p, by, k, fast, fit: Math.round((+q.fit || 1) * keep / t.keep * 1000) / 1000, kg: next.kg, keep: Math.round(keep / 10) * 10, was: t.keep };
}
// A goal weight that is healthy for his height, and when he gets there.
export const lightest = cm => Math.ceil(18.5 * (+cm / 100) ** 2);
export function arrive(q, kg, x, now = Date.now()) {
  const to = +q.to, t = target(q); if (!(to > 0) || t.bad || t.goal === 'keep') return null; const left = to - kg; if (t.goal === 'cut' ? left >= -.05 : left <= .05) return { done: true };
  const rate = x && x.span >= 14 && Math.sign(x.rate) === Math.sign(left) ? (x.rate + t.perWeek) / 2 : t.perWeek, weeks = left / rate; return weeks > 0 && weeks < 80 ? { weeks, at: now + weeks * 7 * 864e5 } : null;
}

// The calories he was told to eat, by date, so that a later look back compares like with like.
export function remember(q, now = Date.now()) { const t = target(q), h = q.hist || (q.hist = []); if (!q.mine || t.bad || h[h.length - 1]?.[1] === t.k) return; const d = iso(now); if (h[h.length - 1]?.[0] === d) h.pop(); h.push([d, t.k]); while (h.length > 24) h.shift(); }

/* ---- today ---- */
// The day turns at four in the morning, and in Ramadan at noon, so a late meal or a suhoor belongs to the evening before it.
export const foodDay = (now = Date.now(), ram = false) => iso(now - (ram ? 12 : 4) * 36e5);
// e: { m: {meal: [kcal, p, c, f] eaten as planned}, r: [meals left out], x: [[name, kcal, protein]] }. What is left is weighed again, never below half a meal:
// a heavy lunch is not paid for with hunger.
export function today(plan, t, e = {}) {
  const m = e.m || {}, gone = e.r || [], x = e.x || [], got = { k: 0, p: 0, c: 0, f: 0 }, add = l => l.reduce((a, z) => { for (const q in a) a[q] += z.s[q]; return a; }, { k: 0, p: 0, c: 0, f: 0 });
  for (const n in m) ['k', 'p', 'c', 'f'].forEach((z, i) => { got[z] += m[n][i] || 0; }); for (const [, k, p] of x) { const r = Math.max(0, k - 4 * p); got.k += k; got.p += p; got.f += r * .45 / 9; got.c += r * .55 / 4; }
  const left = plan.filter(z => !(z.name in m) && !gone.includes(z.name)), had = add(left), want = t.k - got.k; let next = left, note = '';
  if (left.length && Math.abs(want - had.k) > t.k * .045) { note = want < had.k * .5 ? 'over' : want > had.k * 1.4 ? 'under' : 'fit'; next = weigh(left.map(z => [z.name, z.when, z.items]), { k: clamp(want, had.k * .5, had.k * 1.4), p: clamp(t.p - got.p, had.p * .8, had.p * 1.4), f: clamp(t.f - got.f, had.f * .45, had.f * 1.4) }, t.k); }
  const will = add(next); return { got, left: next, note, end: got.k + will.k, endP: got.p + will.p, k: Math.max(0, Math.round(t.k - got.k)), p: Math.max(0, Math.round(t.p - got.p)), over: Math.round(got.k + will.k - t.k) };
}

/* ---- Ramadan, by the Umm al-Qura calendar ---- */
let cal = null; export function hijri(t) { try { cal ??= new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' }); const p = {}; for (const x of cal.formatToParts(new Date(t))) p[x.type] = parseInt(x.value, 10); return { y: p.year || p.relatedYear, m: p.month, d: p.day }; } catch { return { y: 0, m: 0, d: 0 }; } }
export function ramadan(now = Date.now()) { const h = hijri(now); if (h.m === 9) return { on: true, day: h.d, y: h.y }; for (let i = 1; i <= 10; i++) { const k = hijri(now + i * 864e5); if (k.m === 9 && k.d === 1) return { on: false, soon: i, y: k.y }; } return { on: false }; }
