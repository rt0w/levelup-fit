// Local food database (Omani / Gulf + common gym foods).
// Values are per 100 g (or 100 ml for drinks). Add a food by adding one line to FOODS.
import type { Macros, PortionOption } from './types'

export interface Food {
  id: string
  name: string
  /** words people say for this food; matched after normalizeArabic() */
  aliases: string[]
  per100: Macros
  /** default unit when the user gives a number without a unit */
  unit: string
  /** grams per unit for every unit this food can be measured in */
  units: Record<string, number>
  /** small / medium / large portion, in `unit` */
  sizes: [number, number, number]
}

const m = (kcal: number, protein: number, carbs: number, fat: number): Macros => ({ kcal, protein, carbs, fat })

const F = (
  id: string,
  name: string,
  aliases: string[],
  per100: Macros,
  unit: string,
  units: Record<string, number>,
  sizes: [number, number, number],
): Food => ({ id, name, aliases, per100, unit, units: { g: 1, ...units }, sizes })

const PLATE = { صحن: 250 }

export const FOODS: Food[] = [
  // --- Omani & Gulf dishes ---
  F('arsiya', 'عرسية', ['عرسيه', 'عرسية'], m(150, 8, 18, 5), 'صحن', { صحن: 300, ملعقة: 20 }, [0.6, 1, 1.5]),
  F('harees', 'هريس', ['هريس', 'هريسه'], m(140, 8, 17, 4.5), 'صحن', { صحن: 300 }, [0.6, 1, 1.5]),
  F('shuwa', 'شوا', ['شوا', 'شواء عماني'], m(230, 24, 2, 14), 'g', { قطعة: 120, صحن: 250 }, [120, 200, 300]),
  F('majboos_chicken', 'مكبوس دجاج', ['مكبوس دجاج', 'مجبوس دجاج', 'كبسه دجاج', 'مكبوس', 'مجبوس', 'كبسه'], m(170, 9, 22, 5), 'صحن', { صحن: 400 }, [0.6, 1, 1.4]),
  F('majboos_meat', 'مكبوس لحم', ['مكبوس لحم', 'مجبوس لحم', 'كبسه لحم'], m(190, 9, 21, 8), 'صحن', { صحن: 400 }, [0.6, 1, 1.4]),
  F('biryani', 'برياني', ['برياني', 'برياني دجاج'], m(180, 8, 23, 6.5), 'صحن', { صحن: 400 }, [0.6, 1, 1.4]),
  F('maqbous_fish', 'مقلي سمك', ['سمك مقلي'], m(230, 20, 8, 13), 'g', { قطعة: 120 }, [100, 150, 250]),
  F('mishkak', 'مشاكيك', ['مشاكيك', 'مشكاك', 'سيخ'], m(220, 22, 4, 13), 'سيخ', { سيخ: 50 }, [2, 4, 6]),
  F('rakhal', 'خبز رخال', ['رخال', 'خبز رخال', 'خبز عماني'], m(280, 8, 55, 3), 'حبة', { حبة: 35 }, [1, 2, 3]),
  F('khubz_arabi', 'خبز عربي', ['خبز عربي', 'خبز لبناني', 'خبز', 'خبزه'], m(275, 9, 55, 1.2), 'حبة', { حبة: 60 }, [0.5, 1, 2]),
  F('chapati', 'جباتي', ['جباتي', 'شباتي', 'تشباتي', 'باراتا', 'براتا'], m(300, 7, 45, 10), 'حبة', { حبة: 60 }, [1, 2, 3]),
  F('dates', 'تمر', ['تمر', 'تمرات', 'تمرة', 'تمره'], m(282, 2.5, 75, 0.4), 'حبة', { حبة: 10 }, [3, 5, 7]),
  F('omani_coffee', 'قهوة عمانية', ['قهوه عمانيه', 'قهوه عربيه', 'قهوه'], m(5, 0.2, 0.8, 0.1), 'فنجان', { فنجان: 30 }, [2, 4, 6]),
  F('karak', 'شاي كرك', ['كرك', 'شاي كرك', 'شاي حليب', 'شاي بحليب'], m(47, 1.5, 7, 1.5), 'كوب', { كوب: 150 }, [0.7, 1, 1.5]),
  F('tea', 'شاي', ['شاي', 'شاهي'], m(16, 0, 4, 0), 'كوب', { كوب: 150 }, [0.7, 1, 1.5]),
  F('laban', 'لبن', ['لبن', 'لبن عيران', 'روب'], m(45, 3.3, 4.8, 1.5), 'ml', { علبة: 250, كوب: 250 }, [180, 250, 360]),
  F('halwa', 'حلوى عمانية', ['حلوي', 'حلوى عمانيه', 'حلوي عمانيه'], m(370, 1.5, 55, 16), 'g', { ملعقة: 25, صحن: 80 }, [25, 50, 80]),
  F('foul', 'فول', ['فول', 'فول مدمس'], m(110, 8, 15, 2), 'صحن', { صحن: 250 }, [0.6, 1, 1.4]),
  F('hummus', 'حمص', ['حمص'], m(170, 8, 14, 10), 'g', { صحن: 150, ملعقة: 20 }, [60, 120, 180]),
  F('falafel', 'فلافل', ['فلافل', 'طعميه'], m(333, 13, 32, 18), 'حبة', { حبة: 17 }, [3, 5, 8]),
  F('shawarma', 'شاورما دجاج', ['شاورما', 'شاورما دجاج', 'شورما'], m(220, 12, 22, 9), 'حبة', { حبة: 250 }, [1, 1, 2]),
  F('samosa', 'سمبوسة', ['سمبوسه', 'سمبوسة', 'سنبوسه'], m(300, 6, 28, 18), 'حبة', { حبة: 40 }, [2, 4, 6]),
  F('dal', 'دال (عدس)', ['دال', 'عدس', 'شوربه عدس'], m(116, 9, 20, 0.4), 'صحن', { صحن: 250, كوب: 200 }, [0.6, 1, 1.4]),
  F('saloona', 'صالونة', ['صالونه', 'مرق', 'ايدام'], m(90, 6, 6, 4.5), 'صحن', { صحن: 300 }, [0.6, 1, 1.4]),

  // --- staples ---
  F('rice', 'رز أبيض مطبوخ', ['رز', 'ارز', 'عيش', 'رز ابيض'], m(130, 2.7, 28, 0.3), 'g', { صحن: 200, كوب: 160, ملعقة: 25 }, [120, 200, 300]),
  F('pasta', 'معكرونة مطبوخة', ['معكرونه', 'مكرونه', 'باستا', 'سباغيتي'], m(158, 5.8, 31, 0.9), 'g', PLATE, [150, 250, 350]),
  F('oats', 'شوفان', ['شوفان'], m(389, 17, 66, 7), 'g', { كوب: 80, ملعقة: 10 }, [40, 60, 80]),
  F('toast', 'خبز توست', ['توست', 'خبز توست'], m(265, 9, 49, 3.2), 'شريحة', { شريحة: 28 }, [1, 2, 4]),
  F('potato_fries', 'بطاطس مقلية', ['بطاطس مقليه', 'فرايز', 'بطاطس', 'بطاط'], m(312, 3.4, 41, 15), 'g', { صحن: 150, علبة: 120 }, [80, 120, 180]),
  F('sweet_potato', 'بطاطا حلوة', ['بطاطا حلوه', 'بطاط حلو'], m(90, 2, 21, 0.1), 'g', { حبة: 150 }, [100, 150, 250]),

  // --- protein ---
  F('chicken_breast', 'دجاج مشوي (صدر)', ['صدر دجاج', 'دجاج مشوي', 'دجاج', 'جاج', 'صدور دجاج'], m(165, 31, 0, 3.6), 'g', { قطعة: 150, صحن: 200 }, [100, 150, 220]),
  F('chicken_thigh', 'دجاج (أفخاذ)', ['فخذ دجاج', 'افخاذ دجاج', 'ورك'], m(209, 26, 0, 10.9), 'g', { قطعة: 120 }, [100, 150, 220]),
  F('beef', 'لحم بقر مطبوخ', ['لحم بقر', 'لحم', 'ستيك', 'لحمه'], m(250, 26, 0, 15), 'g', { قطعة: 150 }, [100, 150, 250]),
  F('lamb', 'لحم غنم مطبوخ', ['لحم غنم', 'غنم', 'ضان', 'لحم ضان'], m(258, 25, 0, 17), 'g', { قطعة: 150 }, [100, 150, 250]),
  F('fish', 'سمك مشوي', ['سمك مشوي', 'سمك', 'كنعد', 'هامور', 'سالمون'], m(130, 26, 0, 2.5), 'g', { قطعة: 150 }, [100, 150, 250]),
  F('tuna', 'تونة', ['تونه', 'تونة'], m(116, 26, 0, 1), 'علبة', { علبة: 120 }, [0.5, 1, 2]),
  F('egg', 'بيض', ['بيض', 'بيضه', 'بيضات', 'بيضة'], m(155, 13, 1.1, 11), 'حبة', { حبة: 50 }, [1, 2, 4]),
  F('egg_white', 'بياض بيض', ['بياض بيض', 'بياض'], m(52, 11, 0.7, 0.2), 'حبة', { حبة: 33 }, [2, 4, 6]),
  F('whey', 'بروتين واي', ['بروتين', 'واي', 'سكوب بروتين', 'شيك بروتين'], m(400, 80, 8, 6), 'سكوب', { سكوب: 30 }, [1, 1, 2]),
  F('burger', 'برجر', ['برجر', 'برغر', 'همبرجر'], m(250, 13, 24, 11), 'حبة', { حبة: 220 }, [1, 1, 2]),
  F('pizza', 'بيتزا', ['بيتزا', 'بيتزه'], m(266, 11, 33, 10), 'شريحة', { شريحة: 110 }, [1, 2, 4]),

  // --- dairy ---
  F('milk', 'حليب كامل الدسم', ['حليب', 'حليب كامل'], m(61, 3.2, 4.8, 3.3), 'ml', { كوب: 250, علبة: 200 }, [150, 250, 400]),
  F('milk_low', 'حليب قليل الدسم', ['حليب قليل الدسم', 'حليب لايت'], m(42, 3.4, 5, 1), 'ml', { كوب: 250 }, [150, 250, 400]),
  F('yogurt', 'زبادي', ['زبادي', 'روب زبادي'], m(61, 3.5, 4.7, 3.3), 'علبة', { علبة: 170 }, [0.6, 1, 2]),
  F('greek_yogurt', 'زبادي يوناني', ['زبادي يوناني', 'يوناني'], m(97, 9, 3.6, 5), 'علبة', { علبة: 170 }, [0.6, 1, 2]),
  F('labneh', 'لبنة', ['لبنه', 'لبنة'], m(175, 8, 4, 14), 'ملعقة', { ملعقة: 30 }, [1, 2, 4]),
  F('cheese', 'جبن', ['جبن', 'جبنه', 'شيدر', 'جبن شيدر'], m(403, 25, 1.3, 33), 'شريحة', { شريحة: 20 }, [1, 2, 3]),

  // --- fruit & veg ---
  F('salad', 'سلطة خضار', ['سلطه', 'سلطة', 'سلطه خضار', 'خضار'], m(25, 1, 4, 0.2), 'صحن', { صحن: 180 }, [0.5, 1, 1.5]),
  F('banana', 'موز', ['موز', 'موزه', 'موزة'], m(89, 1.1, 23, 0.3), 'حبة', { حبة: 120 }, [1, 1, 2]),
  F('apple', 'تفاح', ['تفاح', 'تفاحه', 'تفاحة'], m(52, 0.3, 14, 0.2), 'حبة', { حبة: 180 }, [1, 1, 2]),
  F('orange', 'برتقال', ['برتقال', 'برتقاله'], m(47, 0.9, 12, 0.1), 'حبة', { حبة: 150 }, [1, 1, 2]),
  F('mango', 'مانجو', ['مانجو', 'همبا', 'امبا'], m(60, 0.8, 15, 0.4), 'حبة', { حبة: 250 }, [0.5, 1, 1.5]),

  // --- fats, nuts, extras ---
  F('almonds', 'لوز', ['لوز'], m(579, 21, 22, 50), 'g', { حفنة: 28, حبة: 1.2 }, [15, 28, 45]),
  F('peanut_butter', 'زبدة فول سوداني', ['زبده فول سوداني', 'زبده فول', 'بينات بتر'], m(588, 25, 20, 50), 'ملعقة', { ملعقة: 16 }, [1, 2, 3]),
  F('olive_oil', 'زيت زيتون', ['زيت زيتون', 'زيت'], m(884, 0, 0, 100), 'ملعقة', { ملعقة: 14 }, [0.5, 1, 2]),
  F('sugar', 'سكر', ['سكر'], m(400, 0, 100, 0), 'ملعقة', { ملعقة: 4 }, [1, 2, 3]),
  F('honey', 'عسل', ['عسل'], m(304, 0.3, 82, 0), 'ملعقة', { ملعقة: 21 }, [1, 1, 2]),

  // --- drinks ---
  F('soda', 'مشروب غازي', ['بيبسي', 'كولا', 'ببسي', 'سفن', 'مشروب غازي', 'كوكاكولا'], m(42, 0, 10.6, 0), 'علبة', { علبة: 330 }, [0.5, 1, 1.5]),
  F('juice', 'عصير برتقال', ['عصير', 'عصير برتقال'], m(45, 0.7, 10.4, 0.2), 'كوب', { كوب: 250 }, [0.6, 1, 1.5]),
  F('coffee_latte', 'لاتيه', ['لاتيه', 'لاتي', 'كابتشينو', 'كابتشينو'], m(54, 3, 5, 2.4), 'كوب', { كوب: 350 }, [0.7, 1, 1.4]),
]

