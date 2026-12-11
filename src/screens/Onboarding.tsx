import { useState } from 'react'
import { ProfileForm } from '../components/ProfileForm'
import { saveProfile } from '../db/repo'
import type { Profile } from '../lib/types'

const START: Profile = { id: 'me', name: '', age: 22, heightCm: 168, weightKg: 98, sex: 'male', activity: 'moderate', goal: 'recomp', pace: 'fast', createdAt: '' }

export function Onboarding() {
  const [p, setP] = useState<Profile>(START)
  const valid = p.age > 10 && p.heightCm > 100 && p.weightKg > 30
  return (
    <div className="screen no-nav">
      <div className="title">🎮 أهلاً بك في LevelUp</div>
      <p className="muted mt-s">نبدأ بملفك عشان نحسب هدفك. تقدر تغيّره بعدين من الإعدادات.</p>
      <ProfileForm p={p} onChange={setP} />
      <div className="btns">
        <button className="save" disabled={!valid} onClick={() => saveProfile({ ...p, name: p.name.trim() || 'بطل', createdAt: new Date().toISOString() })}>ابدأ اللعبة ▶</button>
      </div>
    </div>
  )
}
