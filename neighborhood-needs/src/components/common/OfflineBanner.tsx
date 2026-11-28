import { useEffect, useState } from 'react'
import { WifiSlash } from '@phosphor-icons/react'
import { useOfflineSync } from '../../hooks/useOfflineSync'

export function OfflineBanner() {
  useOfflineSync()
  const [online, setOnline] = useState(navigator.onLine)
  const [backOnline, setBackOnline] = useState(false)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const on = () => {
      setOnline(true)
      setBackOnline(true)
      clearTimeout(timer)
      timer = setTimeout(() => setBackOnline(false), 2500)
    }
    const off = () => { clearTimeout(timer); setBackOnline(false); setOnline(false) }
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  if (online && backOnline) {
    return (
      <div className="banner-in border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-900" role="status" aria-live="polite">
        <div className="page-wrap flex items-center justify-center gap-2 text-center">
          <svg className="check-draw text-emerald-700" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5 10 17 19 7" /></svg>
          <span>Back online. Sending any needs you posted offline.</span>
        </div>
      </div>
    )
  }
  if (online) return null
  return (
    <div className="banner-in border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900" role="status" aria-live="polite">
      <div className="page-wrap flex items-center justify-center gap-2 text-center">
        <WifiSlash size={16} weight="bold" aria-hidden="true" className="breathe text-amber-700" />
        <span>You’re offline. New needs will be queued; other actions need a connection.</span>
      </div>
    </div>
  )
}
