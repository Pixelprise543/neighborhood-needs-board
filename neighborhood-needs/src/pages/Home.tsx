import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowsClockwise, Plus } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/common/ToastProvider'
import { NeedRow } from '../components/needs/NeedCard'
import { NeedFilter, type NeedSort } from '../components/needs/NeedFilter'
import { EmptyState } from '../components/common/EmptyState'
import { listQueuedNeeds, type QueuedNeedDraft } from '../lib/offlineQueue'
import { DEMO_NEEDS } from '../lib/demoData'
import type { NeedCategory, NeedUrgency, SafeNeed } from '../types/domain'

type Tab = 'nearby' | 'mine' | 'claims'

function SkeletonRow() {
  return (
    <div className="grid grid-cols-[140px_1fr_200px_150px] items-center gap-4 px-4 py-5" aria-hidden="true">
      <div className="skeleton h-5 w-24" /><div><div className="skeleton h-5 w-2/3" /><div className="skeleton mt-2 h-4 w-1/2" /></div><div className="skeleton h-7 w-28 !rounded-full" /><div className="skeleton h-11 w-32 justify-self-end !rounded-full" />
    </div>
  )
}

type Group = 'today' | 'tomorrow' | 'weekend' | 'later'
const GROUPS: Array<{ key: Group; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: 'tomorrow', label: 'Tomorrow' },
  { key: 'weekend', label: 'This weekend' },
  { key: 'later', label: 'Later or any time' },
]
const URGENCY_RANK = { emergency: 0, high: 1, medium: 2, low: 3 } as const

function groupOf(need: SafeNeed): Group {
  const t = (need.time_window || '').toLowerCase()
  if (/today|tonight|now|asap|this (morning|afternoon|evening)/.test(t)) return 'today'
  if (/tomorrow/.test(t)) return 'tomorrow'
  if (/weekend|saturday|sunday/.test(t)) return 'weekend'
  return need.urgency === 'emergency' ? 'today' : 'later'
}

