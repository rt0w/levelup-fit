// Offline parser: turns "تغديت صحن رز مع 150 جرام دجاج وشربت لبن" into meal items
// using the local food database. Used when there is no API key, and as a safety net
// when the AI call fails. The AI parser (ai.ts) returns the same ParsedMeal shape.
import { allFoods, foodsVersion, normalizeArabic, portionOptionsFor, type Food } from './foods'
import type { Confidence, MealItem, MealType } from './types'
import { uid } from './uid'

export interface ParsedMeal {
  type: MealType
  items: MealItem[]
  /** words the parser could not understand (shown to the user) */
  unknown: string[]
  engine: 'local' | 'ai'
}

const NUMBER_WORDS: Record<string, number> = {
  نص: 0.5, نصف: 0.5, ربع: 0.25, ثلث: 0.33,
  واحد: 1, وحده: 1, وحد: 1,
  اثنين: 2, اثنان: 2, ثنين: 2, ثنتين: 2, اثنتين: 2,
  ثلاث: 3, ثلاثه: 3, ثلث_: 3, اربع: 4, اربعه: 4, خمس: 5, خمسه: 5, ست: 6, سته: 6,
  سبع: 7, سبعه: 7, ثمان: 8, ثمانيه: 8, ثمانية: 8, تسع: 9, تسعه: 9, عشر: 10, عشره: 10,
  مية: 100, ميه: 100, مايه: 100, مئه: 100, ميتين: 200, ثلاثميه: 300, ثلاثمية: 300, اربعميه: 400, خمسميه: 500,
}

/** spoken unit → [canonical unit, implied count] */
const UNIT_WORDS: Record<string, [string, number]> = {
  جرام: ['g', 1], جم: ['g', 1], غرام: ['g', 1], قرام: ['g', 1], غ: ['g', 1], g: ['g', 1], جرامات: ['g', 1], غرامات: ['g', 1],
  مل: ['ml', 1], ملي: ['ml', 1], ml: ['ml', 1], مليلتر: ['ml', 1], لتر: ['ml', 1000],
  صحن: ['صحن', 1], صحون: ['صحن', 1], طبق: ['صحن', 1], صحنين: ['صحن', 2],
  كوب: ['كوب', 1], كاس: ['كوب', 1], كاسه: ['كوب', 1], بياله: ['كوب', 1], مج: ['كوب', 1], كوبين: ['كوب', 2], كاسين: ['كوب', 2], اكواب: ['كوب', 1],
  حبه: ['حبة', 1], حبات: ['حبة', 1], حبتين: ['حبة', 2], قطعه: ['قطعة', 1], قطع: ['قطعة', 1], قطعتين: ['قطعة', 2],
  ملعقه: ['ملعقة', 1], ملاعق: ['ملعقة', 1], ملعقتين: ['ملعقة', 2], معلقه: ['ملعقة', 1],
  علبه: ['علبة', 1], علب: ['علبة', 1], علبتين: ['علبة', 2], كرتون: ['علبة', 1],
  شريحه: ['شريحة', 1], شرايح: ['شريحة', 1], شريحتين: ['شريحة', 2],
  فنجان: ['فنجان', 1], فناجين: ['فنجان', 1], فنجانين: ['فنجان', 2],
  سكوب: ['سكوب', 1], سكوبين: ['سكوب', 2], حفنه: ['حفنة', 1], كمشه: ['حفنة', 1],
  سيخ: ['سيخ', 1], اسياخ: ['سيخ', 1], سيخين: ['سيخ', 2], ساندويش: ['حبة', 1], ساندويتش: ['حبة', 1],
}

/** fallback grams when a food doesn't define the unit the user said */
export const GENERIC_UNIT_GRAMS: Record<string, number> = {
  صحن: 250, كوب: 240, حبة: 100, قطعة: 100, ملعقة: 15, علبة: 250, شريحة: 30, فنجان: 30, سكوب: 30, حفنة: 28, سيخ: 50,
}

const SIZE_WORDS: Record<string, 0 | 1 | 2> = {
  صغير: 0, صغيره: 0, شوي: 0, شويه: 0, قليل: 0,
  وسط: 1, متوسط: 1, متوسطه: 1, عادي: 1,
  كبير: 2, كبيره: 2, واجد: 2, وايد: 2,
}

const FILLER = new Set(['مع', 'و', 'في', 'من', 'على', 'او', 'ثم', 'بعدين', 'وبعدين', 'اكلت', 'تغديت', 'تعشيت', 'فطرت', 'شربت', 'كليت', 'اليوم', 'الصبح', 'العصر', 'الليل', 'انا', 'حق', 'فيه', 'ومعه', 'ومعها', 'معه', 'معها', 'كان', 'بس', 'تقريبا', 'يعني', 'سناك', 'غدا', 'غداء', 'عشا', 'عشاء', 'فطور', 'ريوق'])

