import { useState } from 'react'
import { CustomFoodForm } from '../components/CustomFoodForm'
import { ProfileForm } from '../components/ProfileForm'
import { useToast } from '../components/Toast'
import { db } from '../db/db'
import { deleteCustomFood, saveProfile, saveSettings, useCustomFoods } from '../db/repo'
import type { CustomFood, Profile, Settings as S } from '../lib/types'

const MODELS: [string, string][] = [
  ['claude-haiku-5-5', 'Haiku 5.5 — سريع ورخيص (مقترح)'],
  ['claude-sonnet-5-5', 'Sonnet 5.5 — أدق، أغلى ×20'],
  ['claude-opus-5-5', 'Opus 5.5 — الأدق، أغلى ×40'],
]
const LANGS: [string, string][] = [['ar-OM', 'عربي — عُمان'], ['ar-SA', 'عربي — السعودية'], ['ar-AE', 'عربي — الإمارات'], ['en-US', 'English']]

export function Settings({ profile, settings, onClose }: { profile: Profile; settings: S; onClose: () => void }) {
  const toast = useToast()
  const [p, setP] = useState(profile)
  const [key, setKey] = useState(settings.apiKey ?? '')
  const [model, setModel] = useState(settings.model)
  const [lang, setLang] = useState(settings.speechLang)
  const [testing, setTesting] = useState(false)
  const foods = useCustomFoods()
  const [editing, setEditing] = useState<CustomFood | 'new' | null>(null)

  const save = async () => {
    await saveProfile(p)
    await saveSettings({ apiKey: key.trim() || undefined, model, speechLang: lang })
    toast({ title: '✓ انحفظت الإعدادات', kind: 'info' })
    onClose()
  }

  const test = async () => {
    setTesting(true)
    try {
      const { parseMealAI } = await import('../lib/ai')
      const r = await parseMealAI({ apiKey: key.trim(), model, text: 'بيضتين وخبز رخال' })
      toast({ title: '✓ المفتاح شغال', body: `فهم: ${r.items.map((i) => i.name).join('، ')}`, kind: 'info' })
    } catch (e) {
      toast({ title: '✗ المفتاح ما اشتغل', body: (e as Error).message, kind: 'info' })
    }
    setTesting(false)
  }

  const backup = async () => {
    const data = { exportedAt: new Date().toISOString(), profile: await db.profile.toArray(), meals: await db.meals.toArray(), water: await db.water.toArray(), customFoods: await db.customFoods.toArray(), plan: await db.plan.toArray(), workouts: await db.workouts.toArray() }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `levelup-backup-${data.exportedAt.slice(0, 10)}.json` })
    a.click(); URL.revokeObjectURL(url)
  }

  return (
    <div className="screen no-nav">
      <div className="hdr"><button onClick={onClose} aria-label="رجوع">✕</button><span>الإعدادات</span></div>

      <div className="section-title">👤 ملفك وهدفك</div>
      <ProfileForm p={p} onChange={setP} />

      <div className="section-title mt-l">🤖 الذكاء الاصطناعي (Claude)</div>
      <p className="tiny muted mt-s">بدون مفتاح، التطبيق يفهم الأكلات اللي في قاعدته بس. مع المفتاح يفهم أي كلام وأي أكلة. المفتاح ينحفظ في جوالك بس.</p>
      <label className="field"><span>مفتاح API</span>
        <input className="input num" type="password" autoComplete="off" value={key} placeholder="sk-ant-..." onChange={(e) => setKey(e.target.value)} />
      </label>
      <label className="field"><span>النموذج</span>
        <select className="input" value={model} onChange={(e) => setModel(e.target.value)}>{MODELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </label>
      <button className="ghost mt" disabled={!key.trim() || testing} onClick={test}>{testing ? '…' : 'جرّب المفتاح'}</button>

      <div className="section-title mt-l">🎙️ الصوت</div>
      <label className="field"><span>لغة التعرّف على الكلام</span>
        <select className="input" value={lang} onChange={(e) => setLang(e.target.value)}>{LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </label>

      <div className="section-title mt-l">🍽️ أكلاتي ({foods.length})</div>
      <p className="tiny muted mt-s">أكلات أضفتها بنفسك. التطبيق يفهمها من الصوت والكتابة.</p>
      {foods.map((f) => (
        <div key={f.id} className="meal-row">
          <button className="grow" style={{ textAlign: 'right' }} onClick={() => setEditing(f)}>
            <span className="bold">{f.name}</span> <span className="tiny muted">— {f.unit === 'g' || f.unit === 'ml' ? `${f.gramsPerUnit}${f.unit}` : `1 ${f.unit}`}</span>
          </button>
          <span className="k">{f.perUnit.kcal}</span>
          <button className="x" aria-label={`احذف ${f.name}`} onClick={() => deleteCustomFood(f.id)}>×</button>
        </div>
      ))}
      <button className="ghost mt" onClick={() => setEditing('new')}>＋ أكلة جديدة</button>
      {editing && <CustomFoodForm initial={editing === 'new' ? undefined : editing} onCancel={() => setEditing(null)} onDone={() => setEditing(null)} />}

      <div className="section-title mt-l">💾 بياناتك</div>
      <button className="ghost mt" onClick={backup}>تنزيل نسخة احتياطية</button>

      <div className="btns">
        <button className="ghost" onClick={onClose}>إلغاء</button>
        <button className="save" onClick={save}>احفظ</button>
      </div>
    </div>
  )
}
