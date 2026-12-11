import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

export interface ToastMsg { title: string; body?: ReactNode; kind?: 'success' | 'info'; action?: { label: string; run: () => void } }

const Ctx = createContext<(t: ToastMsg) => void>(() => {})
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<ToastMsg | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const show = useCallback((t: ToastMsg) => {
    setMsg(t)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMsg(null), t.action ? 6000 : 3800)
    navigator.vibrate?.(40)
  }, [])
  return (
    <Ctx.Provider value={show}>
      {children}
      {msg && (
        <div className={`toast ${msg.kind === 'info' ? 'info' : ''}`} role="status" onClick={() => setMsg(null)}>
          <div className="row between">
            <div className="bold">{msg.title}</div>
            {msg.action && (
              <button className="link" onClick={(e) => { e.stopPropagation(); msg.action!.run(); setMsg(null) }}>{msg.action.label}</button>
            )}
          </div>
          {msg.body && <div className="small muted mt-s">{msg.body}</div>}
        </div>
      )}
    </Ctx.Provider>
  )
}