interface AliasEntry { tokens: string[]; food: Food }
let ALIASES: AliasEntry[] = []
let ALIAS_WORDS = new Set<string>()
let builtFor = -1
/** rebuilt whenever the user adds/removes a custom food */
function ensureAliases() {
  if (builtFor === foodsVersion()) return
  builtFor = foodsVersion()
  ALIASES = allFoods().flatMap((food) =>
    [food.name, ...food.aliases].map((a) => ({ tokens: normalizeArabic(a).replace(/[()]/g, '').split(' ').filter(Boolean), food })),
  ).filter((a) => a.tokens.length)
    // longest first; on ties the earlier food (custom foods come first) wins thanks to a stable sort
    .sort((a, b) => b.tokens.length - a.tokens.length || b.tokens.join('').length - a.tokens.join('').length)
  ALIAS_WORDS = new Set(ALIASES.flatMap((a) => a.tokens))
}

function isKnownWord(t: string): boolean {
  return ALIAS_WORDS.has(t) || t in UNIT_WORDS || t in NUMBER_WORDS || t in SIZE_WORDS || FILLER.has(t)
}

/** strip conjunction و / article ال / preposition ب when the rest is a known word */
function cleanToken(raw: string): string {
  let t = raw
  for (let i = 0; i < 3; i++) {
    if (isKnownWord(t) || /^\d/.test(t)) return t
    if (t.length > 2 && t.startsWith('و')) { t = t.slice(1); continue }
    if (t.length > 3 && t.startsWith('ال')) { t = t.slice(2); continue }
    if (t.length > 3 && t.startsWith('بال')) { t = t.slice(3); continue }
    if (t.length > 2 && t.startsWith('ب') && isKnownWord(t.slice(1))) { t = t.slice(1); continue }
    break
  }
  return t
}

