import { useState } from 'react'
import { EXERCISES, MUSCLE_LABEL } from '../lib/exercises'
import { normalizeArabic } from '../lib/foods'
import type { Muscle } from '../lib/types'

/** bottom sheet to pick an exercise; `muscle` pre-filters (used for "swap") */
export function ExercisePicker({ muscle, title, onPick, onClose }: { muscle?: Muscle; title: string; onPick: (id: string) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [m, setM] = useState<Muscle | 'all'>(muscle ?? 'all')
  const nq = normalizeArabic(q)
  const list = EXERCISES.filter((e) => (m === 'all' || e.muscle === m) && (!nq || normalizeArabic(e.name).includes(nq) || e.en.toLowerCase().includes(nq)))
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
        <div className="bold" style={{ fontSize: 18 }}>{title}</div>
        <input className="input mt" placeholder="🔍 ابحث: بنش، squat…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="row mt-s" style={{ overflowX: 'auto', gap: 6, paddingBottom: 4 }}>
          {(['all', ...Object.keys(MUSCLE_LABEL)] as (Muscle | 'all')[]).map((k) => (
            <button key={k} className={`chip neutral ${k === m ? 'on' : ''}`} style={{ flex: 'none', padding: '6px 10px', background: k === m ? 'var(--purple)' : undefined }} onClick={() => setM(k)}>
              {k === 'all' ? 'الكل' : MUSCLE_LABEL[k]}
            </button>
          ))}
        </div>
        <div style={{ overflowY: 'auto', marginTop: 6 }}>
          {list.map((e) => (
            <button key={e.id} className="meal-row" onClick={() => onPick(e.id)}>
              <span className="grow"><span className="bold">{e.name}</span><div className="tiny dim">{e.en} · {MUSCLE_LABEL[e.muscle]}</div></span>
              <span className="tiny muted">{e.compound ? 'مركّب' : 'عزل'}</span>
            </button>
          ))}
          {!list.length && <div className="muted small mt">ما في نتائج</div>}
        </div>
      </div>
    </div>
  )
}
