import { useState } from 'react'
import { deleteWorkout, saveActive, savePlan, useWorkouts } from '../db/repo'
import { addDays, dayKey } from '../lib/dates'
import { exercise } from '../lib/exercises'
import { blockWeek, dayCalorieShift, fmtDuration, isTrainingDay, nextDay, nextTrainingDate, startLogs, WEEKDAY_LABEL } from '../lib/program'
import type { Plan, Profile, Workout, WorkoutDay } from '../lib/types'
import { uid } from '../lib/uid'

export function startWorkout(plan: Plan, day: WorkoutDay, history: Workout[]) {
  const { deload } = blockWeek(plan)
  const w: Workout = {
    id: uid(), date: dayKey(), dayId: day.id, dayName: day.name, startedAt: new Date().toISOString(),
    exercises: startLogs(day, history, deload), deload, volume: 0, prs: [], xp: 0,
  }
  return saveActive(w)
}

export function dateLabel(key: string) {
  const today = dayKey()
  if (key === today) return 'اليوم'
  if (key === addDays(today, 1)) return 'بكرة'
  const [y, m, d] = key.split('-').map(Number)
  return WEEKDAY_LABEL[new Date(y, m - 1, d).getDay()]
}

export function Workouts({ plan, profile, active, onOpenActive, onEditDay }: { plan: Plan; profile: Profile; active: Workout | null; onOpenActive: () => void; onEditDay: (id: string) => void }) {
  const history = useWorkouts()
  const [open, setOpen] = useState<string | null>(null)
  const bw = blockWeek(plan)
  const next = nextDay(plan, history)
  const nextDate = nextTrainingDate(plan)
  const doneToday = history.some((w) => w.date === dayKey())
  const start = async (d: WorkoutDay) => { await startWorkout(plan, d, history); onOpenActive() }
  const toggleDay = (wd: number) => {
    const set = new Set(plan.weekdays)
    set.has(wd) ? set.delete(wd) : set.add(wd)
    savePlan({ ...plan, weekdays: [...set].sort() })
  }
  const shiftUp = dayCalorieShift(plan, nextTrainingDate(plan))
  const restDay = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(dayKey(), i)).find((d) => !isTrainingDay(plan, d))
  const shiftDown = restDay ? dayCalorieShift(plan, restDay) : 0

  return (
    <div className="screen">
      <div className="row between">
        <div>
          <div className="title">🏋️ {plan.name}</div>
          <div className="small muted num">الدورة {bw.block} · الأسبوع {bw.week} من {plan.blockWeeks}</div>
        </div>
        {bw.deload && <span className="badge pr">أسبوع تخفيف</span>}
      </div>

      {active ? (
        <button className="wo row mt" style={{ width: '100%', textAlign: 'right' }} onClick={onOpenActive}>
          <div style={{ fontSize: 26 }}>⏱</div>
          <div className="grow"><div className="bold">تمرين {active.dayName} شغّال</div><div className="tiny" style={{ color: '#c9b6ff' }}>اضغط عشان تكمّل</div></div>
          <div className="pill purple">كمّل</div>
        </button>
      ) : (
        <div className="wo mt">
          <div className="row">
            <div style={{ fontSize: 30 }}>{next.icon}</div>
            <div className="grow">
              <div className="tiny" style={{ color: '#c9b6ff' }}>{doneToday ? '✓ خلصت تمرين اليوم — الجاي' : 'التمرين الجاي'} · {dateLabel(doneToday && nextDate === dayKey() ? nextTrainingDate(plan, addDays(dayKey(), 1)) : nextDate)}</div>
              <div className="bold" style={{ fontSize: 20 }}>{next.name}</div>
              <div className="tiny muted">{next.focus} · {next.exercises.length} تمارين</div>
            </div>
            <button className="pill purple" onClick={() => start(next)} data-testid="start-next">ابدأ ▶</button>
          </div>
        </div>
      )}

      <div className="section-title">أيام التمرين</div>
      <div className="row mt-s" style={{ gap: 4 }}>
        {WEEKDAY_LABEL.map((l, i) => <button key={i} className={`daychip ${plan.weekdays.includes(i) ? 'on' : ''}`} onClick={() => toggleDay(i)}>{l.replace('ال', '')}</button>)}
      </div>

      <div className="section-title">الروتين</div>
      {plan.days.map((d) => (
        <div key={d.id} className="daycard" data-testid="day">
          <div className="row">
            <span style={{ fontSize: 22 }}>{d.icon}</span>
            <button className="grow" style={{ textAlign: 'right' }} onClick={() => setOpen(open === d.id ? null : d.id)}>
              <div className="bold">{d.name} {next.id === d.id && <span className="badge pr">الجاي</span>}</div>
              <div className="tiny muted">{d.focus} · {d.exercises.length} تمارين · {d.exercises.reduce((a, e) => a + e.sets, 0)} مجموعة</div>
            </button>
            <button className="iconbtn" onClick={() => onEditDay(d.id)} aria-label={`عدّل ${d.name}`}>✏️</button>
            {!active && <button className="iconbtn" onClick={() => start(d)} aria-label={`ابدأ ${d.name}`}>▶</button>}
          </div>
          {open === d.id && (
            <div className="mt-s">
              {d.exercises.map((e, i) => (
                <div key={i} className="row between small" style={{ padding: '5px 0', borderBottom: '1px solid #26264a' }}>
                  <span>{exercise(e.exerciseId).name}</span><span className="num dim">{e.sets}×{e.repMin}-{e.repMax}</span>
                </div>
              ))}
              {d.finisher && <div className="tiny mt-s" style={{ color: 'var(--orange)' }}>{d.finisher}</div>}
            </div>
          )}
        </div>
      ))}

      <div className="section-title">🧭 السيناريو: كيف توصل لهدفك</div>
      <div className="card mt-s small" style={{ lineHeight: 1.9 }}>
        <div>📅 <b>{plan.weekdays.length} أيام بالأسبوع</b> ({plan.weekdays.map((w) => WEEKDAY_LABEL[w]).join('، ')}) بالترتيب: {plan.days.map((d) => d.name).join(' ← ')}.</div>
        <div>📈 <b>زيادة الوزن:</b> لما تكمل كل المجموعات على أعلى رقم تكرار، التطبيق يقول لك تزيد الوزن. لو لا، حاول تزيد تكرار واحد.</div>
        <div>🔁 <b>دورة {plan.blockWeeks} أسابيع:</b> {plan.blockWeeks - 1} أسابيع تقيل، والأسبوع الأخير تخفيف (وزن أقل ومجموعات أقل) عشان جسمك يرتاح ويرجع أقوى.</div>
        <div>🍚 <b>الأكل:</b> يوم التمرين <span className="num" style={{ color: 'var(--green)' }}>+{shiftUp}</span> سعرة (كارب زيادة)، ويوم الراحة <span className="num" style={{ color: 'var(--yellow)' }}>{shiftDown}</span>. المعدل الأسبوعي ثابت.</div>
        <div>🥩 <b>البروتين كل يوم:</b> {Math.round(profile.weightKg * 1.85 / 5) * 5}g، حتى يوم الراحة.</div>
        <div>🔥 <b>الكارديو:</b> 10–15 دقيقة بعد كل تمرين، و8–10 آلاف خطوة يومياً تسرّع التنشيف.</div>
        <div>😴 <b>النوم:</b> 7–8 ساعات. بدونه العضل ما يبني.</div>
      </div>

      <div className="section-title">السجل</div>
      {history.length === 0 && <div className="muted small mt-s">ما سجلت تمارين للحين.</div>}
      {history.slice(0, 20).map((w) => (
        <details key={w.id} className="card mt-s" data-testid="history">
          <summary className="row" style={{ listStyle: 'none', cursor: 'pointer' }}>
            <div className="grow">
              <div className="bold">{w.dayName} {w.prs.length > 0 && <span className="badge pr">🏆 {w.prs.length} PR</span>}</div>
              <div className="tiny dim">{dateLabel(w.date)} {w.date} · <span className="num">{fmtDuration(new Date(w.finishedAt!).getTime() - new Date(w.startedAt).getTime())}</span></div>
            </div>
            <div className="num small" style={{ color: 'var(--lime)' }}>{w.volume.toLocaleString('en-US')} kg</div>
          </summary>
          {w.exercises.map((e, i) => (
            <div key={i} className="small mt-s">
              <span className="bold">{exercise(e.exerciseId).name}</span>{w.prs.includes(e.exerciseId) && ' 🏆'}
              <div className="tiny dim num">{e.sets.map((s) => `${s.kg ?? 0}×${s.reps}`).join(' · ')}</div>
            </div>
          ))}
          <button className="tiny mt" style={{ color: '#ff8aa8' }} onClick={() => deleteWorkout(w.id)}>🗑️ احذف من السجل</button>
        </details>
      ))}
    </div>
  )
}
