import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCircle } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/common/ToastProvider'
import { timeAgo } from '../lib/format'
import { EmptyState } from '../components/common/EmptyState'
import type { Notification } from '../types/domain'
import { NOTIFICATIONS_CHANGED, demoNotifications, markDemoNotificationsRead } from '../lib/demoData'

export function NotificationsPage() {
  const { user, isDemo } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()
  const [items, setItems] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)



  useEffect(() => {
    if (!user) return
    if (isDemo) { setItems(demoNotifications()); setLoading(false); return }
    let cancelled = false

    async function load() {
      setLoading(true)
      const { data, error } = await supabase.from('notifications').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }).limit(50)
      if (cancelled) return
      setLoading(false)
      if (error) { push(error.message, 'error'); return }
      setItems((data ?? []) as Notification[])
    }

    void load()
    const channel = supabase.channel(`notif-page-${user.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, (payload) => {
        setItems((prev) => [payload.new as Notification, ...prev])
        push((payload.new as Notification).title)
      })
      .subscribe()

    return () => {
      cancelled = true
      void supabase.removeChannel(channel)
    }
  }, [user?.id, push, isDemo])

  async function open(n: Notification) {
    if (!n.read_at) {
      if (isDemo) markDemoNotificationsRead([n.id])
      else { await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id); window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED)) }
      setItems((prev) => prev.map((x) => x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x))
    }
    if (n.claim_id) navigate(`/claim/${n.claim_id}`)
    else if (n.need_id) navigate(`/needs/${n.need_id}`)
  }

  async function markAllRead() {
    if (!user) return
    if (isDemo) markDemoNotificationsRead(items.map((n) => n.id))
    else { await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', user.id).is('read_at', null); window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED)) }
    setItems((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })))
  }

  const unread = items.filter((n) => !n.read_at).length

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="section-title">Notifications</h1>
          <p className="section-sub">{unread > 0 ? `${unread} unread` : 'You’re all caught up.'}</p>
        </div>
        {unread > 0 && <button type="button" onClick={() => void markAllRead()} className="btn btn-secondary"><CheckCircle size={18} aria-hidden="true" />Mark all read</button>}
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="surface h-24 animate-pulse" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState title="No notifications yet" body="When someone claims a need, messages you, or a match comes in, it’ll appear here." />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <button key={n.id} type="button" onClick={() => void open(n)} className={`surface block w-full p-5 text-left transition duration-200 hover:border-sky-400/20 cursor-pointer ${n.read_at ? '' : 'border-sky-400/20 bg-sky-400/10/30'}`}>
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${n.read_at ? 'bg-white/10 text-slate-400' : 'bg-sky-400/20 text-sky-300'}`}>
                  <Bell size={18} weight={n.read_at ? 'regular' : 'fill'} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="font-medium text-[var(--color-text)]">{n.title}</div>
                    <div className="shrink-0 text-xs text-[var(--color-text-muted)]">{timeAgo(n.created_at)}</div>
                  </div>
                  <div className="mt-1 text-sm text-[var(--color-text-muted)]">{n.body}</div>
                </div>
                {!n.read_at && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-sky-500" aria-label="Unread" />}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
