import { useEffect, useState } from 'react'
import { useToast } from './components/Toast'
import { db } from './db/db'
import { ensurePlan, saveMeal, useActiveWorkout, useAllMealDaysAndXp, useCustomFoods, useMealsOn, usePlan, useProfile, useSettings, useWorkouts } from './db/repo'
import { dayKey } from './lib/dates'
import { levelFromXp, titleFor } from './lib/game'
import { computeTargets, sumMacros } from './lib/nutrition'
import { exercise } from './lib/exercises'
import { dayCalorieShift } from './lib/program'
import type { Meal, MealSource, Workout } from './lib/types'
import { ActiveWorkout } from './screens/ActiveWorkout'
import { EditDay } from './screens/EditDay'
import { startWorkout, Workouts } from './screens/Workouts'
import { Capture } from './screens/Capture'
import { Home, MEAL_LABEL } from './screens/Home'
import { Onboarding } from './screens/Onboarding'
import { Review } from './screens/Review'
import { Settings } from './screens/Settings'

type Route =
  | { name: 'home' }
  | { name: 'capture'; mode: 'voice' | 'text' }
  | { name: 'review'; text?: string; source?: MealSource; mealId?: string }
  | { name: 'settings' }
  | { name: 'locked'; tab: string }
  | { name: 'workouts' }
  | { name: 'active' }
  | { name: 'editDay'; dayId: string }

