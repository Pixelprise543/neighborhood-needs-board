import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import { ArrowLeft, CheckCircle, ChatCircle, MapPin, PaperPlaneTilt, Star, WarningCircle, XCircle } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/common/ToastProvider'
import { RatingModal } from '../components/ratings/RatingModal'
import { CATEGORY_LABELS, URGENCY_LABELS, timeAgo } from '../lib/format'
import type { Message } from '../types/domain'

delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

interface ClaimDetailData {
  claim: {
    id: string; need_id: string; volunteer_id: string; status: 'active' | 'completed' | 'cancelled';
    poster_confirmed_at: string | null; volunteer_confirmed_at: string | null; completed_at: string | null; cancelled_at: string | null;
  }
  need: {
    id: string; poster_id: string; title: string; description: string | null; category: keyof typeof CATEGORY_LABELS; urgency: keyof typeof URGENCY_LABELS;
    zip: string; location_label: string | null; lat?: number; lng?: number; status: string;
  }
  poster: { id: string; display_name: string }
  volunteer: { id: string; display_name: string }
  my_role: 'poster' | 'volunteer'
  can_rate: boolean
}

export function ClaimDetailPage() {
  const { claimId } = useParams()
  const { user } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()
  const [data, setData] = useState<ClaimDetailData | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(true)
  const [ratingOpen, setRatingOpen] = useState(false)
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  async function load() {
    if (!claimId) return
    setLoading(true)
    const { data: d, error } = await supabase.rpc('get_claim_detail', { p_claim_id: claimId })
    if (error) { push(error.message, 'error'); setLoading(false); navigate('/'); return }
    setData(d as ClaimDetailData)
    const { data: msgs } = await supabase.from('messages').select('*').eq('claim_id', claimId).order('created_at', { ascending: true })
    setMessages((msgs ?? []) as Message[])
    setLoading(false)
  }

  useEffect(() => { void load() }, [claimId])
  useEffect(() => {
    if (!claimId) return
    const channel = supabase.channel(`claim-${claimId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'claims', filter: `id=eq.${claimId}` }, () => { void load() })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `claim_id=eq.${claimId}` }, (payload) => {
        setMessages((prev) => prev.some((m) => m.id === (payload.new as Message).id) ? prev : [...prev, payload.new as Message])
      })
      .subscribe()
    return () => { void supabase.removeChannel(channel) }
  }, [claimId])
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages.length])

  async function send(e: FormEvent) {
    e.preventDefault()
    if (!claimId || !user || !body.trim() || data?.claim.status !== 'active') return
    const text = body.trim()
    setBody('')
    const { error } = await supabase.from('messages').insert({ claim_id: claimId, sender_id: user.id, body: text })
    if (error) { push(error.message, 'error'); setBody(text) }
  }

  async function confirmComplete() {
    if (!claimId) return
    const { data: res, error } = await supabase.rpc('confirm_claim_completion', { p_claim_id: claimId })
    if (error) return push(error.message, 'error')
    push((res as { completed?: boolean })?.completed ? 'Need completed!' : 'Completion confirmed. Waiting for the other person.')
    await load()
    if ((res as { completed?: boolean })?.completed) setRatingOpen(true)
  }

  async function cancelClaim() {
    if (!claimId) return
    const { error } = await supabase.rpc('cancel_claim', { p_claim_id: claimId })
    if (error) return push(error.message, 'error')
    push('Claim cancelled.')
    await load()
  }

  if (loading) return <div className="surface p-8 text-sm text-[var(--color-text-muted)] animate-pulse">Loading claim...</div>
  if (!data) return <div className="surface p-8 text-sm text-[var(--color-text-muted)]">Claim not found.</div>

  const { claim, need, poster, volunteer, my_role, can_rate } = data
  const myConfirmed = my_role === 'poster' ? !!claim.poster_confirmed_at : !!claim.volunteer_confirmed_at
  const otherConfirmed = my_role === 'poster' ? !!claim.volunteer_confirmed_at : !!claim.poster_confirmed_at
  const closed = claim.status !== 'active'
  const showMap = claim.status === 'active' && typeof need.lat === 'number' && typeof need.lng === 'number'

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <button type="button" onClick={() => navigate(-1)} className="btn btn-ghost !px-2"><ArrowLeft size={18} aria-hidden="true" />Back</button>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <div className="surface p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip border-slate-500/20 bg-slate-500/5 text-slate-400">{CATEGORY_LABELS[need.category]}</span>
              <span className="chip border-slate-500/20 bg-slate-500/5 text-slate-400">{URGENCY_LABELS[need.urgency]}</span>
              <span className={`chip border capitalize ${claim.status === 'active' ? 'border-sky-400/20 bg-sky-400/15 text-sky-300' : claim.status === 'completed' ? 'border-sky-400/30 bg-sky-500/10 text-sky-300' : 'border-slate-500/30 bg-slate-500/10 text-slate-300'}`}>{claim.status}</span>
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--color-text)] sm:text-3xl">{need.title}</h1>
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">Poster: <span className="font-medium text-[var(--color-text)]">{poster.display_name}</span> · Volunteer: <span className="font-medium text-[var(--color-text)]">{volunteer.display_name}</span></p>

            {claim.status === 'active' && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className={`rounded-xl border p-3 text-sm ${myConfirmed ? 'border-sky-400/20 bg-sky-400/15 text-sky-300' : 'border-amber-400/30 bg-amber-500/10 text-amber-300'}`}>
                  <div className="flex items-center gap-2 font-medium">{myConfirmed ? <CheckCircle size={18} weight="fill" aria-hidden="true" /> : <WarningCircle size={18} weight="fill" aria-hidden="true" />}{myConfirmed ? 'You confirmed' : 'Your confirmation needed'}</div>
                </div>
                <div className={`rounded-xl border p-3 text-sm ${otherConfirmed ? 'border-sky-400/20 bg-sky-400/15 text-sky-300' : 'border-slate-500/20 bg-slate-500/5 text-slate-400'}`}>
                  <div className="flex items-center gap-2 font-medium">{otherConfirmed ? <CheckCircle size={18} weight="fill" aria-hidden="true" /> : <ClockIcon />}{otherConfirmed ? 'Other person confirmed' : 'Waiting for other person'}</div>
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              {claim.status === 'active' && <button type="button" onClick={() => void confirmComplete()} disabled={myConfirmed} className="btn btn-primary"><CheckCircle size={18} aria-hidden="true" />{myConfirmed ? 'Completion confirmed' : 'Mark complete'}</button>}
              {claim.status === 'active' && <button type="button" onClick={() => void cancelClaim()} className="btn btn-danger"><XCircle size={18} aria-hidden="true" />Cancel claim</button>}
              {can_rate && <button type="button" onClick={() => setRatingOpen(true)} className="btn btn-secondary"><Star size={18} aria-hidden="true" />Rate your neighbor</button>}
            </div>
          </div>

          <div className="surface overflow-hidden">
            <div className="border-b border-[var(--color-border)] px-5 py-4">
              <div className="flex items-center gap-2 font-semibold text-[var(--color-text)]"><MapPin size={18} aria-hidden="true" className="text-sky-400" />Location</div>
              <p className="mt-1 text-sm text-[var(--color-text-muted)]">{showMap ? 'Exact location is visible to claim participants while active.' : 'Exact map is available only while the claim is active.'}</p>
            </div>
            {showMap ? (
              <div className="h-72">
                <MapContainer center={[need.lat!, need.lng!]} zoom={14} className="h-full w-full">
                  <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker position={[need.lat!, need.lng!]}><Popup>Need location</Popup></Marker>
                </MapContainer>
              </div>
            ) : (
              <div className="p-5 text-sm text-[var(--color-text-muted)] bg-[var(--color-surface-muted)]">Map hidden for privacy.</div>
            )}
          </div>
        </div>

        <div className="surface flex min-h-[32rem] flex-col overflow-hidden">
          <div className="border-b border-[var(--color-border)] px-5 py-4">
            <div className="flex items-center gap-2 font-semibold text-[var(--color-text)]"><ChatCircle size={18} aria-hidden="true" className="text-sky-400" />Chat</div>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">Coordinate safely. Don’t share sensitive personal or financial info.</p>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[var(--color-surface-muted)] p-4">
            {messages.length === 0 ? <div className="py-10 text-center text-sm text-[var(--color-text-muted)]">No messages yet. Say hello.</div> : messages.map((m) => {
              const mine = m.sender_id === user?.id
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${mine ? 'bg-sky-500 text-sky-950' : 'border border-[var(--color-border)] bg-white/5 text-[var(--color-text)]'}`}>
                    <div className="whitespace-pre-wrap break-words">{m.body}</div>
                    <div className={`mt-1 text-[11px] ${mine ? 'text-sky-950/70' : 'text-[var(--color-text-muted)]'}`}>{timeAgo(m.created_at)}</div>
                  </div>
                </div>
              )
            })}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={send} className="border-t border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <label className="sr-only" htmlFor="claim-message">Message</label>
            <div className="flex gap-2">
              <input id="claim-message" value={body} onChange={(e) => setBody(e.target.value)} disabled={closed} maxLength={1000} className="input flex-1" placeholder={closed ? 'Chat is read-only after close' : 'Type a message...'} />
              <button type="submit" disabled={closed || !body.trim()} className="btn btn-primary !px-3" aria-label="Send message"><PaperPlaneTilt size={18} aria-hidden="true" /></button>
            </div>
          </form>
        </div>
      </div>

      {ratingOpen && <RatingModal claimId={claim.id} onClose={() => { setRatingOpen(false); void load() }} />}
    </div>
  )
}

function ClockIcon() {
  return <span className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border border-current text-[10px] font-bold" aria-hidden="true">…</span>
}
