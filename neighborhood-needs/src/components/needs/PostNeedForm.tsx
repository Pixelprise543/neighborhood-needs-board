import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Compass, MapPin, PaperPlaneTilt, Sparkle } from '@phosphor-icons/react'
import { z } from 'zod'
import { extractNeed, matchVolunteers } from '../../lib/ai'
import { geocodeZip, reverseGeocode, type GeocodeResult } from '../../lib/geocode'
import { queueNeed } from '../../lib/offlineQueue'
import { supabase } from '../../lib/supabase'
import { haversineKm } from '../../lib/geo'
import { NEED_CATEGORIES, NEED_URGENCIES, type ExtractedNeed, type NeedCategory, type NeedUrgency } from '../../types/domain'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../common/ToastProvider'
import { CATEGORY_LABELS, URGENCY_LABELS } from '../../lib/format'

const schema = z.object({
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().max(1000).optional(),
  category: z.enum(NEED_CATEGORIES),
  urgency: z.enum(NEED_URGENCIES),
  time_window: z.string().trim().max(120).optional(),
  estimated_duration_minutes: z.number().int().positive().nullable().optional(),
})

export function PostNeedForm() {
  const { profile } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<NeedCategory>('errand')
  const [urgency, setUrgency] = useState<NeedUrgency>('medium')
  const [timeWindow, setTimeWindow] = useState('')
  const [duration, setDuration] = useState<string>('')
  const [skills, setSkills] = useState('')
  const [items, setItems] = useState('')
  const [location, setLocation] = useState<GeocodeResult | null>(null)
  const [zipInput, setZipInput] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [ai, setAi] = useState<ExtractedNeed | null>(null)
  const [aiSnapshot, setAiSnapshot] = useState('')

  useEffect(() => {
    if (profile && !location) {
      setLocation({ lat: profile.lat, lng: profile.lng, zip: profile.zip, locationLabel: profile.location_label || `ZIP ${profile.zip}` })
      setZipInput(profile.zip)
    }
  }, [profile, location])

  const snapshot = useMemo(() => JSON.stringify({ title: title.trim(), description: description.trim() }), [title, description])
  const aiStale = !!ai && aiSnapshot !== snapshot

  async function onAnalyze() {
    setAnalyzing(true)
    try {
      const extracted = await extractNeed(title, description)
      setAi(extracted)
      setAiSnapshot(snapshot)
      setCategory(extracted.category)
      setUrgency(extracted.urgency)
      setTimeWindow(extracted.time_window || '')
      setDuration(String(extracted.estimated_duration_minutes || ''))
      setSkills(extracted.required_skills.join(', '))
      setItems(extracted.required_items.join(', '))
      push('AI analysis applied. Review before posting.')
    } catch (e) {
      push(e instanceof Error ? e.message : 'AI extraction failed. Use manual fields.', 'error')
    } finally {
      setAnalyzing(false)
    }
  }

  async function lookupZip() {
    if (!zipInput.trim()) return
    try {
      const result = await geocodeZip(zipInput.trim())
      setLocation(result)
      setZipInput(result.zip)
    } catch (e) { push(e instanceof Error ? e.message : 'ZIP lookup failed', 'error') }
  }

  async function getDeviceLocation() {
    if (!navigator.geolocation) return push('Geolocation not supported.', 'error')
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const result = await reverseGeocode(pos.coords.latitude, pos.coords.longitude)
        setLocation(result); setZipInput(result.zip)
      } catch (e) { push(e instanceof Error ? e.message : 'Could not resolve location', 'error') }
    }, () => push('Location permission denied. Enter ZIP manually.', 'error'))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!profile) return push('Complete your profile first.', 'error')
    if (!location) return push('Set a location.', 'error')
    const parsed = schema.safeParse({
      title, description: description || undefined, category, urgency,
      time_window: timeWindow || undefined,
      estimated_duration_minutes: duration ? Number(duration) : null,
    })
    if (!parsed.success) return push(parsed.error.issues[0]?.message || 'Invalid form', 'error')

    const payload = {
      ...parsed.data,
      required_skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
      required_items: items.split(',').map((s) => s.trim()).filter(Boolean),
      lat: location.lat, lng: location.lng, zip: location.zip || zipInput, location_label: location.locationLabel,
      ai_extracted: !!ai && !aiStale,
    }

    if (!navigator.onLine) {
      await queueNeed(payload)
      push('You are offline. Need queued and will sync when online.')
      navigate('/')
      return
    }

    setSubmitting(true)
    try {
      let extracted = ai
      if (!extracted || aiStale) {
        try {
          extracted = await extractNeed(payload.title, payload.description ?? '')
          setAi(extracted)
          setAiSnapshot(snapshot)
        } catch {
          extracted = null
        }
      }

      const needInsert = {
        poster_id: profile.id,
        title: payload.title,
        description: payload.description || null,
        category: payload.category || extracted?.category,
        urgency: payload.urgency || extracted?.urgency,
        lat: payload.lat, lng: payload.lng, zip: payload.zip, location_label: payload.location_label || null,
        time_window: payload.time_window || extracted?.time_window || null,
        estimated_duration_minutes: payload.estimated_duration_minutes ?? extracted?.estimated_duration_minutes ?? null,
        required_skills: payload.required_skills.length ? payload.required_skills : (extracted?.required_skills ?? []),
        required_items: payload.required_items.length ? payload.required_items : (extracted?.required_items ?? []),
        ai_extracted: !!extracted,
        status: 'open',
        match_status: 'pending',
      }

      const { data: need, error: needErr } = await supabase.from('needs').insert(needInsert).select('id,category').single()
      if (needErr || !need) throw needErr || new Error('Failed to create need')

      const { data: candidatesRaw } = await supabase.from('profiles').select('id,tags,lat,lng').neq('id', profile.id).limit(200)
      const candidates = (candidatesRaw ?? [])
        .map((p: any) => ({ ...p, distance_km: haversineKm({ lat: payload.lat, lng: payload.lng }, { lat: p.lat, lng: p.lng }) }))
        .filter((p: any) => p.distance_km <= 10 && Array.isArray(p.tags) && p.tags.length > 0)
        .slice(0, 25)

      let matches: Array<{ volunteer_id: string; match_score: number; reason: string }> = []
      let matchSource: 'ai' | 'fallback' | 'none' = 'none'
      if (candidates.length > 0) {
        try {
          const needForMatch = extracted ?? { category: payload.category, urgency: payload.urgency, required_skills: needInsert.required_skills, required_items: needInsert.required_items, time_window: needInsert.time_window || '', estimated_duration_minutes: needInsert.estimated_duration_minutes || 60 }
          const aiMatches = await matchVolunteers(needForMatch as any, candidates.map((c: any) => ({ id: c.id, tags: c.tags, past_claims: [], distance_km: Number(c.distance_km.toFixed(2)) })))
          matches = aiMatches.filter((m) => candidates.some((c: any) => c.id === m.volunteer_id)).slice(0, 5)
          if (matches.length > 0) matchSource = 'ai'
        } catch {
          // fallback below
        }
        if (matches.length === 0) {
          matchSource = 'fallback'
          matches = candidates.map((c: any) => {
            const overlap = (c.tags || []).filter((t: string) => needInsert.required_skills.includes(t) || String(need.category).includes(t.toLowerCase().replace(/ /g, '_'))).length
            const distScore = c.distance_km < 1 ? 2 : c.distance_km < 2 ? 1 : c.distance_km < 5 ? 0.5 : 0.1
            return { volunteer_id: c.id, match_score: overlap * 3 + distScore, reason: 'Nearby volunteer with relevant tags.' }
          }).sort((a: any, b: any) => b.match_score - a.match_score).slice(0, 5)
        }
      }

      if (matches.length > 0) {
        const notifications = matches.map((m) => ({
          user_id: m.volunteer_id, type: 'need_match', title: 'A nearby need matches your skills',
          body: `${payload.title} (${payload.category}) is near you.`, need_id: need.id, actor_profile_id: profile.id,
        }))
        await supabase.from('notifications').insert(notifications)
        await supabase.from('needs').update({ match_status: matchSource, matched_at: new Date().toISOString() }).eq('id', need.id)
      } else {
        await supabase.from('needs').update({ match_status: 'no_matches', matched_at: new Date().toISOString() }).eq('id', need.id)
      }

      push(matches.length > 0 ? `Need posted. ${matches.length} nearby volunteers notified.` : 'Need posted. No nearby volunteers matched yet.')
      navigate(`/needs/${need.id}`)
    } catch (e) {
      push(e instanceof Error ? e.message : 'Failed to post need', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="surface p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-sky-400"><Sparkle size={14} weight="fill" aria-hidden="true" />AI-assisted posting</div>
        <h1 className="mt-3 section-title">Post a need</h1>
        <p className="section-sub">Describe what you need. We can extract details and notify nearby volunteers.</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <label className="label" htmlFor="need-title">Title
            <input id="need-title" value={title} onChange={(e) => setTitle(e.target.value)} required className="input mt-1.5" placeholder="Need a ride to the pharmacy" />
          </label>
          <label className="label" htmlFor="need-desc">Description
            <textarea id="need-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="input mt-1.5 resize-y" placeholder="Add helpful details like timing, location context, or what you need help with." />
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => void onAnalyze()} disabled={analyzing || !title.trim()} className="btn btn-secondary">
              <Sparkle size={18} aria-hidden="true" className="text-emerald-600" />{analyzing ? 'Analyzing...' : 'Analyze with AI'}
            </button>
            {aiStale && <span className="text-xs text-amber-700" role="status">Inputs changed since AI analysis; submit will re-check.</span>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="label" htmlFor="need-category">Category
              <select id="need-category" value={category} onChange={(e) => setCategory(e.target.value as NeedCategory)} className="input mt-1.5">
                {NEED_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
              </select>
            </label>
            <label className="label" htmlFor="need-urgency">Urgency
              <select id="need-urgency" value={urgency} onChange={(e) => setUrgency(e.target.value as NeedUrgency)} className="input mt-1.5">
                {NEED_URGENCIES.map((u) => <option key={u} value={u}>{URGENCY_LABELS[u]}</option>)}
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="label" htmlFor="need-time">Time window
              <input id="need-time" value={timeWindow} onChange={(e) => setTimeWindow(e.target.value)} className="input mt-1.5" placeholder="Thursday 10am" />
            </label>
            <label className="label" htmlFor="need-duration">Estimated duration (minutes)
              <input id="need-duration" value={duration} onChange={(e) => setDuration(e.target.value)} type="number" min={1} inputMode="numeric" className="input mt-1.5" placeholder="30" />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="label" htmlFor="need-skills">Required skills
              <input id="need-skills" value={skills} onChange={(e) => setSkills(e.target.value)} className="input mt-1.5" placeholder="Driving, lifting" />
              <div className="help">Comma separated</div>
            </label>
            <label className="label" htmlFor="need-items">Required items
              <input id="need-items" value={items} onChange={(e) => setItems(e.target.value)} className="input mt-1.5" placeholder="Car, dolly" />
              <div className="help">Comma separated</div>
            </label>
          </div>

          <div className="surface-muted p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text)]"><MapPin size={18} aria-hidden="true" className="text-emerald-600" />Need location</div>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">Only claim participants see the exact location after claiming.</p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => { void getDeviceLocation() }} className="btn btn-secondary"><Compass size={18} aria-hidden="true" />Use my location</button>
              <label className="sr-only" htmlFor="need-zip">ZIP code</label>
              <input id="need-zip" value={zipInput} onChange={(e) => setZipInput(e.target.value)} placeholder="ZIP code" className="input sm:max-w-[10rem]" inputMode="numeric" autoComplete="postal-code" />
              <button type="button" onClick={() => { void lookupZip() }} className="btn btn-secondary">Lookup ZIP</button>
            </div>
            <div className="mt-3 text-sm text-[var(--color-text-muted)]" aria-live="polite">
              {location ? <span className="inline-flex items-center gap-1.5 text-sky-400"><MapPin size={16} weight="fill" aria-hidden="true" />{location.locationLabel}{location.zip ? ` (${location.zip})` : ''}</span> : 'No location selected.'}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={() => navigate(-1)} className="btn btn-ghost">Cancel</button>
            <button disabled={submitting} className="btn btn-primary"><PaperPlaneTilt size={18} aria-hidden="true" />{submitting ? 'Posting...' : 'Post need'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