function nowLabel() {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function HomePage() {
  const { profile, user, isDemo } = useAuth()
  const { push } = useToast()
  const [tab, setTab] = useState<Tab>('nearby')
  const [radius, setRadius] = useState(2)
  const [category, setCategory] = useState<NeedCategory | ''>('')
  const [urgency, setUrgency] = useState<NeedUrgency | ''>('')
  const [sort, setSort] = useState<NeedSort>('when')
  const [query, setQuery] = useState('')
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
    if (radius < 10) return <button type="button" onClick={() => setRadius((r) => (r < 5 ? 5 : 10))} className="btn btn-primary"><ArrowsClockwise size={18} aria-hidden="true" />Search farther</button>
    return <Link to="/post-need" className="btn btn-primary"><Plus size={18} weight="bold" aria-hidden="true" />Post a need</Link>
  }, [tab, radius])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q ? items.filter((n) => `${n.title} ${n.description ?? ''} ${n.location_label ?? ''} ${n.poster.display_name}`.toLowerCase().includes(q)) : [...items]
    if (sort === 'nearest') list.sort((a, b) => a.distance_km - b.distance_km)
    if (sort === 'urgent') list.sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] || a.distance_km - b.distance_km)
    if (sort === 'newest') list.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
    return list
  }, [items, query, sort])

  const groups = useMemo(() => {
    if (sort !== 'when') {
      const label = sort === 'nearest' ? 'Nearest first' : sort === 'urgent' ? 'Most urgent first' : 'Newest first'
      return visible.length ? [{ key: 'later' as Group, label, needs: visible }] : []
    }
    const by = new Map<Group, SafeNeed[]>()
    for (const n of visible) { const g = groupOf(n); by.set(g, [...(by.get(g) ?? []), n]) }
    return GROUPS.map((g) => ({ ...g, needs: (by.get(g.key) ?? []).sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency]) })).filter((g) => g.needs.length)
  }, [visible, sort])

  const counts = useMemo(() => {
    if (category) return undefined
    const c: Partial<Record<NeedCategory, number>> = {}
    for (const n of items) c[n.category] = (c[n.category] ?? 0) + 1
    return c
  }, [items, category])

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'nearby', label: 'Nearby' },
    { key: 'mine', label: 'My posts' },
    { key: 'claims', label: 'Helping' },
  ]
  const heading = tab === 'nearby' ? 'Help needed near you' : tab === 'mine' ? 'Your posts' : 'Needs you are helping with'
  const area = profile?.location_label ? `${profile.location_label}${profile.zip ? ` ${profile.zip}` : ''}` : profile?.zip ? `ZIP ${profile.zip}` : undefined
  const countLine = tab === 'nearby' ? `${visible.length} ${visible.length === 1 ? 'need' : 'needs'} within ${radius} km${query.trim() ? ' matching your search' : ''}` : tab === 'mine' ? `${items.length} posted` : `${items.length} in progress`

  return (
    <div className={tab === 'nearby' ? 'grid gap-10 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12' : ''}>
      {tab === 'nearby' && (
        <aside className="enter-rise stagger-2 hidden lg:sticky lg:top-[112px] lg:block lg:self-start">
          <NeedFilter radius={radius} category={category} urgency={urgency} onRadius={setRadius} onCategory={setCategory} onUrgency={setUrgency} area={area} counts={counts} sort={sort} onSort={setSort} query={query} onQuery={setQuery} />
        </aside>
      )}

      <div className="min-w-0">
        <div className="enter-rise stagger-1 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <h1 className="text-[clamp(30px,2.4vw+16px,44px)] font-medium leading-[1.08] tracking-[-0.035em] text-[var(--color-text)]">{heading}</h1>
            <p className="mt-2 text-[16px] text-[var(--color-text-muted)]">
              {!isDemo && profile?.display_name ? `Hi ${profile.display_name.split(' ')[0]}. ` : ''}<span key={countLine} className="count-in tabular">{countLine}</span>
            </p>
          </div>
          <div className="flex h-11 items-center rounded-full border border-[var(--color-border-strong)] p-1" role="tablist" aria-label="Need views">
            {tabs.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
                className={`h-9 rounded-full px-4 text-[15px] font-medium transition-colors duration-150 ${tab === t.key ? 'bg-[var(--color-text)] text-[var(--color-bg)]' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'nearby' && (
          <div className="mt-6 lg:hidden">
            <NeedFilter compact radius={radius} category={category} urgency={urgency} onRadius={setRadius} onCategory={setCategory} onUrgency={setUrgency} counts={counts} sort={sort} onSort={setSort} query={query} onQuery={setQuery} />
          </div>
        )}

        {tab === 'mine' && queued.length > 0 && (
          <div className="mt-6 rounded-2xl bg-[var(--color-accent-soft)] p-4 text-[15px] text-[var(--color-text)]" role="status">
            <div className="font-medium">Waiting to post</div>
            <ul className="mt-1 space-y-1 text-[var(--color-text-muted)]">
              {queued.map((q) => <li key={q.id}>{String((q.payload as { title?: string }).title || 'Queued need')}: {q.status === 'failed' ? `failed, ${q.error}` : 'sends when you are back online'}</li>)}
            </ul>
          </div>
        )}

        <div className="mt-8">
          {loading ? (
            <div className="border-t border-[var(--color-border)]" aria-label="Loading needs">{Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)}</div>
          ) : items.length > 0 && visible.length === 0 ? (
            <EmptyState title={`No needs match "${query.trim()}"`} body="Try another word, or clear the search to see every need nearby." action={<button type="button" onClick={() => setQuery('')} className="btn btn-secondary">Clear search</button>} />
          ) : items.length === 0 ? (
            <EmptyState
              title={tab === 'nearby' ? `No needs within ${radius} km right now` : tab === 'mine' ? 'You have not posted a need yet' : 'You are not helping with anything yet'}
              body={tab === 'nearby' ? 'Search a little farther, or post the first need on your street.' : tab === 'mine' ? 'Write what you need in your own words. Neighbors within 2 km will see it.' : 'When you offer help on a neighbor’s need, it shows up here.'}
              action={emptyAction ?? (tab === 'mine' ? <Link to="/post-need" className="btn btn-primary"><Plus size={18} weight="bold" aria-hidden="true" />Post a need</Link> : undefined)}
            />
          ) : (
            <div key={`${tab}-${category}-${urgency}-${radius}`} className="grid">
              {groups.map((g, gi) => (
                <section key={g.key} aria-labelledby={`grp-${g.key}`} className="grid grid-cols-[minmax(0,1fr)] border-t border-[var(--color-border)] md:grid-cols-[150px_minmax(0,1fr)]">
                  <h2 id={`grp-${g.key}`} className="pt-5 text-[15px] font-medium text-[var(--color-text)] md:pt-[22px]">{g.label}</h2>
                  <ul className="@container grid grid-cols-[minmax(0,1fr)]">
                    {sort === 'when' && gi === 0 && g.key === 'today' && (
                      <li className="now-line" aria-hidden="true"><span className="tabular">Now, {nowLabel()}</span></li>
                    )}
                    {g.needs.map((need, i) => <NeedRow key={need.id} need={need} index={groups.slice(0, gi).reduce((n, x) => n + x.needs.length, 0) + i} now={sort === 'when' && gi === 0 && g.key === 'today' && i === 0} />)}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
