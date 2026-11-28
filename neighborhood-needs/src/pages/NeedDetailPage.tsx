import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, CircleNotch, Clock, HandHeart, MapPin, Package, Star, Toolbox, UserCircle } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/common/ToastProvider'
import { CATEGORY_LABELS, URGENCY_LABELS, URGENCY_STYLES, kmLabel } from '../lib/format'
import { approxAreaLabel } from '../lib/geo'
import { DEMO_NEEDS } from '../lib/demoData'

interface NeedDetail {
  id: string
  poster_id: string
  title: string
  description: string | null
  category: keyof typeof CATEGORY_LABELS
  urgency: keyof typeof URGENCY_LABELS
  zip: string
  location_label: string | null
  time_window: string | null
  estimated_duration_minutes: number | null
  required_skills: string[]
  required_items: string[]
  status: string
  distance_km: number
  is_own: boolean
  poster: { display_name: string; tags: string[]; avg_rating: number | null; rating_count: number; completed_helps: number }
  active_claim_id: string | null
}

export function NeedDetailPage() {
  const { id } = useParams()
  const { user, isDemo } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()
  const [need, setNeed] = useState<NeedDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [claiming, setClaiming] = useState(false)
  const [claimed, setClaimed] = useState(false)

  async function load() {
    if (!id) return
    setLoading(true)
    if (isDemo) {
      // Demo needs live in memory, not in Supabase.
      const demo = DEMO_NEEDS.find((n) => n.id === id)
      setNeed(demo ? { ...demo, required_skills: [], required_items: [], active_claim_id: null } : null)
      setLoading(false)
      return
    }
    const { data, error } = await supabase.rpc('get_need_safe_detail', { p_need_id: id })
    setLoading(false)
    if (error) { push(error.message, 'error'); return }
    setNeed(data as NeedDetail)
  }

  useEffect(() => { void load() }, [id, isDemo])

  async function claim() {
    if (!id) return
    setClaiming(true)
    if (isDemo) {
      // Same feedback as a real claim, but nothing is saved and there is no claim page to open.
      await new Promise((resolve) => setTimeout(resolve, 650))
      setClaiming(false)
      setClaimed(true)
      push('Claimed. In demo mode nothing is saved.')
      return
    }
    const { data, error } = await supabase.rpc('claim_need', { p_need_id: id })
    setClaiming(false)
    if (error) { push(error.message.includes('claimed') ? 'Someone else claimed this' : error.message, 'error'); void load(); return }
    const claimId = (data as { id: string })?.id
    push('Need claimed.')
    setClaimed(true)
    // Let the check mark draw before moving to the claim page.
    if (claimId) setTimeout(() => navigate(`/claim/${claimId}`), 650)
  }

  async function cancelNeed() {
    if (!id) return
    if (isDemo) {
      setNeed((n) => (n ? { ...n, status: 'cancelled' } : n))
      push('Need cancelled. In demo mode nothing is saved.')
      return
    }
    const { error } = await supabase.rpc('cancel_need', { p_need_id: id })
    if (error) return push(error.message, 'error')
    push('Need cancelled.')
    void load()
  }

  if (loading) return <div className="surface p-8 text-sm text-[var(--color-text-muted)] animate-pulse">Loading need...</div>
  if (!need) return <div className="surface p-8 text-sm text-[var(--color-text-muted)]">Need not found.</div>

  const canClaim = !need.is_own && need.status === 'open'

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <button type="button" onClick={() => navigate(-1)} className="btn btn-ghost !px-2"><ArrowLeft size={18} aria-hidden="true" />Back</button>

      <div className="surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`chip border ${URGENCY_STYLES[need.urgency]}`}>{URGENCY_LABELS[need.urgency]}</span>
          <span className="text-sm text-[var(--color-text-muted)]">{CATEGORY_LABELS[need.category]}</span>
          {need.status !== 'open' && <span className="text-sm capitalize text-[var(--color-text-muted)]">{need.status}</span>}
          {need.is_own && <span className="text-sm font-medium text-sky-400">Your need</span>}
        </div>

        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[var(--color-text)]">{need.title}</h1>
        {need.description && <p className="mt-3 max-w-3xl text-base leading-7 text-[var(--color-text-muted)]">{need.description}</p>}

        <dl className="mt-6 grid gap-x-6 gap-y-5 border-t border-[var(--color-border)] pt-6 sm:grid-cols-2 lg:grid-cols-3">
          {([
            { label: 'Distance', value: kmLabel(need.distance_km), Icon: MapPin },
            { label: 'Area', value: approxAreaLabel(need.zip, need.location_label), Icon: MapPin },
            { label: 'Time window', value: need.time_window || 'Not specified', Icon: Calendar },
            { label: 'Duration', value: need.estimated_duration_minutes ? `${need.estimated_duration_minutes} min` : 'Not specified', Icon: Clock },
            { label: 'Skills needed', value: need.required_skills?.length ? need.required_skills.join(', ') : 'None listed', Icon: Toolbox },
            { label: 'Things to bring', value: need.required_items?.length ? need.required_items.join(', ') : 'None listed', Icon: Package },
          ] as const).map(({ label, value, Icon }) => (
            <div key={label}>
              <dt className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]"><Icon size={14} aria-hidden="true" />{label}</dt>
              <dd className="mt-1 text-sm font-medium text-[var(--color-text)]">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 border-t border-[var(--color-border)] pt-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-400/15 text-sky-400"><UserCircle size={24} aria-hidden="true" /></div>
            <div>
              <div className="font-semibold text-[var(--color-text)]">Posted by {need.poster.display_name}</div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--color-text-muted)]">
                <span className="inline-flex items-center gap-1"><Star size={14} weight="fill" className="text-amber-500" aria-hidden="true" />{need.poster.avg_rating ? need.poster.avg_rating.toFixed(1) : 'New'} ({need.poster.rating_count})</span>
                <span>{need.poster.completed_helps} helps completed</span>
              </div>
              <div className="mt-2 text-sm text-[var(--color-text-muted)]">Can help with: {need.poster.tags?.join(', ') || 'Not listed yet'}</div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {canClaim && (claimed ? (
            <span role="status" className="btn fade-in bg-emerald-400 text-emerald-950">
              <svg className="check-draw" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5 10 17 19 7" /></svg>
              Claimed
            </span>
          ) : (
            <button type="button" onClick={() => void claim()} disabled={claiming} aria-busy={claiming} className="btn btn-primary">
              {claiming
                ? <CircleNotch size={18} weight="bold" aria-hidden="true" className="spin" />
                : <HandHeart size={18} aria-hidden="true" />}
              {claiming ? 'Claiming…' : 'Claim this need'}
            </button>
          ))}
          {need.is_own && need.status === 'open' && <button type="button" onClick={() => void cancelNeed()} className="btn btn-danger">Cancel need</button>}
          {need.active_claim_id && (need.is_own || need.poster_id !== user?.id) && <Link to={`/claim/${need.active_claim_id}`} className="btn btn-secondary">Open claim</Link>}
        </div>
      </div>

      <p className="px-1 text-xs text-[var(--color-text-muted)]">The exact address is shared only with the neighbor who offers to help.</p>
    </div>
  )
}
