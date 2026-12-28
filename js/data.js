// Programs, exercises, muscles. Everything the app says about training lives here.

// Muscle groups counted per week, and how each maps to the 3D body.
export const GROUPS = {
  chest: { ar: 'صدر', hi: { chest: 1, upperChest: 1 } }, back: { ar: 'ظهر', hi: { lats: 1, midBack: 1, traps: .36 } },
  fdelt: { ar: 'كتف أمامي', hi: { frontDelt: 1 } }, sdelt: { ar: 'كتف جانبي', hi: { sideDelt: 1 } }, rdelt: { ar: 'كتف خلفي', hi: { rearDelt: 1 } },
  bi: { ar: 'بايسبس', hi: { biceps: 1 } }, tri: { ar: 'ترايسبس', hi: { triceps: 1 } },
  quads: { ar: 'فخذ أمامي', hi: { quads: 1 } }, hams: { ar: 'فخذ خلفي', hi: { hams: 1 } }, glutes: { ar: 'أرداف', hi: { glutes: 1 } },
  calves: { ar: 'سمانة', hi: { calves: 1 } }, abs: { ar: 'بطن', hi: { abs: 1, obliques: .36 } }, lowback: { ar: 'أسفل الظهر', hi: { lowerBack: 1 } }
};
// 3D muscle id -> group
export const PICK = [null, 'chest', 'chest', 'fdelt', 'sdelt', 'rdelt', 'back', 'back', 'back', 'lowback', 'bi', 'tri', null, 'abs', 'abs', 'glutes', 'quads', 'hams', 'calves', 'quads'];

