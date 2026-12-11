// All reads/writes go through here, so the storage can change (e.g. cloud sync) in one place.
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { DEFAULT_MODEL } from '../lib/config'
import { dayKey } from '../lib/dates'
import { XP } from '../lib/game'
import { mealTotals } from '../lib/nutrition'
import { customToFood, setExtraFoods } from '../lib/foods'
import { defaultPlan, findPrs, workoutVolume } from '../lib/program'
import type { CustomFood, Meal, Plan, Profile, Settings, Workout } from '../lib/types'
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
    const workouts = await db.workouts.toArray()
    const xp = all.reduce((a, m) => a + (m.xp ?? 0), 0) + water.reduce((a, w) => a + Math.floor(w.ml / 250) * XP.water, 0) + workouts.reduce((a, w) => a + w.xp, 0)
    // a day counts for the streak if you logged food or trained
    return { days: new Set([...all.map((m) => m.date), ...workouts.map((w) => w.date)]), xp }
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

// ---------- custom foods ----------
export const useCustomFoods = () =>
  useLiveQuery(async () => {
    const list = await db.customFoods.orderBy('name').toArray()
    setExtraFoods(list.map(customToFood)) // keep the parser in sync
    return list
  }, [], [] as CustomFood[])
export async function saveCustomFood(c: Omit<CustomFood, 'id' | 'createdAt'> & { id?: string }) {
  const food: CustomFood = { ...c, id: c.id ?? uid(), createdAt: new Date().toISOString() }
  await db.customFoods.put(food)
  const all = await db.customFoods.toArray()
  setExtraFoods(all.map(customToFood))
  return food
}
export async function deleteCustomFood(id: string) {
  await db.customFoods.delete(id)
  setExtraFoods((await db.customFoods.toArray()).map(customToFood))
}

// ---------- gym ----------
/** null while loading, undefined if none saved yet (call ensurePlan) */
export const usePlan = () => useLiveQuery(() => db.plan.get('plan'), [], null as Plan | undefined | null)
export const ensurePlan = async () => { if (!(await db.plan.get('plan'))) await db.plan.put(defaultPlan()) }
export const savePlan = (p: Plan) => db.plan.put(p)
export const useWorkouts = () => useLiveQuery(() => db.workouts.orderBy('startedAt').reverse().toArray(), [], [] as Workout[])
export const useActiveWorkout = () => useLiveQuery(async () => (await db.active.get('active')) ?? null, [], null as (Workout & { key: 'active' }) | null)
export const saveActive = (w: Workout) => db.active.put({ ...w, key: 'active' })
export const discardActive = () => db.active.delete('active')

/** finish the active workout: drop empty sets, compute volume/PRs/XP, archive it */
export async function finishActive(): Promise<Workout | undefined> {
  return db.transaction('rw', db.active, db.workouts, async () => {
    const a = await db.active.get('active')
    if (!a) return
    const { key: _key, ...w } = a
    const exercises = w.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })).filter((e) => e.sets.length)
    const history = await db.workouts.toArray()
    const done: Workout = { ...w, exercises, finishedAt: new Date().toISOString() }
    done.volume = workoutVolume(done)
    done.prs = findPrs(done, history)
    done.xp = exercises.length ? XP.workout + done.prs.length * 20 : 0
    if (exercises.length) await db.workouts.put(done)
    await db.active.delete('active')
    return done
  })
}
export const deleteWorkout = (id: string) => db.workouts.delete(id)
