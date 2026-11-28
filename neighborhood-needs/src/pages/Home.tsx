import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowsClockwise, MapPin, PlusCircle, Sparkle } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/common/ToastProvider'
import { NeedCard } from '../components/needs/NeedCard'
import { NeedFilter } from '../components/needs/NeedFilter'
import { EmptyState } from '../components/common/EmptyState'
import { listQueuedNeeds, type QueuedNeedDraft } from '../lib/offlineQueue'
import { DEMO_NEEDS } from '../lib/demoData'
import { NeighborhoodPulse } from '../components/ui/NeighborhoodPulse'
import type { NeedCategory, NeedUrgency, SafeNeed } from '../types/domain'

type Tab = 'nearby' | 'mine' | 'claims'

function SkeletonCard() {
  return (
    <div className="surface p-5" aria-hidden="true">
      <div className="flex gap-2"><div className="skeleton h-6 w-20 !rounded-full" /><div className="skeleton h-6 w-24 !rounded-full" /></div>
      <div className="skeleton mt-4 h-5 w-2/3" />
      <div className="skeleton mt-2 h-4 w-full" />
      <div className="skeleton mt-2 h-4 w-4/5" />
      <div className="mt-4 flex gap-3"><div className="skeleton h-3 w-24" /><div className="skeleton h-3 w-20" /></div>
    </div>
  )
}

