import { MacroCard } from '../components/Bars'
import { addWater, useAllMealDaysAndXp, useMealsOn, useWater } from '../db/repo'
import { dayKey, timeLabel } from '../lib/dates'
import { levelFromXp, streak, titleFor } from '../lib/game'
import { sumMacros } from '../lib/nutrition'
import type { MealType, Profile, Targets } from '../lib/types'

export const MEAL_LABEL: Record<MealType, string> = { breakfast: 'فطور', lunch: 'غداء', dinner: 'عشاء', snack: 'سناك' }
export const MEAL_ICON: Record<MealType, string> = { breakfast: '☀️', lunch: '🍛', dinner: '🌙', snack: '🍎' }

export function Home({ profile, targets, onEditMeal }: { profile: Profile; targets: Targets; onEditMeal: (id: string) => void }) {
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
        <div className="muted small">من هدف <b className="num">{targets.kcal.toLocaleString('en-US')}</b> سعرة</div>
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

      <div className="wo locked row">
        <div style={{ fontSize: 26 }}>🏋️</div>
        <div className="grow">
          <div className="bold">خطة الجم: دفع / سحب / أرجل</div>
          <div className="tiny" style={{ color: '#c9b6ff' }}>3 أيام بالأسبوع · 90 دقيقة — تنفتح في المرحلة 4</div>
        </div>
        <div className="pill purple">🔒</div>
      </div>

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