/** Normalise Arabic so spelling variants match: hamza, taa marbuta, alef maqsura, diacritics, digits. */
export function normalizeArabic(s: string): string {
  return s
    .replace(/[ً-ٰٟـ]/g, '') // diacritics + tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/٫/g, '.')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

// ---- user's own foods (from the "أكلة جديدة" form), registered at runtime ----
let EXTRA: Food[] = []
let version = 0
export function setExtraFoods(list: Food[]) { EXTRA = list; version++ }
export const foodsVersion = () => version
/** custom foods first, so the user's values win over the built-in ones */
export const allFoods = (): Food[] => [...EXTRA, ...FOODS]

export function customToFood(c: { id: string; name: string; aliases: string[]; unit: string; gramsPerUnit: number; perUnit: Macros }): Food {
  const f = 100 / (c.gramsPerUnit || 100)
  const per100: Macros = { kcal: c.perUnit.kcal * f, protein: c.perUnit.protein * f, carbs: c.perUnit.carbs * f, fat: c.perUnit.fat * f }
  const isMass = c.unit === 'g' || c.unit === 'ml'
  return {
    id: 'custom:' + c.id, name: c.name, aliases: [c.name, ...c.aliases], per100, unit: c.unit,
    units: { g: 1, [c.unit]: isMass ? 1 : c.gramsPerUnit || 100 },
    sizes: isMass ? [Math.round(c.gramsPerUnit * 0.5), c.gramsPerUnit, Math.round(c.gramsPerUnit * 1.5)] : [0.5, 1, 2],
  }
}

export function findFoodByName(name: string): Food | undefined {
  const n = normalizeArabic(name)
  const FOODS = allFoods()
  return (
    FOODS.find((f) => normalizeArabic(f.name) === n || f.aliases.some((a) => normalizeArabic(a) === n)) ??
    FOODS.find((f) => f.aliases.some((a) => n.includes(normalizeArabic(a))))
  )
}

export function portionOptionsFor(food: Food): PortionOption[] {
  const [s, md, l] = food.sizes
  const u = food.unit
  const fmt = (q: number) => (u === 'g' || u === 'ml' ? `${q}${u === 'g' ? 'g' : 'ml'}` : `${q} ${u}`)
  return [
    { label: `صغير ${fmt(s)}`, qty: s, unit: u },
    { label: `وسط ${fmt(md)}`, qty: md, unit: u },
    { label: `كبير ${fmt(l)}`, qty: l, unit: u },
  ]
}
