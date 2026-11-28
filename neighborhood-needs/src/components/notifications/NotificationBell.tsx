import { useEffect, useId, useRef, useState } from 'react'
import { Bell } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'
import { NOTIFICATIONS_CHANGED, demoNotifications } from '../../lib/demoData'

export function NotificationBell({ mobile = false, active = false }: { mobile?: boolean; active?: boolean }) {
  const { user, isDemo } = useAuth()
  const [count, setCount] = useState(0)
  const instanceId = useId()

  useEffect(() => {
    if (!user) return
    if (isDemo) {
      const sync = () => setCount(demoNotifications().filter((n) => !n.read_at).length)
      sync()
      window.addEventListener(NOTIFICATIONS_CHANGED, sync)
      return () => window.removeEventListener(NOTIFICATIONS_CHANGED, sync)
    }
    let cancelled = false

    async function load() {
      const { count: c } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user!.id).is('read_at', null)
      if (!cancelled) setCount(c ?? 0)
    }

    void load()
    const onChanged = () => { void load() }
    window.addEventListener(NOTIFICATIONS_CHANGED, onChanged)
    const channel = supabase.channel(`notif-bell-${user.id}-${instanceId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, () => { void load() })
      .subscribe()

    return () => {
      cancelled = true
      window.removeEventListener(NOTIFICATIONS_CHANGED, onChanged)
      void supabase.removeChannel(channel)
    }
  }, [user?.id, instanceId, isDemo])

  // Ring the bell only when the unread count goes up, not on first load.
  const prevCount = useRef<number | null>(null)
  const [ringKey, setRingKey] = useState(0)
  useEffect(() => {
    if (prevCount.current !== null && count > prevCount.current) setRingKey((k) => k + 1)
    prevCount.current = count
  }, [count])
  const bellClass = ringKey > 0 ? 'bell-ring' : ''

  const label = count > 0 ? `Notifications, ${count} unread` : 'Notifications'

  if (mobile) {
    return (
      <span className="relative flex flex-col items-center gap-1">
        <Bell key={ringKey} size={22} weight={active ? 'fill' : 'regular'} aria-hidden="true" className={bellClass} />
        <span>Inbox</span>
        {count > 0 && <span key={count} className="pop-in absolute -right-1 -top-1 min-w-5 rounded-full bg-[var(--color-danger)] px-1.5 py-0.5 text-[12px] font-semibold leading-none text-white">{count > 99 ? '99+' : count}</span>}
        <span className="sr-only">{label}</span>
      </span>
    )
  }

  return (
    <span className="relative inline-flex items-center gap-2">
      <Bell key={ringKey} size={18} aria-hidden="true" className={bellClass} />
      <span>Notifications</span>
      {count > 0 && <span key={count} className="pop-in min-w-5 rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-semibold leading-none text-white">{count > 99 ? '99+' : count}</span>}
      <span className="sr-only" aria-live="polite">{label}</span>
    </span>
  )
}
