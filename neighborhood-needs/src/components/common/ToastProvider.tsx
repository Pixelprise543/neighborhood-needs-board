import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { CheckCircle, WarningCircle, X } from '@phosphor-icons/react'

type Toast = { id: string; message: string; tone?: 'default' | 'error' }

const ToastContext = createContext<{ push: (message: string, tone?: Toast['tone']) => void } | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((message: string, tone: Toast['tone'] = 'default') => {
    const id = crypto.randomUUID()
    setToasts((t) => [...t, { id, message, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])
  const dismiss = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const value = useMemo(() => ({ push }), [push])
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end" aria-live="polite" aria-atomic="true">
        {toasts.map((t) => {
          const error = t.tone === 'error'
          const Icon = error ? WarningCircle : CheckCircle
          return (
            <div key={t.id} className={`toast-enter pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-xl ${error ? 'border-red-400/30 bg-red-950/80 text-red-200' : 'border-sky-400/20 bg-[#0b2233]/90 text-[var(--color-text)]'}`} role={error ? 'alert' : 'status'}>
              <Icon size={18} weight="fill" className={error ? 'mt-0.5 text-red-500' : 'mt-0.5 text-emerald-600'} aria-hidden="true" />
              <div className="flex-1">{t.message}</div>
              <button type="button" onClick={() => dismiss(t.id)} className="rounded-md p-1 text-slate-400 transition-[background-color,color,transform] duration-150 hover:bg-black/5 hover:text-slate-700 cursor-pointer active:scale-[0.96]" aria-label="Dismiss notification" style={{ transitionTimingFunction: 'var(--ease-out)' }}>
                <X size={14} weight="bold" aria-hidden="true" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
