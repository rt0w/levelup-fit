// Shared data types. Change here and TypeScript will point at every place to update.

export type Sex = 'male' | 'female'
export type Activity = 'sedentary' | 'light' | 'moderate' | 'high'
export type Goal = 'recomp' | 'cut' | 'bulk' | 'maintain'
export type Pace = 'slow' | 'normal' | 'fast'

export interface Profile {
  id: 'me'
  name: string
  age: number
  heightCm: number
  weightKg: number
  sex: Sex
  activity: Activity
  goal: Goal
  pace: Pace
  targetWeightKg?: number
  /** user overrides; when absent the computed value is used */
  overrides?: Partial<Targets>
  createdAt: string
}

export interface Targets {
  kcal: number
  protein: number
  carbs: number
  fat: number
  waterL: number
}

export interface Macros {
  kcal: number
  protein: number
  carbs: number
  fat: number
}

export type Confidence = 'high' | 'medium' | 'low'

export interface PortionOption {
  label: string
  qty: number
  unit: string
}

/**
 * One ingredient in a meal. Nutrition is stored per 100 g so editing the
 * quantity recalculates everything: grams = qty * gramsPerUnit.
 */
export interface MealItem {
  id: string
  name: string
  qty: number | null // null = the user did not say how much → must ask
  unit: string // 'g' | 'ml' | 'حبة' | 'صحن' ...
  gramsPerUnit: number // 1 for g/ml
  per100: Macros
  confidence: Confidence
  note?: string
  portionOptions: PortionOption[]
  /** other units the user can switch to, with grams per unit */
  units?: Record<string, number>
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export type MealSource = 'voice' | 'text' | 'photo'

export interface Meal {
  id: string
  date: string // YYYY-MM-DD (local)
  time: string // ISO timestamp
  type: MealType
  transcript: string
  items: MealItem[]
  totals: Macros
  source: MealSource
  xp: number
  createdAt: string
  updatedAt: string
}

export interface WaterLog {
  date: string
  ml: number
}

export interface Settings {
  id: 'settings'
  apiKey?: string
  model: string
  speechLang: string
}
