import { useEffect, useRef, useState } from 'react'
import { listen, speechSupported, type Listener } from '../lib/speech'

const SPEECH_ERRORS: Record<string, string> = {
  'not-allowed': 'ما في إذن للمايك. فعّله من إعدادات Safari، أو استخدم 🎙️ الكيبورد.',
  'service-not-allowed': 'التعرّف على الصوت ما يشتغل هنا. اضغط في المربع واستخدم 🎙️ الكيبورد.',
  'no-speech': 'ما سمعت شي. جرّب مرة ثانية.',
  network: 'التعرّف على الصوت يحتاج إنترنت.',
}

export function Capture({ mode, lang, onDone, onCancel }: { mode: 'voice' | 'text'; lang: string; onDone: (text: string, source: 'voice' | 'text') => void; onCancel: () => void }) {
  const canListen = mode === 'voice' && speechSupported()
  const [text, setText] = useState('')
  const [interim, setInterim] = useState('')
  const [live, setLive] = useState(false)
  const [error, setError] = useState<string>()
  const rec = useRef<Listener | null>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const usedVoice = useRef(false)

  const session = useRef(0)
  const start = () => {
    setError(undefined)
    const base = text ? text + ' ' : ''
    const my = ++session.current // ignore events from an older, already-stopped recognizer
    rec.current = listen(lang, (fin, int) => { if (my !== session.current) return; usedVoice.current = true; setText(base + fin); setInterim(int) }, (err) => {
      if (my !== session.current) return
      setLive(false); setInterim('')
      if (err && err !== 'aborted') setError(SPEECH_ERRORS[err] ?? `خطأ في الصوت (${err})`)
    })
    setLive(!!rec.current)
    if (!rec.current) setError(SPEECH_ERRORS['service-not-allowed'])
  }
  const stop = () => rec.current?.stop()

  useEffect(() => {
    if (canListen) start()
    else area.current?.focus()
    return () => { session.current++; rec.current?.stop() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ready = text.trim().length > 1

  return (
    <div className="screen no-nav">
      <div className="hdr"><button onClick={onCancel} aria-label="إلغاء">✕</button><span>{canListen ? 'قول شو أكلت' : 'اكتب شو أكلت'}</span></div>
      <p className="muted small mt-s">مثال: "تغديت صحن رز مع 150 جرام دجاج وسلطة وشربت لبن"</p>

      <div className="card capture-box mt">
        {live ? (
          <div>{text} <span className="interim">{interim}</span>{!text && !interim && <span className="dim">أسمعك… 🎧</span>}</div>
        ) : (
          <textarea ref={area} value={text} onChange={(e) => setText(e.target.value)} placeholder={canListen ? 'اضغط المايك وتكلّم، أو اكتب هنا' : 'اكتب هنا… أو اضغط 🎙️ في الكيبورد وتكلّم'} data-testid="meal-text" />
        )}
      </div>
      {error && <div className="warn">{error}</div>}
      {!speechSupported() && mode === 'voice' && <div className="warn">المتصفح هذا ما يدعم التعرّف على الصوت داخل التطبيق. اضغط في المربع واستخدم زر 🎙️ في كيبورد الآيفون.</div>}

      {canListen && (
        <div className="center mt-l">
          <button className={`mic ${live ? 'live' : ''}`} style={{ margin: '0 auto' }} onClick={live ? stop : start} aria-label={live ? 'وقف' : 'سجّل'}>{live ? '⏹' : '🎙️'}</button>
          <div className="muted small mt">{live ? 'اضغط لما تخلص' : 'اضغط وتكلّم'}</div>
        </div>
      )}

      <div className="btns">
        <button className="ghost" onClick={onCancel}>إلغاء</button>
        <button className="save" disabled={!ready || live} onClick={() => onDone(text.trim(), usedVoice.current ? 'voice' : 'text')} data-testid="analyze">حلّل الوجبة ⚡</button>
      </div>
    </div>
  )
}
