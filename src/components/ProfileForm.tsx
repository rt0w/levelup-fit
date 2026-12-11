import { computeTargets, weeklyChange } from '../lib/nutrition'
import type { Activity, Goal, Pace, Profile, Sex } from '../lib/types'

function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map(([v, label]) => (
        <button key={v} type="button" className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{label}</button>
      ))}
    </div>
  )
}

export const ACTIVITY_LABEL: [Activity, string][] = [['sedentary', 'مكتبي'], ['light', 'خفيف'], ['moderate', 'متوسط'], ['high', 'عالي']]
export const GOAL_LABEL: [Goal, string][] = [['recomp', 'تنشيف + عضل'], ['cut', 'تنشيف'], ['bulk', 'تضخيم'], ['maintain', 'ثبات']]
export const PACE_LABEL: [Pace, string][] = [['slow', 'هادي'], ['normal', 'متوسط'], ['fast', 'أسرع شي']]

export function ProfileForm({ p, onChange }: { p: Profile; onChange: (p: Profile) => void }) {
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => onChange({ ...p, [k]: v })
  const num = (k: 'age' | 'heightCm' | 'weightKg' | 'targetWeightKg') => (
    <input className="input num" inputMode="decimal" value={p[k] ?? ''} onChange={(e) => set(k, e.target.value === '' ? (undefined as never) : Number(e.target.value))} />
  )
  const t = computeTargets(p)
  const wk = weeklyChange(p)
  return (
    <>
      <label className="field"><span>اسمك</span><input className="input" value={p.name} placeholder="مثلاً: عبدالله" onChange={(e) => set('name', e.target.value)} /></label>
      <div className="cols3">
        <label className="field"><span>العمر</span>{num('age')}</label>
        <label className="field"><span>الطول (سم)</span>{num('heightCm')}</label>
        <label className="field"><span>الوزن (كجم)</span>{num('weightKg')}</label>
      </div>
      <div className="field"><span>الجنس</span><Seg<Sex> value={p.sex} options={[['male', 'ذكر'], ['female', 'أنثى']]} onChange={(v) => set('sex', v)} /></div>
      <div className="field"><span>نشاطك برّا الجم</span><Seg value={p.activity} options={ACTIVITY_LABEL} onChange={(v) => set('activity', v)} /></div>
      <div className="field"><span>الهدف</span><Seg value={p.goal} options={GOAL_LABEL} onChange={(v) => set('goal', v)} /></div>
      {p.goal !== 'maintain' && <div className="field"><span>السرعة</span><Seg value={p.pace} options={PACE_LABEL} onChange={(v) => set('pace', v)} /></div>}
      <label className="field"><span>الوزن المستهدف (اختياري)</span>{num('targetWeightKg')}</label>

      <div className="card mt-l">
        <div className="bold">🎯 أهدافك اليومية</div>
        <div className="target-grid mt">
          <div><div className="num" style={{ color: 'var(--green)' }}>{t.kcal}</div><div className="tiny muted">سعرة</div></div>
          <div><div className="num" style={{ color: 'var(--protein)' }}>{t.protein}</div><div className="tiny muted">بروتين g</div></div>
          <div><div className="num" style={{ color: 'var(--carbs)' }}>{t.carbs}</div><div className="tiny muted">كارب g</div></div>
          <div><div className="num" style={{ color: 'var(--fat)' }}>{t.fat}</div><div className="tiny muted">دهون g</div></div>
          <div><div className="num" style={{ color: 'var(--water)' }}>{t.waterL}</div><div className="tiny muted">ماي L</div></div>
        </div>
        <div className="small muted mt">
          {wk < 0 ? <>المتوقع: تنزل حوالي <b className="num">{Math.abs(wk)}</b> كجم بالأسبوع</> : wk > 0 ? <>المتوقع: تزيد حوالي <b className="num">{wk}</b> كجم بالأسبوع</> : 'المتوقع: وزنك يثبت'}
          {p.targetWeightKg && wk !== 0 && Math.sign(p.targetWeightKg - p.weightKg) === Math.sign(wk) && (
            <> — توصل <b className="num">{p.targetWeightKg}</b> كجم بعد حوالي <b className="num">{Math.ceil(Math.abs((p.targetWeightKg - p.weightKg) / wk))}</b> أسبوع</>
          )}
        </div>
      </div>
    </>
  )
}
