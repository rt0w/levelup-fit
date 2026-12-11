import { describe, expect, it } from 'vitest'
import { blockWeek, dayCalorieShift, defaultPlan, findPrs, isTrainingDay, nextDay, startLogs, suggest } from './program'
import type { Workout } from './types'

const plan = defaultPlan(new Date(2026, 11, 13)) // Sunday 13 Dec 2026
const bench = plan.days[0].exercises[0] // 4 × 6–8
const log = (reps: number[], kg = 60) => ({ exerciseId: 'bench', target: bench, sets: reps.map((r) => ({ kg, reps: r, done: true })) })
const wk = (id: string, dayId: string, startedAt: string, exercises = [log([8, 8, 8, 8])]): Workout =>
  ({ id, date: startedAt.slice(0, 10), dayId, dayName: '', startedAt, finishedAt: startedAt, exercises, deload: false, volume: 0, prs: [], xp: 0 })

describe('schedule', () => {
  it('trains Sun/Tue/Thu', () => {
    expect(isTrainingDay(plan, '2026-12-13')).toBe(true)
    expect(isTrainingDay(plan, '2026-12-14')).toBe(false)
  })
  it('rotates push → pull → legs → push', () => {
    expect(nextDay(plan, []).id).toBe('push')
    expect(nextDay(plan, [wk('a', 'push', '2026-12-13T10:00')]).id).toBe('pull')
    expect(nextDay(plan, [wk('a', 'push', '2026-12-13T10:00'), wk('b', 'legs', '2026-12-17T10:00')]).id).toBe('push')
  })
  it('makes the last week of each 6-week block a deload', () => {
    expect(blockWeek(plan, '2026-12-13')).toEqual({ week: 1, block: 1, deload: false })
    expect(blockWeek(plan, '2027-01-17')).toEqual({ week: 6, block: 1, deload: true })
    expect(blockWeek(plan, '2027-01-24')).toEqual({ week: 1, block: 2, deload: false })
  })
  it('shifts calories so the weekly average is unchanged', () => {
    expect(dayCalorieShift(plan, '2026-12-13')).toBe(200)
    expect(dayCalorieShift(plan, '2026-12-14')).toBe(-150)
  })
})

describe('double progression', () => {
  it('adds weight when every set hit the top of the range', () => {
    expect(suggest(bench, log([8, 8, 8, 8]), false)).toMatchObject({ kg: 62.5, reps: 6, up: true })
  })
  it('keeps the weight and asks for one more rep otherwise', () => {
    expect(suggest(bench, log([8, 7, 7, 6]), false)).toMatchObject({ kg: 60, reps: 7, up: false })
  })
  it('first time: no weight', () => expect(suggest(bench, undefined, false).kg).toBeNull())
  it('deload: lighter and fewer sets', () => {
    expect(suggest(bench, log([8, 8, 8, 8], 100), true).kg).toBe(85)
    const logs = startLogs(plan.days[0], [wk('a', 'push', '2026-12-13T10:00')], true)
    expect(logs[0].sets).toHaveLength(3)
  })
  it('detects a personal record', () => {
    const old = wk('a', 'push', '2026-12-13T10:00', [log([8, 8, 8, 8], 60)])
    const now = wk('b', 'push', '2026-12-20T10:00', [log([6, 6, 6, 6], 65)])
    expect(findPrs(now, [old])).toEqual(['bench'])
    expect(findPrs(wk('c', 'push', '2026-12-20T10:00', [log([5], 60)]), [old])).toEqual([])
  })
})
