// Local database (IndexedDB via Dexie). Works offline on the phone.
// Cloud sync (Supabase) will plug in behind repo.ts without changing the screens.
import Dexie, { type EntityTable } from 'dexie'
import type { CustomFood, Meal, Plan, Profile, Settings, WaterLog, Workout } from '../lib/types'

export const db = new Dexie('levelup') as Dexie & {
  profile: EntityTable<Profile, 'id'>
  meals: EntityTable<Meal, 'id'>
  water: EntityTable<WaterLog, 'date'>
  settings: EntityTable<Settings, 'id'>
  customFoods: EntityTable<CustomFood, 'id'>
  plan: EntityTable<Plan, 'id'>
  workouts: EntityTable<Workout, 'id'>
  /** the workout in progress (at most one, id 'active') survives closing the app */
  active: EntityTable<Workout & { key: 'active' }, 'key'>
}

db.version(1).stores({
  profile: 'id',
  meals: 'id, date, time',
  water: 'date',
  settings: 'id',
})

db.version(2).stores({
  customFoods: 'id, name',
  plan: 'id',
  workouts: 'id, date, startedAt',
  active: 'key',
})
