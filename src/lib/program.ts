// Training plan logic: default PPL plan, weekly schedule, blocks with a lighter week,
// and "double progression" weight suggestions. Pure functions → easy to test and tweak.
import { addDays, dayKey } from './dates'
import { exercise } from './exercises'
import type { ExerciseLog, PlannedExercise, Plan, SetLog, Workout, WorkoutDay } from './types'

const P = (exerciseId: string, sets: number, repMin: number, repMax: number, restSec: number): PlannedExercise => ({ exerciseId, sets, repMin, repMax, restSec })

/** Push / Pull / Legs for an intermediate lifter, ~75–90 min including warm-up and cardio. */
export function defaultPlan(now = new Date()): Plan {
  return {
    id: 'plan',
    name: 'دفع / سحب / أرجل',
    weekdays: [0, 2, 4], // Sunday, Tuesday, Thursday
    blockWeeks: 6,
    startedAt: dayKey(now),
    days: [
      {
        id: 'push', name: 'دفع', focus: 'صدر · أكتاف · تراي', icon: '💥',
        exercises: [P('bench', 4, 6, 8, 150), P('incline_db', 3, 8, 10, 120), P('db_shoulder', 3, 8, 10, 120), P('cable_fly', 3, 12, 15, 75), P('lateral', 4, 12, 15, 60), P('pushdown', 3, 10, 12, 60), P('oh_ext', 2, 10, 12, 60)],
        finisher: '🔥 كارديو: 15 دقيقة مشي مائل على السير',
      },
      {
        id: 'pull', name: 'سحب', focus: 'ظهر · كتف خلفي · بايسبس', icon: '🪝',
        exercises: [P('pulldown', 4, 8, 10, 120), P('bb_row', 4, 6, 8, 150), P('cable_row', 3, 10, 12, 90), P('face_pull', 3, 12, 15, 60), P('rear_fly', 2, 12, 15, 60), P('db_curl', 3, 10, 12, 60), P('hammer', 3, 10, 12, 60)],
        finisher: '🔥 كارديو: 15 دقيقة دراجة أو مشي مائل',
      },
      {
        id: 'legs', name: 'أرجل', focus: 'فخذ · مؤخرة · سمانة · بطن', icon: '🦵',
        exercises: [P('squat', 4, 6, 8, 180), P('rdl', 3, 8, 10, 150), P('leg_press', 3, 10, 12, 120), P('leg_curl', 3, 10, 12, 75), P('leg_ext', 3, 12, 15, 60), P('calf', 4, 10, 15, 60), P('cable_crunch', 3, 12, 15, 60)],
        finisher: '🔥 كارديو: 10 دقائق مشي خفيف للتبريد',
      },
    ],
  }
}

export const WEEKDAY_LABEL = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']

function parseKey(k: string) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) }

/** 1-based week inside the current block, and whether it is the lighter (deload) week */
export function blockWeek(plan: Plan, today = dayKey()): { week: number; block: number; deload: boolean } {
  const days = Math.max(0, Math.round((parseKey(today).getTime() - parseKey(plan.startedAt).getTime()) / 86400000))
  const w = Math.floor(days / 7)
  const week = (w % plan.blockWeeks) + 1
  return { week, block: Math.floor(w / plan.blockWeeks) + 1, deload: week === plan.blockWeeks }
}

export const isTrainingDay = (plan: Plan, date = dayKey()) => plan.weekdays.includes(parseKey(date).getDay())

/** next day of the rotation: the one after the last completed workout */
export function nextDay(plan: Plan, history: Workout[]): WorkoutDay {
  const last = [...history].filter((w) => w.finishedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]
  if (!last) return plan.days[0]
  const i = plan.days.findIndex((d) => d.id === last.dayId)
  return plan.days[(i + 1) % plan.days.length]
}

/** next calendar date (today included) that is a training day */
export function nextTrainingDate(plan: Plan, from = dayKey()): string {
  let d = from
  for (let i = 0; i < 8; i++) { if (isTrainingDay(plan, d)) return d; d = addDays(d, 1) }
  return from
}