// kind: c = many joints (long rest), i = one joint (short rest). vol: share of a set each group gets.
const X = (ar, en, kind, inc, world, vol, set, go, no, alt, verb, more) => ({ ar, en, kind, inc, world, vol, set, go, no, alt, verb, ...more });
export const EX = {
  chest_press: X('ضغط صدر جالس بالجهاز', 'Seated chest press machine', 'c', 5, 'blue', { chest: 1, tri: .5, fdelt: .5 },
    ['ارفع المقعد لين تصير المقابض بمستوى نص صدرك.', 'ألصق ظهرك بالمسند، وارجع كتوفك ورا وتحت.'],
    ['ادفع لقدّام وازفر، ووقّف قبل ما تقفل كوعك.', 'ارجع ببطء لين تحس صدرك يتمدّد.'],
    ['كتوفك ترتفع ناحية أذنك.', 'كوعك مفتوح بمستوى كتفك، نزّله شوي.'], ['flat_press', 'db_bench', 'pec_deck'], 'ادفع'),
  flat_press: X('ضغط صدر مستلقي بالجهاز', 'Horizontal bench press machine', 'c', 5, 'blue', { chest: 1, tri: .5, fdelt: .5 },
    ['تمدّد ورجولك ثابتة على الأرض، والمقابض بمستوى نص صدرك.', 'امسك وإبهامك ناحية راسك، وارجع كتوفك ورا وتحت.', 'إذا عند رجولك دوّاسة، ادفعها تسهّل عليك أول عدّة.'], ['ادفع لفوق وازفر، ووقّف قبل ما تقفل كوعك.', 'انزل ببطء لين تحس صدرك يتمدّد.'], ['حوضك يرتفع عن البنش.', 'نزول سريع وارتداد من تحت.'], ['chest_press', 'db_bench'], 'ادفع'),
  incline_press: X('ضغط صدر علوي بالجهاز', 'Incline chest press machine', 'c', 5, 'white', { chest: 1, tri: .5, fdelt: .5 },
    ['اضبط المقعد لين تصير المقابض بمستوى أعلى صدرك، تحت الترقوة.', 'ثبّت رجولك وألصق ظهرك بالمسند.'],
    ['ادفع لفوق ولقدّام وازفر.', 'انزل ببطء لين تحس أعلى صدرك يتمدّد.'],
    ['تقويس زايد بأسفل ظهرك.', 'نزول سريع وارتداد من تحت.'], ['db_incline_press'], 'ادفع'),
  shoulder_press: X('ضغط أكتاف بالجهاز', 'Shoulder press machine', 'c', 5, 'blue', { fdelt: 1, tri: .5, sdelt: .5 },
    ['اضبط المقعد لين تصير المقابض بمستوى كتفك أو أعلى بشوي.', 'ظهرك كله على المسند، وبطنك مشدود.'],
    ['ادفع لفوق وازفر، بدون ما تقفل كوعك بقوة.', 'انزل ببطء لين يصير كوعك تحت كتفك بشوي.'],
    ['تقويس أسفل ظهرك عشان ترفع أثقل.', 'كتوفك ترتفع ناحية أذنك.'], ['db_shoulder_press'], 'ادفع'),
  pec_deck: X('تجميع صدر بجهاز الفراشة', 'Pec deck fly machine', 'i', 5, 'blue', { chest: 1 },
    ['اضبط المقعد لين تصير يدينك بمستوى صدرك.', 'اثنِ كوعك ثنية خفيفة، وثبّتها طول الجولة.'],
    ['ضمّ يدينك قدّام صدرك واعصر لحظة.', 'افتح ببطء لين يتمدّد صدرك بدون ألم بالكتف.'],
    ['ثني الكوع وتحويلها لضغط.', 'فتحة زايدة تضغط على كتفك.'], ['db_fly'], 'ضمّ'),
  lateral_cable: X('رفرفة جانبية بالكيبل', 'Cable lateral raise', 'i', 2.5, 'blue', { sdelt: 1 },
    ['نزّل البكرة لأسفل مستوى، وخلّك واقف والجهاز على جنبك.', 'امسك المقبض بيدك البعيدة عن الجهاز، والكيبل يمر من قدّامك.'],
    ['ارفع يدك لبرّا ولقدّام شوي، لين مستوى كتفك.', 'انزل ببطء وخلّ الكيبل مشدود.'],
    ['الرفع بالترابيس بدل الكتف.', 'أرجحة الجسم، خفّف الوزن.'], ['db_lateral'], 'ارفع', { side: 1 }),
  overhead_triceps: X('ترايسبس خلف الرأس بالكيبل', 'Overhead cable triceps extension', 'i', 2.5, 'blue', { tri: 1 },
    ['نزّل البكرة وركّب الحبل، وأعطِ الجهاز ظهرك.', 'خذ خطوة لقدّام، وميّل جسمك شوي، وكوعك جنب راسك.'],
    ['افرد يدينك لفوق ولقدّام وازفر.', 'ارجع ورا راسك ببطء لين يتمدّد الترايسبس.'],
    ['كوعك يتحرّك أو ينفتح لبرّا.', 'تقويس أسفل ظهرك.'], ['pushdown'], 'افرد'),
  chest_row: X('سحب أفقي بمسند للصدر', 'Chest-supported row machine', 'c', 5, 'yellow', { back: 1, bi: .5, rdelt: .5 },
    ['اضبط المقعد لين تصير المقابض بمستوى أسفل صدرك.', 'قرّب المسند أو بعّده لين توصل المقابض ويدك مفرودة.'],
    ['اسحب بكوعك لورا، وقرّب لوحي كتفك من بعض.', 'ارجع ببطء، وخلّ كتوفك تتمدّد لقدّام.'],
    ['صدرك يترك المسند.', 'السحب بيدك بدل كوعك.'], ['seated_row', 'db_row'], 'اسحب'),
  pulldown_neutral: X('سحب علوي بمسكة محايدة', 'Neutral-grip lat pulldown', 'c', 5, 'yellow', { back: 1, bi: .5 },
    ['نزّل مسند الفخذ لين يثبّتك تمام.', 'امسك المقابض وكفوفك متقابلة.'],
    ['انزل بكوعك ناحية جنبك، وارفع صدرك للمقبض.', 'اطلع ببطء لين تتمدّد يدينك فوق.'],
    ['ميلان كثير لورا.', 'سحب بالزخم بدل ظهرك.'], ['pulldown_wide', 'db_row'], 'اسحب'),
  pulldown_wide: X('سحب ظهر عمودي بالجهاز', 'Lat pulldown machine', 'c', 5, 'white', { back: 1, bi: .5 },
    ['نزّل مسند الفخذ لين يثبّتك تمام.', 'امسك البار أوسع من كتفك بشوي، وكفوفك لقدّام.'],
    ['نزّل البار لأعلى صدرك، وكوعك ينزل لتحت.', 'اطلع ببطء لين تتمدّد يدينك فوق.'],
    ['السحب ورا الرقبة.', 'أرجحة الجسم.'], ['pulldown_neutral', 'db_row'], 'اسحب'),
  reverse_pec: X('فراشة مقلوبة بالجهاز', 'Reverse pec deck', 'i', 2.5, 'yellow', { rdelt: 1, back: .25 },
    ['اجلس ووجهك للجهاز، وصدرك على المسند.', 'اضبط المقعد لين تصير المقابض بمستوى كتفك.'],
    ['افتح يدينك لبرّا لين تصير بخط كتفك.', 'ارجع ببطء بدون ما ترتاح الأوزان.'],
    ['ثني الكوع وتحويلها لسحب.', 'رفع الكتوف ناحية الأذن.'], ['db_rear_fly'], 'افتح'),
  preacher: X('بايسبس بريتشر بالجهاز', 'Preacher curl machine', 'i', 2.5, 'yellow', { bi: 1 },
    ['اضبط المقعد لين يرتاح إبطك على حافة المسند.', 'خلّ كوعك بخط محور الجهاز.'],
    ['ارفع لين تعصر البايسبس.', 'انزل ببطء لين تنفرد يدك تقريبًا.'],
    ['كوعك يرتفع عن المسند.', 'فرد الكوع بقوة تحت.'], ['incline_curl', 'db_curl'], 'ارفع'),
  hack_squat: X('هاك سكوات بالجهاز', 'Hack squat machine', 'c', 5, 'green', { quads: 1, glutes: .5 },
    ['كتوفك تحت المساند وظهرك كله لاصق.', 'رجولك بنص المنصة بعرض كتفك، وأصابعك لبرّا شوي.'],
    ['انزل ببطء لأعمق نقطة تقدر عليها وكعبك ثابت.', 'ادفع بكامل قدمك واطلع، ولا تقفل ركبتك.'],
    ['كعبك يرتفع عن المنصة.', 'ركبتك تدخل لجوّا.'], ['leg_press', 'goblet_squat'], 'ادفع', { down: 1 }),
  leg_extension: X('مدّ الأرجل بالجهاز', 'Leg extension', 'i', 5, 'green', { quads: 1 },
    ['اضبط المسند لين تصير ركبتك بخط محور الجهاز.', 'خلّ البكرة على أسفل ساقك، فوق القدم.'],
    ['افرد ركبتك لفوق واعصر لحظة.', 'انزل ببطء لين تحس التمدّد.'],
    ['ترفع نفسك عن المقعد.', 'رمي الوزن بسرعة.'], ['goblet_squat', 'leg_press'], 'افرد'),
  leg_curl: X('ثني الأرجل جالسًا بالجهاز', 'Seated leg curl', 'i', 5, 'green', { hams: 1 },
    ['اضبط المسند لين تصير ركبتك بخط محور الجهاز.', 'نزّل مسند الفخذ لين يثبّتك، والبكرة ورا أسفل ساقك.'],
    ['اسحب كعبك لتحت الكرسي.', 'ارجع ببطء لين تنفرد رجلك تقريبًا.'],
    ['حوضك يرتفع عن المقعد.', 'نص حركة، خفّف الوزن وكمّلها.'], ['lying_leg_curl', 'db_rdl'], 'اثنِ'),
  calf_standing: X('سمانة واقفًا بالجهاز', 'Standing calf raise', 'i', 5, 'green', { calves: 1 },
    ['مقدمة قدمك على الحافة وكعبك بالهواء.', 'كتوفك تحت المساند، وركبتك شبه مفرودة.'],
    ['اطلع على أطراف أصابعك لأعلى نقطة واعصر.', 'انزل بكعبك لين يتمدّد، وثبّت لحظة تحت.'],
    ['ارتداد سريع من تحت.', 'ثني الركبة مع الحركة.'], ['leg_press_calf'], 'اطلع'),
  ab_machine: X('بطن بالجهاز', 'Abdominal crunch machine', 'i', 5, 'green', { abs: 1 },
    ['ثبّت رجولك ورا البكرات وامسك المقابض.', 'ألصق ظهرك بالمسند.'],
    ['لفّ ظهرك لقدّام كأنك تقرّب صدرك من حوضك، وازفر.', 'ارجع ببطء بدون ما ترتاح الأوزان.'],
    ['السحب بيدينك.', 'الحركة من الحوض بدل البطن.'], ['cable_crunch'], 'لفّ'),
  seated_row: X('سحب أرضي جالسًا بالكيبل', 'Seated cable row', 'c', 5, 'white', { back: 1, bi: .5, rdelt: .5 },
    ['حط رجولك على المسند وركبتك مثنية شوي.', 'اجلس وظهرك مستقيم وصدرك مرفوع.'],
    ['اسحب المقبض لبطنك، وكوعك قريب من جسمك.', 'ارجع ببطء، وخلّ كتوفك تتمدّد لقدّام.'],
    ['أرجحة الجذع عشان تسحب أثقل.', 'تكوير أسفل ظهرك.'], ['chest_row', 'db_row'], 'اسحب'),
  incline_curl: X('بايسبس بالدمبل على بنش مائل', 'Incline dumbbell curl', 'i', 2.5, 'white', { bi: 1 },
    ['ميّل البنش بين 45 و60 درجة.', 'ألصق ظهرك، وخلّ يدينك نازلة لتحت تمامًا.'],
    ['ارفع الدمبل وكوعك ثابت مكانه.', 'انزل ببطء لين تنفرد يدك وتحس التمدّد.'],
    ['كوعك يتقدّم لقدّام.', 'رفع الكتف مع الحركة.'], ['preacher', 'db_curl'], 'ارفع', { each: 1 }),
  leg_press: X('دفع الأرجل بالجهاز', 'Leg press', 'c', 10, 'black', { quads: 1, glutes: .5 },
    ['ألصق ظهرك وحوضك بالمسند.', 'رجولك بنص المنصة بعرض كتفك.'],
    ['انزل ببطء لين تصير ركبتك 90 درجة أو أعمق.', 'ادفع بكامل قدمك، ولا تقفل ركبتك.'],
    ['حوضك يرتفع عن المسند تحت.', 'ركبتك تدخل لجوّا.'], ['hack_squat', 'goblet_squat'], 'ادفع', { down: 1 }),
  hip_thrust: X('هيب ثرست بالجهاز', 'Hip thrust machine', 'c', 5, 'black', { glutes: 1, hams: .5 },
    ['أسفل لوح كتفك على حافة المسند، والوسادة على حوضك.', 'قدمك بعرض حوضك، وساقك تصير عمودية فوق.'],
    ['ادفع بكعبك وارفع حوضك واعصر لحظة.', 'انزل ببطء بدون ما ترتاح.'],
    ['تقويس أسفل ظهرك فوق، خلّ ذقنك قريب من صدرك.', 'الدفع بأطراف أصابعك.'], ['bb_hip_thrust'], 'ارفع'),
  back_extension: X('مدّ أسفل الظهر', 'Back extension', 'i', 5, 'black', { lowback: 1, glutes: .5, hams: .5 },
    ['خلّ حافة المسند تحت عظم الحوض عشان تنحني براحتك.', 'ثبّت كعبك تحت البكرات، ويدينك على صدرك.'],
    ['اطلع لين يصير جسمك خط واحد ووقّف.', 'انزل ببطء وظهرك مستقيم.'],
    ['الرفع أعلى من خط الجسم.', 'النزول بسرعة.'], ['back_machine', 'db_rdl'], 'اطلع', { start: 'ابدأ بوزن جسمك فقط. إذا كمّلت كل الجولات، امسك طارة على صدرك.' }),
  back_machine: X('مدّ أسفل الظهر جالس بالجهاز', 'Seated back extension machine', 'i', 5, 'black', { lowback: 1 },
    ['ألصق حوضك بالمسند الصغير وراك، وثبّت رجولك وركبتك مثنية شوي.', 'خلّ البكرة على لوح كتفك، ويدينك على صدرك.'],
    ['ادفع البكرة لورا وظهرك مستقيم، لين يميل جذعك لورا شوي.', 'ارجع لقدّام ببطء، ووقّف قبل ما ترتاح الأوزان.'],
    ['تقويس ظهرك بقوة بنهاية الحركة.', 'الدفع برقبتك أو بنفضة.'], ['back_extension', 'db_rdl'], 'ادفع'),
  /* stand-ins */
  db_bench: X('ضغط دمبل مستوٍ', 'Dumbbell bench press', 'c', 2.5, 'blue', { chest: 1, tri: .5, fdelt: .5 },
    ['تمدّد على البنش ورجولك ثابتة على الأرض.', 'الدمبل بجنب صدرك وساعدك عمودي.'], ['ادفع لفوق وقرّب الدمبلين من بعض.', 'انزل ببطء لين تحس صدرك يتمدّد.'], ['كوعك مفتوح بمستوى كتفك.', 'ضرب الدمبلين ببعض فوق.'], ['flat_press', 'chest_press', 'pec_deck'], 'ادفع', { each: 1 }),
  db_incline_press: X('ضغط دمبل علوي', 'Incline dumbbell press', 'c', 2.5, 'white', { chest: 1, tri: .5, fdelt: .5 },
    ['ميّل البنش 30 درجة تقريبًا.', 'الدمبل بجنب أعلى صدرك وساعدك عمودي.'], ['ادفع لفوق وقرّب الدمبلين من بعض.', 'انزل ببطء لين تحس أعلى صدرك يتمدّد.'], ['بنش مرفوع كثير، يتحوّل التمرين لكتف.', 'نزول سريع.'], ['incline_press'], 'ادفع', { each: 1 }),
  db_shoulder_press: X('ضغط أكتاف بالدمبل', 'Dumbbell shoulder press', 'c', 2.5, 'blue', { fdelt: 1, tri: .5, sdelt: .5 },
    ['ارفع مسند البنش لين يصير شبه عمودي.', 'الدمبل بمستوى أذنك وساعدك عمودي.'], ['ادفع لفوق وازفر.', 'انزل ببطء لمستوى أذنك أو تحت بشوي.'], ['تقويس أسفل ظهرك.', 'ضرب الدمبلين ببعض فوق.'], ['shoulder_press'], 'ادفع', { each: 1 }),
  db_fly: X('تفتيح صدر بالدمبل', 'Dumbbell fly', 'i', 2.5, 'blue', { chest: 1 },
    ['تمدّد على البنش وكفوفك متقابلة.', 'اثنِ كوعك ثنية خفيفة وثبّتها.'], ['ضمّ يدينك فوق صدرك.', 'افتح ببطء لين يتمدّد صدرك.'], ['وزن ثقيل يحوّلها لضغط.', 'النزول تحت مستوى البنش كثير.'], ['pec_deck'], 'ضمّ', { each: 1 }),
  db_lateral: X('رفرفة جانبية بالدمبل', 'Dumbbell lateral raise', 'i', 1, 'blue', { sdelt: 1 },
    ['اوقف وميّل جسمك لقدّام شوي.', 'اثنِ كوعك ثنية خفيفة.'], ['ارفع يدينك لبرّا لين مستوى كتفك.', 'انزل ببطء.'], ['أرجحة الجسم.', 'الرفع بالترابيس بدل الكتف.'], ['lateral_cable'], 'ارفع', { each: 1 }),
  pushdown: X('ترايسبس بوش داون بالحبل', 'Rope pushdown', 'i', 2.5, 'blue', { tri: 1 },
    ['ارفع البكرة لفوق وركّب الحبل.', 'خلّ كوعك ثابت بجنب جسمك.'], ['ادفع لتحت وافتح الحبل بالنهاية.', 'ارجع ببطء لين تصير يدك أعلى من كوعك.'], ['كوعك يتحرّك لقدّام.', 'الضغط بوزن جسمك.'], ['overhead_triceps'], 'افرد'),
  db_row: X('سحب دمبل بيد وحدة', 'One-arm dumbbell row', 'c', 2.5, 'yellow', { back: 1, bi: .5, rdelt: .5 },
    ['حط ركبتك ويدك على البنش، وظهرك مستقيم.', 'خلّ يدك الثانية نازلة لتحت تمامًا.'], ['اسحب بكوعك ناحية حوضك.', 'انزل ببطء لين يتمدّد ظهرك.'], ['لفّ الجذع مع السحبة.', 'السحب لفوق ناحية الكتف.'], ['chest_row', 'seated_row'], 'اسحب', { side: 1, each: 1 }),
  db_rear_fly: X('رفرفة خلفية بالدمبل', 'Bent-over rear delt fly', 'i', 1, 'yellow', { rdelt: 1, back: .25 },
    ['ارجع بحوضك وانحنِ وظهرك مستقيم.', 'يدينك نازلة وكوعك مثني شوي.'], ['افتح يدينك لبرّا لين مستوى كتفك.', 'انزل ببطء.'], ['أرجحة الجسم.', 'تكوير الظهر.'], ['reverse_pec'], 'افتح', { each: 1 }),
  db_curl: X('بايسبس دمبل واقفًا', 'Standing dumbbell curl', 'i', 2.5, 'yellow', { bi: 1 },
    ['اوقف وكفوفك لقدّام.', 'ثبّت كوعك بجنب جسمك.'], ['ارفع لين تعصر البايسبس.', 'انزل ببطء لين تنفرد يدك.'], ['أرجحة الظهر.', 'كوعك يتقدّم كثير.'], ['preacher', 'incline_curl'], 'ارفع', { each: 1 }),
  goblet_squat: X('سكوات بالدمبل', 'Goblet squat', 'c', 2.5, 'green', { quads: 1, glutes: .5 },
    ['امسك الدمبل عمودي قدّام صدرك.', 'رجولك أوسع من كتفك بشوي، وأصابعك لبرّا.'], ['انزل ببطء وصدرك مرفوع لأعمق نقطة.', 'ادفع بكامل قدمك واطلع.'], ['كعبك يرتفع.', 'ركبتك تدخل لجوّا.'], ['hack_squat', 'leg_press'], 'ادفع', { down: 1 }),
  db_rdl: X('رفعة رومانية بالدمبل', 'Dumbbell Romanian deadlift', 'c', 2.5, 'green', { hams: 1, glutes: .5, lowback: .5 },
    ['اوقف والدمبل قدّام فخذك.', 'اثنِ ركبتك شوي وثبّتها.'], ['ارجع بحوضك لورا، والدمبل قريب من رجلك، لين يتمدّد الفخذ الخلفي.', 'ادفع حوضك لقدّام واطلع.'], ['تكوير الظهر.', 'النزول بثني الركبة بدل الحوض.'], ['leg_curl', 'back_extension'], 'اطلع', { down: 1, each: 1 }),
  lying_leg_curl: X('ثني الأرجل منبطحًا', 'Lying leg curl', 'i', 5, 'green', { hams: 1 },
    ['انبطح وركبتك بخط محور الجهاز.', 'خلّ البكرة على أسفل ساقك فوق الكعب.'], ['اثنِ ركبتك واسحب كعبك ناحيتك.', 'انزل ببطء لين تنفرد رجلك تقريبًا.'], ['حوضك يرتفع عن المسند.', 'النزول بسرعة.'], ['leg_curl', 'db_rdl'], 'اثنِ'),
  leg_press_calf: X('سمانة على جهاز دفع الأرجل', 'Leg press calf raise', 'i', 10, 'green', { calves: 1 },
    ['مقدمة قدمك على الحافة السفلية للمنصة.', 'ركبتك شبه مفرودة، ولا تفك قفل الأمان.'], ['ادفع بمقدمة قدمك لأبعد نقطة.', 'ارجع ببطء لين تتمدّد السمانة.'], ['ثني الركبة مع الحركة.', 'قدمك تنزلق، ثبّتها زين.'], ['calf_standing'], 'ادفع'),
  cable_crunch: X('بطن بالكيبل', 'Kneeling cable crunch', 'i', 5, 'green', { abs: 1 },
    ['ارفع البكرة لفوق، وانزل على ركبك.', 'ثبّت الحبل بجنب راسك.'], ['لفّ ظهرك وقرّب كوعك من فخذك وازفر.', 'اطلع ببطء لين يتمدّد بطنك.'], ['السحب بيدينك.', 'الجلوس لورا على كعبك.'], ['ab_machine'], 'لفّ'),
  bb_hip_thrust: X('هيب ثرست بالبار', 'Barbell hip thrust', 'c', 5, 'black', { glutes: 1, hams: .5 },
    ['أسفل لوح كتفك على حافة البنش.', 'البار على حوضك فوق وسادة، وقدمك بعرض حوضك.'], ['ادفع بكعبك وارفع حوضك واعصر لحظة.', 'انزل ببطء.'], ['تقويس أسفل ظهرك فوق.', 'البنش يتحرّك، سنّده على جدار.'], ['hip_thrust'], 'ارفع')
};
// Clips by coaches who are men, checked by title and channel. An exercise with no clip that could be checked is left out.
export const CLIPS = {
  chest_press: ['zgP-UCKGe24', 'Colossus Fitness'], incline_press: ['ig0NyNlSce4', 'ScottHermanFitness'], shoulder_press: ['3R14MnZbcpw', 'Colossus Fitness'],
  pec_deck: ['3jYo5cMU3d4', 'Max Euceda'], lateral_cable: ['qitQHqNZbeM', 'Colossus Fitness'], overhead_triceps: ['GzmlxvSFE7A', 'Colossus Fitness'],
  chest_row: ['FU6YQawma2Q', 'Colossus Fitness'], pulldown_neutral: ['Gspnzli9v2Y', 'Colossus Fitness'], seated_row: ['7BkgqzC6WsM', 'Colossus Fitness'],
  reverse_pec: ['dC7jhEk-29A', 'Colossus Fitness'], preacher: ['M_uPvGrMx_o', 'ScottHermanFitness'], incline_curl: ['PAnypqTfEuU', 'Colossus Fitness'],
  hack_squat: ['fE5BWPy7uRc', 'Colossus Fitness'], leg_press: ['K5n2vg3oZa4', 'Colossus Fitness'], leg_extension: ['YyvSfVjQeL0', 'ScottHermanFitness'],
  leg_curl: ['ELOCsoDSmrg', 'ScottHermanFitness'], calf_standing: ['SVtg-1loH4c', 'Colossus Fitness'], db_bench: ['cZalRJCaw20', 'Colossus Fitness'],
  db_shoulder_press: ['vlFGTI5JzjI', 'Colossus Fitness'], db_lateral: ['gJ-Ykb3SDhg', 'Colossus Fitness'], db_curl: ['Jfp4b5Olc7A', 'Colossus Fitness'],
  cable_crunch: ['aBd6T01PBqw', 'Colossus Fitness']
};

