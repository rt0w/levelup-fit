import { useEffect, useRef, useState } from 'react'
import { CustomFoodForm } from '../components/CustomFoodForm'
import { deleteMeal, getMeal, saveMeal } from '../db/repo'
import { customToFood, portionOptionsFor } from '../lib/foods'
import { uid } from '../lib/uid'
import { analyzeText } from '../lib/analyze'
import { GENERIC_UNIT_GRAMS, parseQuantityAnswer } from '../lib/localParser'
import { itemMacros, mealTotals } from '../lib/nutrition'
import { listen, speechSupported } from '../lib/speech'
import type { CustomFood, Meal, MealItem, MealSource, MealType, PortionOption, Settings } from '../lib/types'
import { MEAL_LABEL } from './Home'

const UNIT_LABEL: Record<string, string> = { g: 'g', ml: 'ml' }
const unitLabel = (u: string) => UNIT_LABEL[u] ?? u
const gramsFor = (it: MealItem, unit: string) => (unit === 'g' || unit === 'ml' ? 1 : it.units?.[unit] ?? GENERIC_UNIT_GRAMS[unit] ?? 100)

interface Props {
  mealId?: string
  text?: string
  source?: MealSource
  settings: Settings
  kcalTarget: number
  kcalEatenToday: number
  onSaved: (meal: Meal, isNew: boolean) => void
  onDeleted: (meal: Meal) => void
  onClose: () => void
}