export default function App() {
  const profile = useProfile()
  const settings = useSettings()
  const toast = useToast()
  const [route, setRoute] = useState<Route>({ name: 'home' })
  const today = dayKey()
  const meals = useMealsOn(today)
  const { xp } = useAllMealDaysAndXp()
  useCustomFoods() // registers "my foods" with the parser
  const planQ = usePlan()
  const plan = planQ ?? undefined
  useEffect(() => { if (planQ === undefined) ensurePlan() }, [planQ])
  const active = useActiveWorkout()
  const history = useWorkouts()
  useEffect(() => { window.scrollTo(0, 0) }, [route]) // braces: newer browsers return a Promise here

  if (profile === null) return null // still loading
  if (!profile) return <div className="app"><Onboarding /></div>

  const base = computeTargets(profile)
  // training days get more carbs, rest days fewer (weekly average unchanged)
  const shift = dayCalorieShift(plan, today)
  const targets = { ...base, kcal: base.kcal + shift, carbs: Math.max(50, base.carbs + Math.round(shift / 4)) }
  const eatenKcal = sumMacros(meals.map((m) => m.totals)).kcal
  const home = () => setRoute({ name: 'home' })

  const onSaved = (meal: Meal, isNew: boolean) => {
    const others = meals.filter((m) => m.id !== meal.id && m.date === meal.date)
    const left = targets.kcal - sumMacros([...others.map((m) => m.totals), meal.totals]).kcal
    const before = levelFromXp(xp).level
    const after = levelFromXp(xp + (isNew ? meal.xp : 0)).level
    toast({
      title: isNew ? `✓ انحفظ ${MEAL_LABEL[meal.type]} — ${meal.totals.kcal} سعرة` : '✓ انحفظ التعديل',
      body: (
        <>
          {left >= 0 ? <>باقي لك <b className="num">{left}</b> سعرة اليوم</> : <>تعديت هدفك بـ <b className="num">{-left}</b> سعرة</>}
          {isNew && <> · <span className="xp">+{meal.xp} XP</span></>}
          {after > before && <div className="bold" style={{ color: 'var(--lime)' }}>⬆️ LEVEL UP! وصلت LV {after} — {titleFor(after)}</div>}
        </>
      ),
    })
    home()
  }

  const onDeleted = (meal: Meal) => {
    toast({
      title: `🗑️ انحذف ${MEAL_LABEL[meal.type]} (${meal.totals.kcal} سعرة)`,
      kind: 'info',
      action: { label: 'تراجع', run: () => { db.meals.put(meal) } },
    })
    home()
  }

  const onWorkoutFinished = (w: Workout | undefined) => {
    if (w && w.exercises.length) {
      const before = levelFromXp(xp).level, after = levelFromXp(xp + w.xp).level
      toast({
        title: `💪 خلصت تمرين ${w.dayName}!`,
        body: (
          <>
            <span className="num">{w.exercises.reduce((a, e) => a + e.sets.length, 0)}</span> مجموعة · <span className="num">{w.volume.toLocaleString('en-US')}</span> kg · <span className="xp">+{w.xp} XP</span>
            {w.prs.length > 0 && <div style={{ color: 'var(--yellow)' }}>🏆 رقم قياسي جديد: {w.prs.map((id) => exercise(id).name).join('، ')}</div>}
            {after > before && <div className="bold" style={{ color: 'var(--lime)' }}>⬆️ LEVEL UP! وصلت LV {after} — {titleFor(after)}</div>}
          </>
        ),
      })
    } else toast({ title: 'ما انحفظ التمرين — ما سجلت ولا مجموعة', kind: 'info' })
    setRoute({ name: 'workouts' })
  }

  const tab = route.name === 'locked' ? route.tab : route.name === 'home' ? 'home' : route.name === 'workouts' ? 'workouts' : ''
  const showChrome = route.name === 'home' || route.name === 'locked' || route.name === 'workouts'

  return (
    <div className="app">
      {route.name === 'home' && (
        <Home profile={profile} targets={targets} shift={shift} plan={plan} history={history} active={active}
          onEditMeal={(id) => setRoute({ name: 'review', mealId: id })}
          onOpenWorkout={async (startDay) => { if (startDay && plan && !active) await startWorkout(plan, startDay, history); setRoute(startDay || active ? { name: 'active' } : { name: 'workouts' }) }} />
      )}
      {route.name === 'workouts' && plan && <Workouts plan={plan} profile={profile} active={active} onOpenActive={() => setRoute({ name: 'active' })} onEditDay={(dayId) => setRoute({ name: 'editDay', dayId })} />}
      {route.name === 'active' && active && <ActiveWorkout active={active} onFinished={onWorkoutFinished} onClose={() => setRoute({ name: 'workouts' })} />}
      {route.name === 'editDay' && plan && <EditDay plan={plan} dayId={route.dayId} onClose={() => setRoute({ name: 'workouts' })} />}
      {route.name === 'locked' && (
        <div className="screen center">
          <div style={{ fontSize: 60, marginTop: 80 }}>🔒</div>
          <div className="title mt">التقدّم</div>
          <p className="muted mt-s">رسوم الوزن والسعرات والأرقام القياسية — المرحلة الجاية</p>
        </div>
      )}
      {route.name === 'capture' && (
        <Capture mode={route.mode} lang={settings.speechLang} onCancel={home} onDone={(text, source) => setRoute({ name: 'review', text, source })} />
      )}
      {route.name === 'review' && (
        <Review key={route.mealId ?? route.text} mealId={route.mealId} text={route.text} source={route.source} settings={settings}
          kcalTarget={targets.kcal} kcalEatenToday={eatenKcal} onSaved={onSaved} onDeleted={onDeleted} onClose={home} />
      )}
      {route.name === 'settings' && <Settings profile={profile} settings={settings} onClose={home} />}

      {showChrome && (
        <>
          {route.name === 'home' && <div className="fab">
            <button className="sub-fab" disabled title="الصورة — المرحلة 3" aria-label="صورة">📷</button>
            <button className="mic" aria-label="سجّل وجبة بالصوت" data-testid="mic" onClick={() => setRoute({ name: 'capture', mode: 'voice' })}>🎙️</button>
            <button className="sub-fab" aria-label="اكتب وجبة" data-testid="type" onClick={() => setRoute({ name: 'capture', mode: 'text' })}>⌨️</button>
          </div>}
          <nav className="nav">
            <button className={tab === 'home' ? 'on' : ''} onClick={home}><span>🏠</span>اليوم</button>
            <button className={tab === 'workouts' ? 'on' : ''} onClick={() => setRoute({ name: 'workouts' })} data-testid="tab-workouts"><span>🏋️</span>التمارين</button>
            <button className={tab === 'progress' ? 'on' : ''} onClick={() => setRoute({ name: 'locked', tab: 'progress' })}><span>📈</span>التقدّم</button>
            <button onClick={() => setRoute({ name: 'settings' })}><span>⚙️</span>الإعدادات</button>
          </nav>
        </>
      )}
    </div>
  )
}

// exposed for quick debugging from the browser console
;(window as unknown as Record<string, unknown>).__levelup = { db, saveMeal }
