import { useState } from 'react'
import { ExercisePicker } from '../components/ExercisePicker'
import { savePlan } from '../db/repo'
import { exercise } from '../lib/exercises'
import type { PlannedExercise, Plan } from '../lib/types'

export function EditDay({ plan, dayId, onClose }: { plan: Plan; dayId: string; onClose: () => void }) {
  const day = plan.days.find((d) => d.id === dayId)!
  const [list, setList] = useState<PlannedExercise[]>(day.exercises)
  const [picker, setPicker] = useState<number | null>(null) // index to swap, -1 = add
  const upd = (i: number, patch: Partial<PlannedExercise>) => setList((l) => l.map((e, j) => (j === i ? { ...e, ...patch } : e)))
  const move = (i: number, d: number) => setList((l) => { const c = [...l]; const [x] = c.splice(i, 1); c.splice(Math.max(0, Math.min(c.length, i + d)), 0, x); return c })
  const num = (i: number, k: keyof PlannedExercise, label: string, step = 1) => (
    <label className="center" style={{ flex: 1 }}>
      <div className="tiny dim">{label}</div>
      <input className="input num" style={{ padding: 6, textAlign: 'center' }} inputMode="numeric" value={list[i][k] as number}
        onChange={(e) => upd(i, { [k]: Math.max(0, Math.round((Number(e.target.value) || 0) / step) * step) } as Partial<PlannedExercise>)} />
    </label>
  )
  const save = async () => { await savePlan({ ...plan, days: plan.days.map((d) => (d.id === dayId ? { ...d, exercises: list } : d)) }); onClose() }

  return (
    <div className="screen no-nav">
      <div className="hdr"><button onClick={onClose} aria-label="رجوع">✕</button><span>تعديل يوم {day.name}</span></div>
      <p className="tiny muted mt-s">التعديل يطبق على التمارين الجاية. سجلّك القديم ما يتغير.</p>
      {list.map((e, i) => (
        <div key={i} className="card mt">
          <div className="row">
            <div className="grow bold">{exercise(e.exerciseId).name}</div>
            <button className="x" onClick={() => move(i, -1)} aria-label="فوق">↑</button>
            <button className="x" onClick={() => move(i, 1)} aria-label="تحت">↓</button>
            <button className="x" onClick={() => setPicker(i)} aria-label="بدّل">⇄</button>
            <button className="x" onClick={() => setList((l) => l.filter((_, j) => j !== i))} aria-label={`احذف ${exercise(e.exerciseId).name}`}>×</button>
          </div>
          <div className="row mt-s">
            {num(i, 'sets', 'مجموعات')}{num(i, 'repMin', 'من تكرار')}{num(i, 'repMax', 'إلى')}{num(i, 'restSec', 'راحة ث', 15)}
          </div>
        </div>
      ))}
      <button className="ghost mt" style={{ width: '100%' }} onClick={() => setPicker(-1)}>＋ أضف تمرين</button>
      <div className="btns">
        <button className="ghost" onClick={onClose}>إلغاء</button>
        <button className="save" onClick={save} disabled={!list.length}>احفظ</button>
      </div>
      {picker !== null && (
        <ExercisePicker title={picker === -1 ? 'أضف تمرين' : 'بدّل التمرين'} muscle={picker === -1 ? undefined : exercise(list[picker].exerciseId).muscle}
          onClose={() => setPicker(null)}
          onPick={(id) => {
            if (picker === -1) setList((l) => [...l, { exerciseId: id, sets: 3, repMin: 10, repMax: 12, restSec: 90 }])
            else upd(picker, { exerciseId: id })
            setPicker(null)
          }} />
      )}
    </div>
  )
}