export function HomePage() {
  const { profile, user, isDemo } = useAuth()
  const { push } = useToast()
  const [tab, setTab] = useState<Tab>('nearby')
  const [radius, setRadius] = useState(2)
  const [category, setCategory] = useState<NeedCategory | ''>('')
  const [urgency, setUrgency] = useState<NeedUrgency | ''>('')
  const [items, setItems] = useState<SafeNeed[]>([])
  const [queued, setQueued] = useState<QueuedNeedDraft[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    if (!user) return
    setLoading(true)
    try {
      if (isDemo) {
        // Short simulated fetch so the demo shows the same loading state as the real feed.
        await new Promise((resolve) => setTimeout(resolve, 600))
        let demo = [...DEMO_NEEDS]
        if (tab === 'nearby') {
          demo = demo.filter((n) => n.distance_km <= radius && (!category || n.category === category) && (!urgency || n.urgency === urgency) && n.status !== 'cancelled')
        } else if (tab === 'mine') {
          demo = demo.filter((n) => n.is_own)
        } else {
          demo = []
        }
        setItems(demo)
        setQueued([])
        return
      }
      if (tab === 'nearby') {
        const { data, error } = await supabase.rpc('get_nearby_needs', {
          p_radius_km: radius,
          p_category: category || null,
          p_urgency: urgency || null,
        })
        if (error) throw error
        setItems((data ?? []) as SafeNeed[])
      } else if (tab === 'mine') {
        const { data, error } = await supabase.rpc('get_my_needs')
        if (error) throw error
        setItems((data ?? []) as SafeNeed[])
      } else {
        const { data, error } = await supabase.rpc('get_my_claims_feed')
        if (error) throw error
        setItems((data ?? []) as SafeNeed[])
      }
      setQueued(await listQueuedNeeds())
    } catch (e) {
      push(e instanceof Error ? e.message : 'Failed to load needs', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [tab, radius, category, urgency, user?.id, isDemo])

  useEffect(() => {
    if (isDemo) return
    const channel = supabase.channel('home-needs')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'needs' }, () => { void load() })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'claims' }, () => { void load() })
      .subscribe()
    const onOnline = () => { void load() }
    window.addEventListener('online', onOnline)
    return () => { void supabase.removeChannel(channel); window.removeEventListener('online', onOnline) }
  }, [tab, radius, category, urgency, user?.id, isDemo])

  const emptyAction = useMemo(() => {
    if (tab !== 'nearby') return null
    if (radius < 10) return <button type="button" onClick={() => setRadius((r) => (r < 5 ? 5 : 10))} className="btn btn-primary"><ArrowsClockwise size={18} aria-hidden="true" />Expand radius</button>
    return <Link to="/post-need" className="btn btn-primary"><PlusCircle size={18} aria-hidden="true" />Post a need</Link>
  }, [tab, radius])

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'nearby', label: 'Nearby' },
    { key: 'mine', label: 'My Needs' },
    { key: 'claims', label: 'My Claims' },
  ]

  return (
    <div className="space-y-6">
      <section className="surface overflow-hidden enter-rise stagger-1">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-400/15 px-3 py-1 text-xs font-medium text-sky-400">
              <Sparkle size={14} weight="fill" aria-hidden="true" />
              {isDemo ? 'Demo mode' : 'Community-powered help'}
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--color-text)] sm:text-4xl">Needs near you</h1>
            <p className="mt-2 max-w-2xl text-sm text-[var(--color-text-muted)] sm:text-base">
              {profile?.display_name ? `Welcome back, ${profile.display_name}. ` : ''}Browse local requests, offer a hand, and keep help close to home.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-sm text-[var(--color-text-muted)]">
              <span className="inline-flex items-center gap-1.5"><MapPin size={16} aria-hidden="true" className="text-emerald-600" />{profile?.location_label || (profile?.zip ? `ZIP ${profile.zip}` : 'Set your location')}</span>
              <span key={`${tab}-${items.length}`} className="count-in inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface-muted)] px-3 py-1">{items.length} {tab === 'nearby' ? 'nearby' : tab === 'mine' ? 'posted' : 'claimed'}</span>
            </div>
          </div>
          <div className="hidden flex-col items-end gap-4 md:flex">
            <div className="surface-muted hidden w-[300px] overflow-hidden lg:block">
              <NeighborhoodPulse titles={items.length ? items.map((n) => n.title) : DEMO_NEEDS.map((n) => n.title)} className="aspect-[37/26] w-full" />
            </div>
            <Link to="/post-need" className="btn btn-primary"><PlusCircle size={18} aria-hidden="true" />Post a need</Link>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2 enter-rise stagger-2" role="tablist" aria-label="Need views">
        {tabs.map((t) => {
          const active = tab === t.key
          return (
            <button key={t.key} type="button" role="tab" aria-selected={active} onClick={() => setTab(t.key)} className={`btn !rounded-full !px-4 !py-2 ${active ? 'bg-sky-500 text-sky-950 hover:bg-sky-400' : 'btn-secondary'}`}>
              {t.label}
            </button>
          )
        })}
      </div>

      {tab === 'nearby' && <div className="enter-rise stagger-3"><NeedFilter radius={radius} category={category} urgency={urgency} onRadius={setRadius} onCategory={setCategory} onUrgency={setUrgency} /></div>}

      {tab === 'mine' && queued.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="status">
          <div className="font-semibold">Pending sync</div>
          <div className="mt-1 space-y-1 text-amber-800">
            {queued.map((q) => <div key={q.id}>{String((q.payload as any).title || 'Queued need')} — {q.status === 'failed' ? `Failed: ${q.error}` : 'Waiting for connection'}</div>)}
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2" aria-label="Loading needs">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : items.length === 0 ? (
        <div className="enter-rise stagger-4">
          <EmptyState
            title={tab === 'nearby' ? 'No needs nearby yet' : tab === 'mine' ? 'You haven’t posted a need' : 'No claims yet'}
            body={tab === 'nearby' ? 'Try expanding your radius or be the first to ask for help in your area.' : tab === 'mine' ? 'When you post a need, it will show up here for easy tracking.' : 'When you claim a neighbor’s need, it will appear here.'}
            action={emptyAction ?? (tab === 'mine' ? <Link to="/post-need" className="btn btn-primary"><PlusCircle size={18} aria-hidden="true" />Post a need</Link> : undefined)}
          />
        </div>
      ) : (
        <div key={`${tab}-${category}-${urgency}-${radius}`} className="grid gap-4 md:grid-cols-2">
          {items.map((need, i) => <NeedCard key={need.id} need={need} index={i} />)}
        </div>
      )}
    </div>
  )
}
