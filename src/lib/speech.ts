// Thin wrapper over the browser's free speech recognition (Safari on iPhone, Chrome on Android).
// When it is missing or fails (e.g. some iPhone home-screen apps), the UI falls back to the
// text box, where the keyboard's own 🎙️ dictation works well in Arabic.

type Rec = {
  lang: string; continuous: boolean; interimResults: boolean
  start(): void; stop(): void; abort(): void
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}

function ctor(): (new () => Rec) | undefined {
  const w = window as unknown as Record<string, unknown>
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => Rec) | undefined
}

export const speechSupported = () => typeof window !== 'undefined' && !!ctor()

export interface Listener { stop(): void }

export function listen(lang: string, onText: (finalText: string, interim: string) => void, onEnd: (error?: string) => void): Listener | null {
  const C = ctor()
  if (!C) return null
  const rec = new C()
  rec.lang = lang
  rec.continuous = true
  rec.interimResults = true
  let finalText = ''
  rec.onresult = (e) => {
    let interim = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) finalText += r[0].transcript + ' '
      else interim += r[0].transcript
    }
    onText(finalText.trim(), interim)
  }
  let err: string | undefined
  rec.onerror = (e) => { err = e.error }
  rec.onend = () => onEnd(err)
  try { rec.start() } catch { return null }
  return { stop: () => rec.stop() }
}
