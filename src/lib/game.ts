// Game layer: XP, levels, titles, streaks. Tune the numbers here.
import { addDays, dayKey } from './dates'

export const XP = { meal: 25, mealComplete: 10 /* bonus when every item had a clear amount */, water: 5, workout: 100 }

/** XP needed to go from `level` to `level + 1` */
export const xpToNext = (level: number) => 150 + (level - 1) * 50

export function levelFromXp(total: number): { level: number; into: number; need: number } {
  let level = 1, rest = total
  while (rest >= xpToNext(level)) { rest -= xpToNext(level); level++ }
  return { level, into: rest, need: xpToNext(level) }
}

const TITLES = ['مبتدئ', 'متدرّب', 'مقاتل', 'محارب', 'بطل', 'أسطورة']
export const titleFor = (level: number) => TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 3))]

/** consecutive days with at least one logged meal, ending today (or yesterday if today is empty) */
export function streak(daysWithMeals: Set<string>, today = dayKey()): number {
  let d = daysWithMeals.has(today) ? today : addDays(today, -1)
  let n = 0
  while (daysWithMeals.has(d)) { n++; d = addDays(d, -1) }
  return n
}