/** Training days get a little more food (carbs), rest days a little less; the weekly average stays the same. */
export function dayCalorieShift(plan: Plan | undefined, date = dayKey()): number {
  if (!plan || plan.weekdays.length === 0 || plan.weekdays.length === 7) return 0
  const t = plan.weekdays.length, r = 7 - t
  const up = 200
  const down = Math.round((up * t) / r / 10) * 10
  return isTrainingDay(plan, date) ? up : -down
}

/** Epley estimated one-rep max */
export const e1rm = (kg: number, reps: number) => (reps <= 0 ? 0 : reps === 1 ? kg : kg * (1 + reps / 30))

export const setVolume = (s: SetLog) => (s.done && s.kg && s.reps ? s.kg * s.reps : 0)
export const workoutVolume = (w: Pick<Workout, 'exercises'>) => Math.round(w.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + setVolume(s), 0), 0))

/** the last finished log of this exercise */
export function lastLog(history: Workout[], exerciseId: string): ExerciseLog | undefined {
  const sorted = [...history].filter((w) => w.finishedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  for (const w of sorted) {
    const l = w.exercises.find((e) => e.exerciseId === exerciseId && e.sets.some((s) => s.done && s.kg !== null))
    if (l) return l
  }
}

export function bestE1rm(history: Workout[], exerciseId: string, excludeId?: string): number {
  let best = 0
  for (const w of history) {
    if (w.id === excludeId || !w.finishedAt) continue
    for (const e of w.exercises) if (e.exerciseId === exerciseId) for (const s of e.sets) if (s.done && s.kg && s.reps) best = Math.max(best, e1rm(s.kg, s.reps))
  }
  return best
}

export interface Suggestion { kg: number | null; reps: number; text: string; up: boolean }

/**
 * Double progression: stay at a weight until every working set hits the top of the rep range,
 * then add the exercise's step and go back to the bottom of the range.
 */
export function suggest(target: PlannedExercise, last: ExerciseLog | undefined, deload: boolean): Suggestion {
  const step = exercise(target.exerciseId).step
  const done = last?.sets.filter((s) => s.done && s.kg !== null && s.reps !== null) ?? []
  if (!done.length) return { kg: null, reps: target.repMin, up: false, text: 'أول مرة: اختار وزن تقدر تسوي فيه ' + target.repMax + ' تكرار بصعوبة' }
  const topKg = Math.max(...done.map((s) => s.kg!))
  const atTop = done.filter((s) => s.kg === topKg)
  const round = (n: number) => Math.round(n / (step || 1)) * (step || 1)
  if (deload) return { kg: round(topKg * 0.85), reps: target.repMin, up: false, text: `أسبوع تخفيف: ${round(topKg * 0.85)}kg × ${target.repMin} — خلّه سهل` }
  const hitAll = atTop.length >= target.sets && atTop.every((s) => s.reps! >= target.repMax)
  if (hitAll && step > 0) return { kg: topKg + step, reps: target.repMin, up: true, text: `⬆️ زيد الوزن إلى ${topKg + step}kg × ${target.repMin}` }
  const minReps = Math.min(...atTop.map((s) => s.reps!))
  return { kg: topKg, reps: Math.min(target.repMax, minReps + 1), up: false, text: `نفس الوزن ${topKg}kg — حاول ${Math.min(target.repMax, minReps + 1)}+ تكرار` }
}

/** sets for a new session, prefilled from the suggestion */
export function startLogs(day: WorkoutDay, history: Workout[], deload: boolean): ExerciseLog[] {
  return day.exercises.map((t) => {
    const s = suggest(t, lastLog(history, t.exerciseId), deload)
    const sets = deload ? Math.max(2, t.sets - 1) : t.sets
    return { exerciseId: t.exerciseId, target: t, sets: Array.from({ length: sets }, () => ({ kg: s.kg, reps: null, done: false })) }
  })
}

export function findPrs(w: Workout, history: Workout[]): string[] {
  const prs: string[] = []
  for (const e of w.exercises) {
    const before = bestE1rm(history, e.exerciseId, w.id)
    const now = Math.max(0, ...e.sets.filter((s) => s.done && s.kg && s.reps).map((s) => e1rm(s.kg!, s.reps!)))
    if (before > 0 && now > before + 0.01) prs.push(e.exerciseId)
  }
  return prs
}

export const fmtDuration = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  return (h ? `${h}:${String(m).padStart(2, '0')}` : String(m)) + ':' + String(sec).padStart(2, '0')
}
