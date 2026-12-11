import { useState } from 'react'
import { saveCustomFood } from '../db/repo'
import type { CustomFood } from '../lib/types'

const UNITS = ['حبة', 'قطعة', 'صحن', 'علبة', 'كوب', 'ملعقة', 'شريحة', 'g', 'ml']

/** Add / edit one of "my foods" — values per ONE portion, as printed on the label or menu. */
export function CustomFoodForm({ initial, initialName = '', onDone, onCancel }: { initial?: CustomFood; initialName?: string; onDone: (f: CustomFood) => void; onCancel: () => void }) {
  const [name, setName] = useState(initial?.name ?? initialName)
  const [aliases, setAliases] = useState(initial?.aliases.join('، ') ?? '')
  const [unit, setUnit] = useState(initial?.unit ?? 'حبة')
  const [grams, setGrams] = useState(initial ? String(initial.gramsPerUnit) : '')
  const [v, setV] = useState({
    kcal: initial ? String(initial.perUnit.kcal) : '', protein: initial ? String(initial.perUnit.protein) : '',
    carbs: initial ? String(initial.perUnit.carbs) : '', fat: initial ? String(initial.perUnit.fat) : '',
  })
  const isMass = unit === 'g' || unit === 'ml'
  const n = (s: string) => Number(s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))) || 0
  const valid = name.trim().length > 1 && n(v.kcal) > 0 && (!isMass || n(grams) > 0)
  const field = (k: keyof typeof v, label: string, color: string) => (
    <label className="field" style={{ marginTop: 8 }}><span style={{ color }}>{label}</span>
      <input className="input num" inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} aria-label={label} />
    </label>
  )

  const save = async () => {
    const f = await saveCustomFood({
      id: initial?.id, name: name.trim(),
      aliases: aliases.split(/[،,]/).map((a) => a.trim()).filter(Boolean),
      unit, gramsPerUnit: n(grams) || 100,
      perUnit: { kcal: n(v.kcal), protein: n(v.protein), carbs: n(v.carbs), fat: n(v.fat) },
    })
    onDone(f)
  }

  return (
    <div className="modal-bg" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="bold" style={{ fontSize: 18 }}>{initial ? 'تعديل أكلة' : '➕ أكلة جديدة'}</div>
        <p className="tiny muted mt-s">اكتب القيم لحصة وحدة، مثل ما هي مكتوبة على الغلاف أو المنيو.</p>
        <label className="field"><span>الاسم</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً: كنافة" aria-label="اسم الأكلة" /></label>
        <label className="field"><span>أسماء ثانية تقولها (اختياري، افصل بفاصلة)</span><input className="input" value={aliases} onChange={(e) => setAliases(e.target.value)} placeholder="كنافه نابلسية، كنافة بالجبن" /></label>
        <div className="cols2">
          <label className="field"><span>الحصة الوحدة</span>
            <select className="input" value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="الوحدة">{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
          </label>
          <label className="field"><span>{isMass ? `كم ${unit} في الحصة` : 'وزن الحصة g (اختياري)'}</span>
            <input className="input num" inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} placeholder={isMass ? '100' : '—'} aria-label="وزن الحصة" />
          </label>
        </div>
        <div className="cols2">
          {field('kcal', 'سعرات', 'var(--green)')}
          {field('protein', 'بروتين g', 'var(--protein)')}
          {field('carbs', 'كارب g', 'var(--carbs)')}
          {field('fat', 'دهون g', 'var(--fat)')}
        </div>
        <div className="row mt-l">
          <button className="ghost grow" onClick={onCancel}>إلغاء</button>
          <button className="save grow" disabled={!valid} onClick={save} data-testid="save-food">احفظ الأكلة</button>
        </div>
      </div>
    </div>
  )
}
