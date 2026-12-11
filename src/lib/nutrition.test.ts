import { describe, expect, it } from 'vitest'
import { bmr, computeTargets, mealTotals, weeklyChange } from './nutrition'
import { parseMealLocal } from './localParser'
import type { Profile } from './types'

const me: Profile = { id: 'me', name: 'test', age: 22, heightCm: 168, weightKg: 98, sex: 'male', activity: 'moderate', goal: 'recomp', pace: 'fast', createdAt: '' }

describe('targets', () => {
  it('computes BMR (Mifflin)', () => expect(Math.round(bmr(me))).toBe(1925))
  it('computes daily targets for the user', () => {
    expect(computeTargets(me)).toEqual({ kcal: 2000, protein: 180, carbs: 175, fat: 65, waterL: 3.5 })
  })
  it('expects ~1kg/week loss', () => expect(weeklyChange(me)).toBeCloseTo(-0.9, 1))
  it('respects overrides', () => expect(computeTargets({ ...me, overrides: { protein: 200 } }).protein).toBe(200))
})

describe('local parser', () => {
  it('parses the lunch example and flags missing quantities', () => {
    const r = parseMealLocal('تغديت صحن رز مع دجاج مشوي وسلطة وشربت لبن')
    expect(r.type).toBe('lunch')
    expect(r.items.map((i) => i.name)).toEqual(['رز أبيض مطبوخ', 'دجاج مشوي (صدر)', 'سلطة خضار', 'لبن'])
    expect(r.items[0]).toMatchObject({ qty: 1, unit: 'صحن', gramsPerUnit: 200 })
    expect(r.items[1].qty).toBeNull()
    expect(r.items[3].qty).toBeNull()
  })
  it('reads grams, Arabic digits and number words', () => {
    const r = parseMealLocal('اكلت ١٥٠ جرام صدر دجاج و ثلاث بيضات وخبز رخال حبتين')
    expect(r.items[0]).toMatchObject({ name: 'دجاج مشوي (صدر)', qty: 150, unit: 'g', confidence: 'high' })
    expect(r.items[1]).toMatchObject({ name: 'بيض', qty: 3, unit: 'حبة' })
    expect(r.items[2]).toMatchObject({ name: 'خبز رخال', qty: 2, unit: 'حبة' })
    expect(mealTotals(r.items).kcal).toBe(Math.round(165 * 1.5) + Math.round(155 * 1.5) + Math.round(280 * 0.7))
  })
  it('handles duals and Omani dishes', () => {
    const r = parseMealLocal('فطرت عرسية صحن كبير وبيضتين وفنجانين قهوة مع خمس تمرات')
    expect(r.type).toBe('breakfast')
    expect(r.items.map((i) => [i.name, i.qty])).toEqual([['عرسية', 1.4], ['بيض', 2], ['قهوة عمانية', 2], ['تمر', 5]])
  })
  it('reports words it does not know', () => {
    const r = parseMealLocal('اكلت كنافة و موزة')
    expect(r.items.map((i) => i.name)).toEqual(['موز'])
    expect(r.unknown).toContain('كنافه')
  })
})

import { customToFood, setExtraFoods } from './foods'
describe('custom foods', () => {
  it('are recognised after being registered, with per-portion values', () => {
    expect(parseMealLocal('اكلت قطعتين كنافة').items).toHaveLength(0)
    setExtraFoods([customToFood({ id: 'k', name: 'كنافة', aliases: ['كنافه نابلسيه'], unit: 'قطعة', gramsPerUnit: 120, perUnit: { kcal: 450, protein: 7, carbs: 55, fat: 22 } })])
    const r = parseMealLocal('اكلت قطعتين كنافة')
    expect(r.items[0]).toMatchObject({ name: 'كنافة', qty: 2, unit: 'قطعة' })
    expect(mealTotals(r.items).kcal).toBe(900)
    setExtraFoods([])
  })
})
