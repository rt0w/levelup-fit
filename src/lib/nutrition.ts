import type { Activity, Goal, Macros, MealItem, Pace, Profile, Targets } from './types'

const ACTIVITY_FACTOR: Record<Activity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
}

/** daily kcal change applied to maintenance (negative = deficit) */
const GOAL_DELTA: Record<Goal, Record<Pace, number>> = {
  cut: { slow: -300, normal: -500, fast: -950 },
  recomp: { slow: -300, normal: -500, fast: -950 },
  maintain: { slow: 0, normal: 0, fast: 0 },
  bulk: { slow: 150, normal: 250, fast: 400 },
}

/** protein g per kg body weight */
const PROTEIN_PER_KG: Record<Goal, number> = { cut: 1.85, recomp: 1.85, maintain: 1.6, bulk: 1.8 }
const FAT_PER_KG = 0.65

const round = (n: number, step: number) => Math.round(n / step) * step

/** Mifflin–St Jeor basal metabolic rate */
export function bmr(p: Pick<Profile, 'sex' | 'weightKg' | 'heightCm' | 'age'>): number {
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161)
}

export function tdee(p: Pick<Profile, 'sex' | 'weightKg' | 'heightCm' | 'age' | 'activity'>): number {
  return bmr(p) * ACTIVITY_FACTOR[p.activity]
}

export function computeTargets(p: Profile): Targets {
  const maintenance = tdee(p)
  // never go below BMR: very low intake costs muscle
  const kcal = Math.max(Math.floor((maintenance + GOAL_DELTA[p.goal][p.pace]) / 50) * 50, round(bmr(p), 50))
  // cap the weight used for protein/fat so very heavy users don't get absurd numbers
  const w = Math.min(p.weightKg, 130)
  const protein = round(w * PROTEIN_PER_KG[p.goal], 5)
  const fat = round(w * FAT_PER_KG, 5)
  const carbs = Math.max(round((kcal - protein * 4 - fat * 9) / 4, 5), 50)
  const waterL = round((p.weightKg * 35) / 1000, 0.25)
  return { kcal, protein, carbs, fat, waterL, ...p.overrides }
}

/** expected weekly weight change in kg (negative = loss) */
export function weeklyChange(p: Profile): number {
  const t = computeTargets(p)
  return Math.round((((t.kcal - tdee(p)) * 7) / 7700) * 10) / 10
}

export function itemGrams(it: MealItem): number {
  return (it.qty ?? 0) * it.gramsPerUnit
}

export function itemMacros(it: MealItem): Macros {
  const f = itemGrams(it) / 100
  return {
    kcal: Math.round(it.per100.kcal * f),
    protein: Math.round(it.per100.protein * f * 10) / 10,
    carbs: Math.round(it.per100.carbs * f * 10) / 10,
    fat: Math.round(it.per100.fat * f * 10) / 10,
  }
}

export function sumMacros(list: Macros[]): Macros {
  const s = list.reduce(
    (a, m) => ({ kcal: a.kcal + m.kcal, protein: a.protein + m.protein, carbs: a.carbs + m.carbs, fat: a.fat + m.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  )
  return { kcal: Math.round(s.kcal), protein: Math.round(s.protein), carbs: Math.round(s.carbs), fat: Math.round(s.fat) }
}

export function mealTotals(items: MealItem[]): Macros {
  return sumMacros(items.map(itemMacros))
}