const D = (key, ar, en, world, sub, ex) => ({ key, ar, en, world, sub, ex: ex.map(([id, sets, lo, hi]) => ({ id, sets, lo, hi })) });
export const PROGS = {
  3: { n: 3, tag: 'Full body', cycle: ['fulla', 0, 'fullb', 0, 'fullc', 0, 0], days: [
    D('fulla', 'كامل أ', 'Full body A', 'blue', ['فخذ', 'صدر', 'ظهر', 'كتف'], [['hack_squat', 3, 6, 10], ['chest_press', 3, 6, 10], ['chest_row', 3, 8, 12], ['leg_curl', 2, 8, 12], ['lateral_cable', 3, 12, 20]]),
    D('fullb', 'كامل ب', 'Full body B', 'yellow', ['صدر', 'ظهر', 'أرداف', 'كتف', 'بايسبس'], [['incline_press', 3, 6, 10], ['pulldown_neutral', 3, 8, 12], ['hip_thrust', 2, 8, 12], ['lateral_cable', 2, 12, 20], ['preacher', 2, 8, 12], ['ab_machine', 2, 10, 15]]),
    D('fullc', 'كامل ج', 'Full body C', 'green', ['فخذ', 'ظهر', 'صدر', 'ترايسبس', 'سمانة'], [['leg_press', 3, 8, 12], ['seated_row', 3, 8, 12], ['chest_press', 2, 8, 12], ['leg_curl', 2, 10, 15], ['overhead_triceps', 2, 10, 15], ['calf_standing', 2, 10, 15]])
  ] },
  5: { n: 5, tag: 'PPL / UL', cycle: ['push', 'pull', 'legsa', 0, 'upper', 'legsb', 0], days: [
    D('push', 'دفع', 'Push', 'blue', ['صدر', 'كتف', 'ترايسبس'], [['chest_press', 3, 6, 10], ['shoulder_press', 2, 8, 12], ['pec_deck', 2, 10, 15], ['lateral_cable', 3, 12, 20], ['overhead_triceps', 3, 10, 15]]),
    D('pull', 'سحب', 'Pull', 'yellow', ['ظهر', 'كتف خلفي', 'بايسبس'], [['chest_row', 3, 8, 12], ['pulldown_neutral', 3, 8, 12], ['seated_row', 2, 8, 12], ['reverse_pec', 2, 12, 20], ['preacher', 3, 8, 12]]),
    D('legsa', 'سفلي أ', 'Lower A', 'green', ['فخذ', 'سمانة', 'بطن'], [['hack_squat', 3, 6, 10], ['leg_extension', 3, 10, 15], ['leg_curl', 3, 8, 12], ['calf_standing', 2, 10, 15], ['ab_machine', 2, 10, 15]]),
    D('upper', 'علوي', 'Upper', 'white', ['صدر', 'ظهر', 'كتف', 'يدين'], [['incline_press', 3, 6, 10], ['seated_row', 3, 8, 12], ['pulldown_wide', 2, 8, 12], ['lateral_cable', 2, 12, 20], ['overhead_triceps', 2, 10, 15], ['incline_curl', 2, 10, 15]]),
    D('legsb', 'سفلي ب', 'Lower B', 'black', ['فخذ', 'أرداف', 'سمانة', 'بطن'], [['leg_press', 3, 8, 12], ['hip_thrust', 2, 8, 12], ['leg_curl', 2, 10, 15], ['back_extension', 2, 10, 15], ['calf_standing', 2, 10, 15], ['ab_machine', 2, 10, 15]])
  ] },
  4: { n: 4, tag: 'Anterior / Posterior', cycle: ['anta', 'posta', 0, 'antb', 'postb', 0, 0], days: [
    D('anta', 'أمامي أ', 'Anterior A', 'blue', ['فخذ أمامي', 'صدر', 'كتف', 'ترايسبس'], [['hack_squat', 3, 6, 10], ['chest_press', 3, 6, 10], ['shoulder_press', 2, 8, 12], ['lateral_cable', 3, 12, 20], ['overhead_triceps', 2, 10, 15], ['ab_machine', 2, 10, 15]]),
    D('posta', 'خلفي أ', 'Posterior A', 'yellow', ['ظهر', 'أرداف', 'فخذ خلفي', 'بايسبس'], [['chest_row', 3, 8, 12], ['pulldown_neutral', 3, 8, 12], ['hip_thrust', 3, 8, 12], ['leg_curl', 2, 10, 15], ['preacher', 2, 8, 12], ['calf_standing', 2, 10, 15]]),
    D('antb', 'أمامي ب', 'Anterior B', 'green', ['صدر', 'فخذ أمامي', 'كتف', 'ترايسبس'], [['incline_press', 3, 6, 10], ['leg_press', 2, 8, 12], ['leg_extension', 2, 10, 15], ['pec_deck', 2, 10, 15], ['lateral_cable', 2, 12, 20], ['overhead_triceps', 2, 10, 15], ['ab_machine', 2, 10, 15]]),
    D('postb', 'خلفي ب', 'Posterior B', 'white', ['ظهر', 'فخذ خلفي', 'أسفل الظهر', 'بايسبس'], [['seated_row', 3, 8, 12], ['pulldown_wide', 3, 8, 12], ['leg_curl', 2, 8, 12], ['back_extension', 3, 10, 15], ['incline_curl', 2, 10, 15], ['calf_standing', 2, 10, 15]])
  ] }
};
export const REST = { c: 135, i: 75 }; // seconds

