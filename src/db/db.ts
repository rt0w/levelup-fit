// Local database (IndexedDB via Dexie). Works offline on the phone.
// Cloud sync (Supabase) will plug in behind repo.ts without changing the screens.
import Dexie, { type EntityTable } from 'dexie'
import type { Meal, Profile, Settings, WaterLog } from '../lib/types'

export const db = new Dexie('levelup') as Dexie & {
  profile: EntityTable<Profile, 'id'>
  meals: EntityTable<Meal, 'id'>
  water: EntityTable<WaterLog, 'date'>
  settings: EntityTable<Settings, 'id'>
}

db.version(1).stores({
  profile: 'id',
  meals: 'id, date, time',
  water: 'date',
  settings: 'id',
})
