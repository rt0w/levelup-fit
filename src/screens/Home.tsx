import { MacroCard } from '../components/Bars'
import { addWater, useAllMealDaysAndXp, useMealsOn, useWater } from '../db/repo'
import { addDays as addDaysKey, dayKey, timeLabel } from '../lib/dates'
import { levelFromXp, streak, titleFor } from '../lib/game'
import { sumMacros } from '../lib/nutrition'
import { blockWeek, isTrainingDay, nextDay, nextTrainingDate } from '../lib/program'
import type { MealType, Plan, Profile, Targets, Workout, WorkoutDay } from '../lib/types'
import { dateLabel } from './Workouts'

export const MEAL_LABEL: Record<MealType, string> = { breakfast: 'فطور', lunch: 'غداء', dinner: 'عشاء', snack: 'سناك' }
export const MEAL_ICON: Record<MealType, string> = { breakfast: '☀️', lunch: '🍛', dinner: '🌙', snack: '🍎' }

interface HomeProps {
  profile: Profile; targets: Targets; shift: number; plan?: Plan; history: Workout[]; active: Workout | null
  onEditMeal: (id: string) => void
  /** open the gym: with a day = start it now */
  onOpenWorkout: (startDay?: WorkoutDay) => void
}

export function Home({ profile, targets, shift, plan, history, active, onEditMeal, onOpenWorkout }: HomeProps) {
  const today = dayKey()
  const meals = useMealsOn(today)
  const waterMl = useWater(today)
  const { days, xp } = useAllMealDaysAndXp()
  const eaten = sumMacros(meals.map((m) => m.totals))
  const left = targets.kcal - eaten.kcal
  const pct = Math.min(100, (eaten.kcal / targets.kcal) * 100)
  const lv = levelFromXp(xp)
  const st = streak(days, today)
  const drops = Math.round(targets.waterL * 2) // one drop = 0.5 L
  const filled = Math.min(drops, Math.floor(waterMl / 500))

  return (
    <div className="screen">
      <div className="row">
        <div className="avatar">{profile.name.trim().charAt(0) || '★'}</div>
        <div className="grow">
          <div className="row between">
            <span className="lv">LV {lv.level} · {titleFor(lv.level)}</span>
            <span className="lv num" style={{ color: 'var(--muted)' }}>{lv.into} / {lv.need} XP</span>
          </div>
          <div className="xpbar"><i style={{ width: `${(lv.into / lv.need) * 100}%` }} /></div>
        </div>
        <div className="streak">🔥 {st} {st === 1 ? 'يوم' : 'أيام'}</div>
      </div>

      <div className="hero" data-testid="hero">
        <div className="muted bold small">{left >= 0 ? 'السعرات المتبقية اليوم' : 'تعديت هدف اليوم بـ'}</div>
        <div className={`big ${left < 0 ? 'over' : ''}`} data-testid="kcal-left">{Math.abs(left).toLocaleString('en-US')}</div>
        <div className="muted small">من هدف <b className="num">{targets.kcal.toLocaleString('en-US')}</b> سعرة
          {shift !== 0 && <span className="tiny"> · {shift > 0 ? <>يوم تمرين <span className="num" style={{ color: 'var(--green)' }}>+{shift}</span></> : <>يوم راحة <span className="num" style={{ color: 'var(--yellow)' }}>{shift}</span></>}</span>}
        </div>
        <div className={`hp ${left < 0 ? 'over' : ''}`}><i style={{ width: `${pct}%` }} /></div>
        <div className="row between tiny muted mt-s"><span>أكلت <span className="num">{eaten.kcal}</span></span><span className="num">{Math.round((eaten.kcal / targets.kcal) * 100)}%</span></div>
      </div>

      <div className="grid3">
        <MacroCard label="بروتين" value={eaten.protein} max={targets.protein} color="var(--protein)" />
        <MacroCard label="كارب" value={eaten.carbs} max={targets.carbs} color="var(--carbs)" />
        <MacroCard label="دهون" value={eaten.fat} max={targets.fat} color="var(--fat)" />
      </div>

      <div className="water row">
        <span className="bold">💧 ماي</span>
        <span className="num small" style={{ color: 'var(--water)' }} data-testid="water">{+(waterMl / 1000).toFixed(2)} / {targets.waterL}L</span>
        <div className="drops">{Array.from({ length: drops }, (_, i) => <span key={i} className={`drop ${i < filled ? 'f' : ''}`} />)}</div>
        <button className="wbtn" aria-label="نقص كوب" onClick={() => addWater(today, -250)}>−</button>
        <button className="wbtn" aria-label="زيد كوب" onClick={() => addWater(today, 250)}>+</button>
      </div>

      {plan && (() => {
        const doneToday = history.find((w) => w.date === today)
        const next = nextDay(plan, history)
        const bw = blockWeek(plan)
        if (active) return (
          <button className="wo row" style={{ width: '100%', textAlign: 'right' }} onClick={() => onOpenWorkout()} data-testid="workout-card">
            <div style={{ fontSize: 26 }}>⏱</div>
            <div className="grow"><div className="bold">تمرين {active.dayName} شغّال</div><div className="tiny" style={{ color: '#c9b6ff' }}>اضغط عشان تكمّل</div></div>
            <div className="pill purple">كمّل</div>
          </button>
        )
        if (doneToday) return (
          <button className="wo row" style={{ width: '100%', textAlign: 'right' }} onClick={() => onOpenWorkout()} data-testid="workout-card">
            <div style={{ fontSize: 26 }}>✅</div>
            <div className="grow"><div className="bold">خلصت تمرين {doneToday.dayName}</div><div className="tiny" style={{ color: '#c9b6ff' }}>الجاي: {next.name} · {dateLabel(nextTrainingDate(plan, addDaysKey(today, 1)))}</div></div>
            <div className="num small" style={{ color: 'var(--lime)' }}>+{doneToday.xp} XP</div>
          </button>
        )
        const training = isTrainingDay(plan, today)
        return (
          <div className="wo row" data-testid="workout-card">
            <div style={{ fontSize: 26 }}>{training ? next.icon : '😌'}</div>
            <div className="grow">
              <div className="bold">{training ? `تمرين اليوم: ${next.name}` : 'يوم راحة'}{bw.deload && <span className="tiny" style={{ color: 'var(--yellow)' }}> · تخفيف</span>}</div>
              <div className="tiny" style={{ color: '#c9b6ff' }}>{training ? `${next.focus} · ${next.exercises.length} تمارين` : `الجاي: ${next.name} · ${dateLabel(nextTrainingDate(plan, today))}`}</div>
            </div>
            <button className="pill purple" onClick={() => onOpenWorkout(next)} data-testid="home-start">{training ? 'ابدأ' : 'ابدأ أي وقت'}</button>
          </div>
        )
      })()}

      <div className="section-title">وجبات اليوم</div>
      {meals.length === 0 && <div className="muted small mt-s">ما سجلت شي اليوم. اضغط 🎙️ وقول شو أكلت.</div>}
      {meals.map((m) => (
        <button key={m.id} className="meal-row" onClick={() => onEditMeal(m.id)} data-testid="meal-row">
          <span>{MEAL_ICON[m.type]}</span>
          <span className="grow">
            <span className="bold">{MEAL_LABEL[m.type]}</span>
            <span className="muted small"> — {m.items.map((i) => i.name).join('، ')}</span>
            <div className="tiny dim">{timeLabel(m.time)} · P {m.totals.protein} · C {m.totals.carbs} · F {m.totals.fat}</div>
          </span>
          <span className="k">{m.totals.kcal}</span>
        </button>
      ))}
    </div>
  )
}
