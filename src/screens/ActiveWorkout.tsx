import { useEffect, useState } from 'react'
import { ExercisePicker } from '../components/ExercisePicker'
import { discardActive, finishActive, saveActive, useWorkouts } from '../db/repo'
import { exercise } from '../lib/exercises'
import { fmtDuration, lastLog, suggest } from '../lib/program'
import type { Workout } from '../lib/types'

const REST_KEY = 'levelup.restEndsAt'
const fmtRest = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const toNum = (v: string) => { const n = Number(v.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace('٫', '.')); return v === '' || isNaN(n) ? null : n }

export function ActiveWorkout({ active: initial, onFinished, onClose }: { active: Workout; onFinished: (w: Workout | undefined) => void; onClose: () => void }) {
  // local state is the source of truth while you train (fast taps never overwrite each other);
  // every change is mirrored to the database so closing the app loses nothing
  const [active, setActive] = useState<Workout>(initial)
  const update = (fn: (w: Workout) => Workout) => setActive((w) => { const n = fn(w); saveActive(n); return n })
  const history = useWorkouts()
  const [now, setNow] = useState(Date.now())
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(() => {
    const v = localStorage.getItem(REST_KEY)
    return v ? JSON.parse(v) : null
  })
  const [swapFor, setSwapFor] = useState<number | null>(null)
  const [confirm, setConfirm] = useState<'finish' | 'discard' | null>(null)
  const [tipFor, setTipFor] = useState<number | null>(null)

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t) }, [])
  useEffect(() => { rest ? localStorage.setItem(REST_KEY, JSON.stringify(rest)) : localStorage.removeItem(REST_KEY) }, [rest])
  const restLeft = rest ? Math.ceil((rest.endsAt - now) / 1000) : 0
  useEffect(() => {
    if (rest && restLeft <= 0) { navigator.vibrate?.([200, 100, 200]); setRest(null) }
  }, [rest, restLeft])

  const setField = (ei: number, si: number, patch: Partial<Workout['exercises'][0]['sets'][0]>) =>
    update((active) => ({ ...active, exercises: active.exercises.map((e, i) => i !== ei ? e : { ...e, sets: e.sets.map((s, j) => {
      if (j === si) return { ...s, ...patch }
      // typing a weight fills the same weight into the later, untouched sets
      if (j > si && patch.kg !== undefined && !s.done && (s.kg === null || s.kg === e.sets[si].kg)) return { ...s, kg: patch.kg }
      return s
    }) }) }))

  const toggleDone = (ei: number, si: number) => {
    const e = active.exercises[ei]
    const s = e.sets[si]
    if (s.done) return setField(ei, si, { done: false })
    const sug = suggest(e.target, lastLog(history, e.exerciseId), active.deload)
    // tapping ✓ on an empty set uses the suggested numbers (like copying "previous")
    update((w) => ({ ...w, exercises: w.exercises.map((x, i) => i !== ei ? x : { ...x, sets: x.sets.map((y, j) => j !== si ? y : { ...y, done: true, reps: y.reps ?? sug.reps, kg: y.kg ?? sug.kg }) }) }))
    setRest({ endsAt: Date.now() + e.target.restSec * 1000, total: e.target.restSec })
  }

  const doneSets = active.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0)
  const allSets = active.exercises.reduce((a, e) => a + e.sets.length, 0)

  const finish = async () => { setRest(null); await saveActive(active); onFinished(await finishActive()) }

  return (
    <div className="screen no-nav" style={{ paddingBottom: 200 }}>
      <div className="row between">
        <button className="iconbtn" onClick={onClose} aria-label="رجوع">‹</button>
        <div className="center">
          <div className="bold">{active.dayName} {active.deload && <span className="tiny" style={{ color: 'var(--yellow)' }}>· تخفيف</span>}</div>
          <div className="num small" style={{ color: 'var(--cyan)' }} data-testid="elapsed">⏱ {fmtDuration(now - new Date(active.startedAt).getTime())}</div>
        </div>
        <button className="pill purple" onClick={() => setConfirm('finish')} data-testid="finish">إنهاء</button>
      </div>
      <div className="xpbar mt"><i style={{ width: `${allSets ? (doneSets / allSets) * 100 : 0}%` }} /></div>
      <div className="tiny muted mt-s num" style={{ textAlign: 'center' }}>{doneSets} / {allSets} مجموعة</div>

      {active.exercises.map((e, ei) => {
        const ex = exercise(e.exerciseId)
        const last = lastLog(history, e.exerciseId)
        const sug = suggest(e.target, last, active.deload)
        return (
          <div key={ei} className="card mt" data-testid="exercise">
            <div className="row">
              <div className="grow">
                <div className="bold" style={{ fontSize: 16 }}>{ex.name}</div>
                <div className="tiny dim num">{e.target.sets}×{e.target.repMin}-{e.target.repMax} · راحة {fmtRest(e.target.restSec)}</div>
              </div>
              {ex.tip && <button className="x" onClick={() => setTipFor(tipFor === ei ? null : ei)} aria-label="نصيحة">ℹ️</button>}
              <button className="x" onClick={() => setSwapFor(ei)} aria-label={`بدّل ${ex.name}`}>⇄</button>
            </div>
            {tipFor === ei && <div className="tiny mt-s" style={{ color: 'var(--cyan)' }}>💡 {ex.tip}</div>}
            <div className="tiny mt-s" style={{ color: sug.up ? 'var(--lime)' : 'var(--muted)' }}>{sug.text}</div>

            <div className="setgrid head tiny dim mt-s"><span>#</span><span>السابق</span><span>kg</span><span>تكرار</span><span>✓</span></div>
            {e.sets.map((s, si) => {
              const prev = last?.sets[si]
              return (
                <div key={si} className={`setgrid ${s.done ? 'done' : ''}`} data-testid="set">
                  <span className="num">{si + 1}</span>
                  <span className="tiny dim num">{prev && prev.kg !== null ? `${prev.kg}×${prev.reps}` : '—'}</span>
                  <input className="num" inputMode="decimal" value={s.kg ?? ''} placeholder={sug.kg !== null ? String(sug.kg) : '-'} aria-label={`وزن ${ex.name} ${si + 1}`} onChange={(ev) => setField(ei, si, { kg: toNum(ev.target.value) })} />
                  <input className="num" inputMode="numeric" value={s.reps ?? ''} placeholder={String(sug.reps)} aria-label={`تكرار ${ex.name} ${si + 1}`} onChange={(ev) => setField(ei, si, { reps: toNum(ev.target.value) })} />
                  <button className={`check ${s.done ? 'on' : ''}`} onClick={() => toggleDone(ei, si)} aria-label={`تم ${ex.name} ${si + 1}`}>✓</button>
                </div>
              )
            })}
            <div className="row between mt-s">
              <button className="link small" onClick={() => update((w) => ({ ...w, exercises: w.exercises.map((x, i) => i !== ei ? x : { ...x, sets: [...x.sets, { kg: x.sets.at(-1)?.kg ?? sug.kg, reps: null, done: false }] }) }))}>＋ مجموعة</button>
              {e.sets.length > 1 && <button className="tiny dim" onClick={() => update((w) => ({ ...w, exercises: w.exercises.map((x, i) => i !== ei ? x : { ...x, sets: x.sets.slice(0, -1) }) }))}>− آخر مجموعة</button>}
            </div>
          </div>
        )
      })}

      <button className="ghost mt" style={{ width: '100%' }} onClick={() => setSwapFor(-1)}>＋ أضف تمرين</button>
      <button className="ghost danger mt" style={{ width: '100%' }} onClick={() => setConfirm('discard')}>إلغاء التمرين</button>

      {rest && restLeft > 0 && (
        <div className="restbar" data-testid="rest">
          <div className="row between">
            <button className="wbtn" onClick={() => setRest({ ...rest, endsAt: rest.endsAt - 15000 })}>−15</button>
            <div className="center"><div className="tiny muted">راحة</div><div className="num" style={{ fontSize: 30, fontWeight: 700, color: 'var(--cyan)' }}>{fmtRest(restLeft)}</div></div>
            <button className="wbtn" onClick={() => setRest({ ...rest, endsAt: rest.endsAt + 15000 })}>+15</button>
            <button className="pill purple" onClick={() => setRest(null)}>تخطّي</button>
          </div>
          <div className="xpbar mt-s"><i style={{ width: `${(restLeft / rest.total) * 100}%` }} /></div>
        </div>
      )}

      {swapFor !== null && (
        <ExercisePicker
          title={swapFor === -1 ? 'أضف تمرين' : `بدّل ${exercise(active.exercises[swapFor].exerciseId).name}`}
          muscle={swapFor === -1 ? undefined : exercise(active.exercises[swapFor].exerciseId).muscle}
          onClose={() => setSwapFor(null)}
          onPick={(id) => {
            if (swapFor === -1) {
              const target = { exerciseId: id, sets: 3, repMin: 10, repMax: 12, restSec: 90 }
              update((w) => ({ ...w, exercises: [...w.exercises, { exerciseId: id, target, sets: [0, 1, 2].map(() => ({ kg: null, reps: null, done: false })) }] }))
            } else {
              update((w) => ({ ...w, exercises: w.exercises.map((x, i) => i !== swapFor ? x : { ...x, exerciseId: id, target: { ...x.target, exerciseId: id }, sets: x.sets.map((s) => ({ ...s, kg: null })) }) }))
            }
            setSwapFor(null)
          }}
        />
      )}

      {confirm && (
        <div className="modal-bg" onClick={() => setConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="bold">{confirm === 'finish' ? (doneSets < allSets ? `باقي ${allSets - doneSets} مجموعة ما خلصتها. تنهي التمرين؟` : 'تنهي التمرين؟') : 'تلغي التمرين؟ ما بينحفظ شي منه.'}</div>
            <div className="row mt">
              <button className="ghost grow" onClick={() => setConfirm(null)}>رجوع</button>
              {confirm === 'finish'
                ? <button className="save grow" onClick={finish} data-testid="confirm-finish">إنهاء وحفظ</button>
                : <button className="ghost danger grow" onClick={async () => { setRest(null); await discardActive(); onClose() }}>نعم، الغِ</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