// About the most a person with a few months of training lifts once, in kg: [man, woman]. Rounded from the public strength tables at strengthlevel.com,
// and from a like exercise where they have none. Only a place to start: the first set corrects it.
export const BASE = {
  chest_press: [56, 22], flat_press: [60, 25], incline_press: [48, 20], shoulder_press: [45, 18], pec_deck: [55, 24], lateral_cable: [9, 5], overhead_triceps: [25, 12],
  chest_row: [60, 30], pulldown_neutral: [62, 33], pulldown_wide: [58, 31], reverse_pec: [36, 17], preacher: [34, 15], seated_row: [60, 32], incline_curl: [12, 6],
  hack_squat: [80, 42], leg_extension: [60, 34], leg_curl: [50, 30], calf_standing: [74, 44], ab_machine: [45, 27], back_machine: [58, 24], leg_press: [140, 80], hip_thrust: [80, 55],
  db_bench: [24, 10], db_incline_press: [22, 10], db_shoulder_press: [18, 8], db_fly: [13, 6], db_lateral: [8, 4], pushdown: [29, 14], db_row: [29, 14], db_rear_fly: [8, 4], db_curl: [14, 7],
  goblet_squat: [30, 19], db_rdl: [26, 16], lying_leg_curl: [40, 22], leg_press_calf: [120, 70], cable_crunch: [45, 30], bb_hip_thrust: [76, 55]
};
// Share of his own weight that moves with the load. It makes the next plate a smaller step than the number on it says.
export const OWN = {
  hack_squat: .5, goblet_squat: .7, leg_press: .1, hip_thrust: .35, bb_hip_thrust: .45, calf_standing: .9, leg_press_calf: .05, back_extension: .45, back_machine: .15, db_rdl: .5, ab_machine: .15, cable_crunch: .1,
  lateral_cable: .025, db_lateral: .025, db_rear_fly: .025, reverse_pec: .025, pec_deck: .03, db_fly: .03, preacher: .012, incline_curl: .012, db_curl: .012, overhead_triceps: .012, pushdown: .012,
  leg_extension: .035, leg_curl: .03, lying_leg_curl: .03
};