export function Review({ mealId, text = '', source = 'voice', settings, kcalTarget, kcalEatenToday, onSaved, onDeleted, onClose }: Props) {
  const [orig, setOrig] = useState<Meal>()
  const [transcript, setTranscript] = useState(text)
  const [analyzedText, setAnalyzedText] = useState(text)
  const [items, setItems] = useState<MealItem[]>([])
  const [type, setType] = useState<MealType>('snack')
  const [busy, setBusy] = useState(true)
  const [warning, setWarning] = useState<string>()
  const [unknown, setUnknown] = useState<string[]>([])
  const [adding, setAdding] = useState('')
  const [confirmDel, setConfirmDel] = useState(false)
  const [listeningFor, setListeningFor] = useState<string>()
  const [newFood, setNewFood] = useState<string | null>(null) // name to prefill, or null = closed
  const qtyRefs = useRef<Record<string, HTMLInputElement | null>>({})

  const run = async (t: string, append = false) => {
    setBusy(true)
    const r = await analyzeText(t, settings)
    setItems((cur) => (append ? [...cur, ...r.items] : r.items))
    if (!append) { setType(r.type); setAnalyzedText(t) }
    setWarning(r.warning ?? (r.items.length === 0 ? 'ما عرفت ولا أكلة. عدّل النص أو أضف المكوّن يدوي، أو فعّل الذكاء الاصطناعي من الإعدادات.' : undefined))
    setUnknown(r.unknown)
    setBusy(false)
  }

  useEffect(() => {
    if (mealId) {
      getMeal(mealId).then((m) => {
        if (!m) return onClose()
        setOrig(m); setTranscript(m.transcript); setAnalyzedText(m.transcript); setItems(m.items); setType(m.type); setBusy(false)
      })
    } else run(text)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mealId])

  const update = (id: string, patch: Partial<MealItem>) => setItems((list) => list.map((it) => (it.id === id ? { ...it, ...patch } : it)))
  const choose = (it: MealItem, o: PortionOption) => update(it.id, { qty: o.qty, unit: o.unit, gramsPerUnit: gramsFor(it, o.unit), confidence: 'medium', note: undefined })

  const answerByVoice = (it: MealItem) => {
    if (!speechSupported()) { qtyRefs.current[it.id]?.focus(); return }
    setListeningFor(it.id)
    const l = listen(settings.speechLang, (fin) => {
      if (!fin) return
      const a = parseQuantityAnswer(fin)
      if (a.qty !== undefined) {
        const unit = a.unit ?? it.unit
        update(it.id, { qty: a.qty, unit, gramsPerUnit: gramsFor(it, unit), confidence: 'high', note: undefined })
      } else if (a.size !== undefined && it.portionOptions[a.size]) choose(it, it.portionOptions[a.size])
      l?.stop()
    }, () => setListeningFor(undefined))
    if (!l) { setListeningFor(undefined); qtyRefs.current[it.id]?.focus() }
  }

  /** a custom food was just created: put it in the meal (1 portion) and drop it from "unknown" */
  const addCustom = (c: CustomFood) => {
    const f = customToFood(c)
    const isMass = c.unit === 'g' || c.unit === 'ml'
    setItems((l) => [...l, {
      id: uid(), name: f.name, qty: isMass ? c.gramsPerUnit : 1, unit: c.unit, gramsPerUnit: f.units[c.unit],
      per100: f.per100, confidence: 'high', portionOptions: portionOptionsFor(f), units: f.units,
    }])
    setUnknown((u) => u.filter((w) => w !== newFood))
    if (warning?.startsWith('ما عرفت ولا')) setWarning(undefined)
    setNewFood(null)
  }

  const totals = mealTotals(items)
  const missing = items.filter((i) => i.qty === null || i.qty <= 0)
  const leftAfter = kcalTarget - (kcalEatenToday - (orig?.totals.kcal ?? 0)) - totals.kcal
  const canSave = !busy && items.length > 0 && missing.length === 0

  const save = async () => {
    const meal = await saveMeal({ id: orig?.id, time: orig?.time ?? new Date().toISOString(), type, transcript, items, source: orig?.source ?? source })
    onSaved(meal, !orig)
  }

  return (
    <div className="screen no-nav">
      <div className="hdr">
        <button onClick={onClose} aria-label="إغلاق">✕</button>
        <span>{orig ? 'تعديل الوجبة' : 'مراجعة الوجبة'}</span>
      </div>

      <div className="seg mt">
        {(Object.keys(MEAL_LABEL) as MealType[]).map((t) => (
          <button key={t} className={t === type ? 'on' : ''} onClick={() => setType(t)}>{MEAL_LABEL[t]}</button>
        ))}
      </div>

      <div className="bubble">
        <textarea rows={2} value={transcript} onChange={(e) => setTranscript(e.target.value)} aria-label="النص" />
        <div className="row between tiny dim">
          <span>🟢 متأكد · 🟡 تقدير · 🔴 يحتاج جوابك</span>
          {transcript.trim() !== analyzedText.trim() && transcript.trim() && <button className="link" onClick={() => run(transcript)}>🔄 حلّل من جديد</button>}
        </div>
      </div>

      {warning && <div className="warn">{warning}</div>}
      {busy && <><div className="spinner" /><div className="center muted small">أحلل الوجبة…</div></>}

      {!busy && items.map((it) => {
        const ask = it.qty === null
        const mac = itemMacros(it)
        const units = Array.from(new Set([it.unit, ...Object.keys(it.units ?? {}), 'g']))
        return (
          <div key={it.id} className={`ing ${ask ? 'ask' : ''}`} data-testid="item">
            <div className="row">
              <span className={`dot ${ask ? 'low' : it.confidence}`} />
              <div className="n grow">{it.name}</div>
              <span className="kc">{ask ? '—' : mac.kcal}</span>
              <button className="x" aria-label={`احذف ${it.name}`} onClick={() => setItems((l) => l.filter((x) => x.id !== it.id))}>×</button>
            </div>
            <div className="row mt-s" style={{ paddingInlineStart: 20 }}>
              <div className="qty">
                <input ref={(el) => { qtyRefs.current[it.id] = el }} inputMode="decimal" value={it.qty ?? ''} placeholder="؟" aria-label={`كمية ${it.name}`}
                  onChange={(e) => {
                    const v = e.target.value.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
                    update(it.id, { qty: v === '' ? null : Number(v) || 0, confidence: 'high', note: undefined })
                  }} />
                <select value={it.unit} aria-label="الوحدة" onChange={(e) => update(it.id, { unit: e.target.value, gramsPerUnit: gramsFor(it, e.target.value) })}>
                  {units.map((u) => <option key={u} value={u}>{unitLabel(u)}</option>)}
                </select>
              </div>
              <div className="grow tiny" style={{ color: ask ? '#ff8aa8' : 'var(--dim)' }}>
                {ask ? '⚠ ما ذكرت الكمية — كم أكلت؟' : <><span className="num">{Math.round((it.qty ?? 0) * it.gramsPerUnit)}g · P {mac.protein} · C {mac.carbs} · F {mac.fat}</span>{it.note && <div>{it.note}</div>}</>}
              </div>
            </div>
            {ask && (
              <div className="chips">
                {it.portionOptions.map((o) => <button key={o.label} className="chip" onClick={() => choose(it, o)}>{o.label}</button>)}
                <button className={`chip ${listeningFor === it.id ? 'on' : ''}`} onClick={() => answerByVoice(it)}>{listeningFor === it.id ? '🎧 أسمعك' : '🎙️ / اكتب'}</button>
              </div>
            )}
          </div>
        )
      })}

      {!busy && unknown.length > 0 && (
        <div className="warn">
          ما عرفت هذي الكلمات. لو هي أكلة، اضغطها وأضف قيمها مرة وحدة، والتطبيق بيتذكرها:
          <div className="row mt-s" style={{ flexWrap: 'wrap', gap: 6 }}>
            {unknown.map((w) => <button key={w} className="chip neutral" style={{ flex: 'none', padding: '6px 10px' }} onClick={() => setNewFood(w)}>➕ {w}</button>)}
          </div>
        </div>
      )}

      {!busy && (
        <div className="row mt">
          <input className="input grow" value={adding} placeholder="➕ أضف مكوّن: مثلاً 2 ملعقة زيت زيتون" onChange={(e) => setAdding(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && adding.trim()) { run(adding, true); setAdding('') } }} />
          <button className="ghost" style={{ padding: '12px 14px' }} disabled={!adding.trim()} onClick={() => { run(adding, true); setAdding('') }}>أضف</button>
        </div>
      )}
      {!busy && <button className="link mt" onClick={() => setNewFood('')} data-testid="new-food">＋ أكلة جديدة مب موجودة (بقيمها)</button>}
      {newFood !== null && <CustomFoodForm initialName={newFood} onCancel={() => setNewFood(null)} onDone={addCustom} />}

      {!busy && items.length > 0 && (
        <div className="tot">
          <div className="row between"><span className="bold">المجموع</span><span className="kk num" data-testid="meal-total">{totals.kcal}</span></div>
          <div className="row small" style={{ gap: 14, color: '#bfe' }}>
            <span>🥩 P <span className="num">{totals.protein}g</span></span>
            <span>🍚 C <span className="num">{totals.carbs}g</span></span>
            <span>🧈 F <span className="num">{totals.fat}g</span></span>
          </div>
          <div className="small muted mt-s">
            {missing.length > 0
              ? <>⚠ جاوب عن كمية: <b>{missing.map((m) => m.name).join('، ')}</b></>
              : leftAfter >= 0 ? <>بعد الحفظ: باقي لك <b className="num" style={{ color: 'var(--green)' }}>{leftAfter}</b> سعرة اليوم</>
              : <>بعد الحفظ: بتتعدى هدفك بـ <b className="num" style={{ color: 'var(--red)' }}>{-leftAfter}</b> سعرة</>}
          </div>
        </div>
      )}

      <div className="btns">
        {orig
          ? <button className="ghost danger" onClick={() => setConfirmDel(true)}>🗑️ احذف</button>
          : <button className="ghost" onClick={onClose}>إلغاء</button>}
        <button className="save" disabled={!canSave} onClick={save} data-testid="save">
          {orig ? 'احفظ التعديل' : <>حفظ <bdi dir="ltr">+{items.every((i) => i.confidence !== 'low') ? 35 : 25} XP</bdi></>}
        </button>
      </div>

      {confirmDel && orig && (
        <div className="modal-bg" onClick={() => setConfirmDel(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="bold">تحذف وجبة {MEAL_LABEL[orig.type]} ({orig.totals.kcal} سعرة)؟</div>
            <div className="row mt">
              <button className="ghost grow" onClick={() => setConfirmDel(false)}>لا</button>
              <button className="ghost danger grow" data-testid="confirm-delete" onClick={async () => { await deleteMeal(orig.id); onDeleted(orig) }}>نعم، احذف</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
