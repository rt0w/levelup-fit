import { useEffect, useState } from 'react'
import { useToast } from './components/Toast'
import { db } from './db/db'
import { saveMeal, useAllMealDaysAndXp, useMealsOn, useProfile, useSettings } from './db/repo'
import { dayKey } from './lib/dates'
import { levelFromXp, titleFor } from './lib/game'
import { computeTargets, sumMacros } from './lib/nutrition'
import type { Meal, MealSource } from './lib/types'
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

export default function App() {
  const profile = useProfile()
  const settings = useSettings()
  const toast = useToast()
  const [route, setRoute] = useState<Route>({ name: 'home' })
  const today = dayKey()
  const meals = useMealsOn(today)
  const { xp } = useAllMealDaysAndXp()
  useEffect(() => { window.scrollTo(0, 0) }, [route]) // braces: newer browsers return a Promise here

  if (profile === null) return null // still loading
  if (!profile) return <div className="app"><Onboarding /></div>

  const targets = computeTargets(profile)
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

  const tab = route.name === 'locked' ? route.tab : route.name === 'home' ? 'home' : ''
  const showChrome = route.name === 'home' || route.name === 'locked'

  return (
    <div className="app">
      {route.name === 'home' && <Home profile={profile} targets={targets} onEditMeal={(id) => setRoute({ name: 'review', mealId: id })} />}
      {route.name === 'locked' && (
        <div className="screen center">
          <div style={{ fontSize: 60, marginTop: 80 }}>🔒</div>
          <div className="title mt">{route.tab === 'workouts' ? 'التمارين' : 'التقدّم'}</div>
          <p className="muted mt-s">{route.tab === 'workouts' ? 'خطة دفع / سحب / أرجل، الروتين، تسجيل المجموعات ومؤقت الراحة — المرحلة 4' : 'رسوم الوزن والسعرات والأرقام القياسية — المرحلة 5'}</p>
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
          <div className="fab">
            <button className="sub-fab" disabled title="الصورة — المرحلة 3" aria-label="صورة">📷</button>
            <button className="mic" aria-label="سجّل وجبة بالصوت" data-testid="mic" onClick={() => setRoute({ name: 'capture', mode: 'voice' })}>🎙️</button>
            <button className="sub-fab" aria-label="اكتب وجبة" data-testid="type" onClick={() => setRoute({ name: 'capture', mode: 'text' })}>⌨️</button>
          </div>
          <nav className="nav">
            <button className={tab === 'home' ? 'on' : ''} onClick={home}><span>🏠</span>اليوم</button>
            <button className={tab === 'workouts' ? 'on' : ''} onClick={() => setRoute({ name: 'locked', tab: 'workouts' })}><span>🏋️</span>التمارين</button>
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