export function tokenize(text: string): string[] {
  ensureAliases()
  return normalizeArabic(text)
    .replace(/(\d)([^\d\s.])/g, '$1 $2') // "200جرام" → "200 جرام"
    .replace(/[،,+.!?؟:;\-–—"“”'()]/g, (c) => (c === '.' ? '.' : ' '))
    .split(/\s+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ''))
    .filter(Boolean)
    .map(cleanToken)
}

interface Quantity { qty?: number; unit?: string; size?: 0 | 1 | 2; implied?: number }

function readQuantity(tokens: string[]): Quantity {
  const q: Quantity = {}
  for (const t of tokens) {
    if (/^\d+(\.\d+)?$/.test(t)) q.qty = (q.qty ?? 0) + parseFloat(t)
    else if (t in NUMBER_WORDS) q.qty = (q.qty ?? 0) + NUMBER_WORDS[t]
    else if (t in UNIT_WORDS) {
      const [u, n] = UNIT_WORDS[t]
      q.unit = u
      if (n !== 1) q.implied = n
      else if (u === 'ml' && t === 'لتر') q.implied = 1000
    } else if (t in SIZE_WORDS) q.size = SIZE_WORDS[t]
  }
  return q
}

function buildItem(food: Food, q: Quantity, impliedQty?: number): MealItem {
  let qty: number | null = null
  let unit = food.unit
  let confidence: Confidence = 'low'
  let gramsPerUnit = food.units[unit] ?? 1

  if (q.unit) {
    unit = q.unit === 'ml' && food.unit !== 'ml' && !food.units.ml ? 'g' : q.unit
    if (unit === 'ml') gramsPerUnit = 1
    else gramsPerUnit = food.units[unit] ?? GENERIC_UNIT_GRAMS[unit] ?? 1
    if (q.unit === 'ml' && q.implied === 1000) { qty = (q.qty ?? 1) * 1000; confidence = 'high' }
    else qty = (q.qty ?? 1) * (q.implied ?? 1)
    if (q.size !== undefined) qty *= [0.7, 1, 1.4][q.size]
    confidence = unit === 'g' || unit === 'ml' ? 'high' : food.units[unit] ? 'medium' : 'low'
    if (q.qty !== undefined && confidence === 'medium' && ['حبة', 'شريحة', 'علبة', 'سكوب', 'فنجان', 'سيخ'].includes(unit)) confidence = 'high'
  } else if (q.qty !== undefined || impliedQty) {
    qty = q.qty ?? impliedQty ?? 1
    // "2 رز" makes little sense in grams → treat small numbers as the food's natural portion
    if ((food.unit === 'g' || food.unit === 'ml') && qty < 10) {
      const alt = Object.keys(food.units).find((u) => u !== 'g' && u !== 'ml')
      if (alt) { unit = alt; gramsPerUnit = food.units[alt] }
    }
    confidence = 'medium'
  } else if (q.size !== undefined) {
    qty = food.sizes[q.size]
    confidence = 'medium'
  }

  return {
    id: uid(),
    name: food.name,
    qty: qty === null ? null : Math.round(qty * 100) / 100,
    unit,
    gramsPerUnit,
    per100: { ...food.per100 },
    confidence,
    portionOptions: portionOptionsFor(food),
    units: food.units,
    note: qty === null ? 'ما ذكرت الكمية — كم أكلت؟' : undefined,
  }
}

export function guessMealType(text: string, now = new Date()): MealType {
  const n = normalizeArabic(text)
  if (/فطرت|فطور|ريوق|ريقت/.test(n)) return 'breakfast'
  if (/تغديت|غدا|غداء/.test(n)) return 'lunch'
  if (/تعشيت|عشا|عشاء/.test(n)) return 'dinner'
  if (/سناك|تصبيره|خفيف/.test(n)) return 'snack'
  const h = now.getHours()
  if (h >= 4 && h < 11) return 'breakfast'
  if (h >= 11 && h < 16) return 'lunch'
  if (h >= 18 && h < 24) return 'dinner'
  return 'snack'
}

export function parseMealLocal(text: string, now = new Date()): ParsedMeal {
  const tokens = tokenize(text)
  type Match = { food: Food; start: number; end: number; implied?: number }
  const matches: Match[] = []

  for (let i = 0; i < tokens.length; ) {
    const hit = ALIASES.find((a) => a.tokens.every((t, k) => tokens[i + k] === t))
    if (hit) {
      matches.push({ food: hit.food, start: i, end: i + hit.tokens.length })
      i += hit.tokens.length
      continue
    }
    // dual: بيضتين / تفاحتين / تمرتين → 2 × food
    const t = tokens[i]
    if (t.endsWith('تين') && t.length > 4) {
      const stem = t.slice(0, -3)
      const dual = ALIASES.find((a) => a.tokens.length === 1 && (a.tokens[0] === stem + 'ه' || a.tokens[0] === stem))
      if (dual) { matches.push({ food: dual.food, start: i, end: i + 1, implied: 2 }); i++; continue }
    }
    i++
  }

  const items: MealItem[] = []
  const isQtyToken = (t: string) => /^\d/.test(t) || t in NUMBER_WORDS || t in UNIT_WORDS || t in SIZE_WORDS
  let cursor = 0 // tokens before this index were already used by the previous food
  matches.forEach((mt, idx) => {
    const nextStart = idx < matches.length - 1 ? matches[idx + 1].start : tokens.length
    const before = tokens.slice(Math.max(cursor, mt.start - 3), mt.start)
    const afterWin = tokens.slice(mt.end, Math.min(nextStart, mt.end + 3))
    // only the leading run of quantity words right after the food belongs to it
    let n = 0
    while (n < afterWin.length && (isQtyToken(afterWin[n]) || FILLER.has(afterWin[n]))) n++
    const after = afterWin.slice(0, n)
    let q = mt.implied ? {} : readQuantity(before)
    let usedAfter = false
    if (mt.implied) {
      // "بيضتين" already carries its count
    } else if (q.qty === undefined && !q.unit && q.size === undefined) {
      const a = readQuantity(after)
      // a bare number after a food usually belongs to the next food, so require a unit or size
      if (a.unit || a.size !== undefined) { q = a; usedAfter = true }
    } else if (!q.unit) {
      const a = readQuantity(after)
      if (a.unit && a.qty === undefined) { q.unit = a.unit; usedAfter = true }
    }
    cursor = usedAfter ? mt.end + n : mt.end
    items.push(buildItem(mt.food, q, mt.implied))
  })

  const used = new Set<number>()
  matches.forEach((mt) => { for (let k = mt.start; k < mt.end; k++) used.add(k) })
  const unknown = tokens.filter((t, i) => !used.has(i) && !isKnownWord(t) && !/^\d/.test(t) && t.length > 2)

  return { type: guessMealType(text, now), items, unknown, engine: 'local' }
}

/** Read just an amount from a short answer like "250 مل" / "صحن كبير" / "حبتين". */
export function parseQuantityAnswer(text: string): { qty?: number; unit?: string; size?: 0 | 1 | 2 } {
  const q = readQuantity(tokenize(text))
  const qty = q.qty !== undefined || q.implied ? (q.qty ?? 1) * (q.implied ?? 1) : undefined
  return { qty, unit: q.unit, size: q.size }
}
