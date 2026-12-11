// All reads/writes go through here, so the storage can change (e.g. cloud sync) in one place.
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { DEFAULT_MODEL } from '../lib/config'
import { dayKey } from '../lib/dates'
import { XP } from '../lib/game'
import { mealTotals } from '../lib/nutrition'
import type { Meal, Profile, Settings } from '../lib/types'
import { uid } from '../lib/uid'

export const DEFAULT_SETTINGS: Settings = { id: 'settings', model: DEFAULT_MODEL, speechLang: 'ar-OM' }

export const useProfile = () => useLiveQuery(() => db.profile.get('me'), [], null as Profile | undefined | null)
export const useSettings = () => useLiveQuery(async () => ({ ...DEFAULT_SETTINGS, ...(await db.settings.get('settings')) }), [], DEFAULT_SETTINGS)
export const useMealsOn = (date: string) => useLiveQuery(() => db.meals.where('date').equals(date).sortBy('time'), [date], [] as Meal[])
export const useWater = (date: string) => useLiveQuery(async () => (await db.water.get(date))?.ml ?? 0, [date], 0)
export const useAllMealDaysAndXp = () =>
  useLiveQuery(async () => {
    const all = await db.meals.toArray()
    const water = await db.water.toArray()
    const xp = all.reduce((a, m) => a + (m.xp ?? 0), 0) + water.reduce((a, w) => a + Math.floor(w.ml / 250) * XP.water, 0)
    return { days: new Set(all.map((m) => m.date)), xp }
  }, [], { days: new Set<string>(), xp: 0 })

export const saveProfile = (p: Profile) => db.profile.put(p)
export const saveSettings = async (s: Partial<Settings>) => db.settings.put({ ...DEFAULT_SETTINGS, ...(await db.settings.get('settings')), ...s, id: 'settings' })

export async function saveMeal(draft: Omit<Meal, 'id' | 'totals' | 'xp' | 'createdAt' | 'updatedAt' | 'date'> & { id?: string }): Promise<Meal> {
  const now = new Date().toISOString()
  const existing = draft.id ? await db.meals.get(draft.id) : undefined
  const complete = draft.items.every((i) => i.confidence !== 'low')
  const meal: Meal = {
    ...draft,
    id: existing?.id ?? uid(),
    date: dayKey(new Date(draft.time)),
    totals: mealTotals(draft.items),
    xp: existing?.xp ?? XP.meal + (complete ? XP.mealComplete : 0),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
  await db.meals.put(meal)
  return meal
}

export const deleteMeal = (id: string) => db.meals.delete(id)
export const getMeal = (id: string) => db.meals.get(id)

export function addWater(date: string, deltaMl: number) {
  // transaction so quick double-taps don't overwrite each other
  return db.transaction('rw', db.water, async () => {
    const cur = (await db.water.get(date))?.ml ?? 0
    await db.water.put({ date, ml: Math.max(0, cur + deltaMl) })
  })
}
