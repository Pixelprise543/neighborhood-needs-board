import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Compass, Handshake, LockSimple, MapPin, Phone } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { geocodeZip, reverseGeocode, type GeocodeResult } from '../../lib/geocode'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../common/ToastProvider'

const TAGS = ['Car/Driver', 'Tools', 'Childcare', 'Tech Help', 'Cooking', 'Errands']

export function ProfileSetupForm() {
  const { user, profile, refreshProfile, isDemo } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [zipInput, setZipInput] = useState(profile?.zip ?? '')
  const [location, setLocation] = useState<GeocodeResult | null>(profile ? { lat: profile.lat, lng: profile.lng, zip: profile.zip, locationLabel: profile.location_label || `ZIP ${profile.zip}` } : null)
  const [tags, setTags] = useState<string[]>(profile?.tags ?? [])
  const [loading, setLoading] = useState(false)
  const [locLoading, setLocLoading] = useState(false)
  const [step, setStep] = useState(0)
  const [nameError, setNameError] = useState('')
  const [areaError, setAreaError] = useState('')

  async function getDeviceLocation() {
    if (!navigator.geolocation) {
      push('Geolocation is not supported. Enter ZIP instead.', 'error')
      return
    }
    setLocLoading(true)
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const result = await reverseGeocode(pos.coords.latitude, pos.coords.longitude)
        setLocation(result)
        setZipInput(result.zip)
      } catch (e) {
        push(e instanceof Error ? e.message : 'Could not resolve location', 'error')
      } finally {
        setLocLoading(false)
      }
    }, () => {
      setLocLoading(false)
      push('Location permission denied. Enter ZIP manually.', 'error')
    })
  }

  async function lookupZip() {
    if (!zipInput.trim()) return
    setLocLoading(true)
    try {
      const result = await geocodeZip(zipInput.trim())
      setLocation(result)
      setZipInput(result.zip)
    } catch (e) {
      push(e instanceof Error ? e.message : 'ZIP lookup failed', 'error')
    } finally {
      setLocLoading(false)
    }
  }

  async function onSubmit() {
    if (!user) return
    if (displayName.trim().length < 2) { setStep(0); setNameError('Write at least two letters, like Alex D.'); return }
    if (!location) { setStep(1); setAreaError('Use your location or look up your ZIP code first.'); return }
    if (isDemo) { push('Demo mode: this is the profile you would save. Nothing was sent.'); navigate('/'); return }
    setLoading(true)
    const payload = {
      id: user.id,
      email: user.email ?? '',
      phone: phone.trim() || null,
      display_name: displayName.trim(),
      zip: location.zip || zipInput.trim(),
      lat: location.lat,
      lng: location.lng,
      location_label: location.locationLabel,
      tags,
      updated_at: new Date().toISOString(),
    }
    const { error } = await supabase.from('profiles').upsert(payload)
    if (error) {
      setLoading(false)
      push(error.message, 'error')
      return
    }
    await supabase.from('volunteer_skills').update({ is_active: false }).eq('profile_id', user.id)
    if (tags.length > 0) {
      const rows = tags.map((skill_tag) => ({ profile_id: user.id, skill_tag, is_active: true, confidence_score: 0.5, updated_at: new Date().toISOString() }))
      const { error: skillErr } = await supabase.from('volunteer_skills').upsert(rows, { onConflict: 'profile_id,skill_tag' })
      if (skillErr) console.error(skillErr)
    }
    await refreshProfile()
    setLoading(false)
    push('You are all set. Here is what neighbors need nearby.')
    navigate('/')
  }

  const steps = ['Your name', 'Your area', 'How you can help'] as const
  const nameOk = displayName.trim().length >= 2
  const initials = (displayName.trim() || 'You').split(/\s+/).map((p) => p[0]?.toUpperCase()).join('').slice(0, 2)
  const area = location?.locationLabel || 'Your neighborhood'

  function next(e?: FormEvent) {
    e?.preventDefault()
    if (step === 0 && !nameOk) { setNameError('Write at least two letters, like Alex D.'); return }
    if (step === 1 && !location) { setAreaError('Use your location or look up your ZIP code first.'); return }
    if (step < steps.length - 1) setStep(step + 1)
    else void onSubmit()
  }

  return (
    <div className="mx-auto grid w-full max-w-[1120px] gap-12 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:gap-16">
      <form onSubmit={next} className="min-w-0" noValidate>
        <div className="flex items-center justify-between gap-4">
          <span className="tabular text-[14px] font-medium text-[var(--color-text-muted)]">Step {step + 1} of {steps.length} · {steps[step]}</span>
          {step === 2 && <button type="button" onClick={() => void onSubmit()} disabled={loading} className="text-[15px] font-medium text-[var(--color-text-muted)] underline underline-offset-4 hover:text-[var(--color-text)]">Skip for now</button>}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-1.5" aria-hidden="true">
          {steps.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-colors duration-300 ${i <= step ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'}`} />)}
        </div>

        <div key={step} className="fade-in mt-10">
          {step === 0 && (
            <>
              <h1 className="text-[clamp(30px,2.4vw+16px,44px)] font-medium leading-[1.08] tracking-[-0.035em]">What should neighbors call you?</h1>
              <p className="mt-3 text-[17px] text-[var(--color-text-muted)]">First name and last initial is plenty. It shows on your posts and offers.</p>
              <label className="label mt-8" htmlFor="display-name">Display name</label>
              <input id="display-name" value={displayName} onChange={(e) => { setDisplayName(e.target.value); setNameError('') }} className="input mt-2" autoComplete="nickname" autoFocus aria-invalid={!!nameError} aria-describedby={nameError ? 'name-err' : undefined} />
              {nameError && <p id="name-err" className="mt-2 text-[15px] text-[var(--color-danger)]">{nameError}</p>}
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="text-[clamp(30px,2.4vw+16px,44px)] font-medium leading-[1.08] tracking-[-0.035em]">Where is your neighborhood?</h1>
              <p className="mt-3 text-[17px] text-[var(--color-text-muted)]">We use it to show needs within 2 km. Neighbors only ever see the area and the distance.</p>
              <button type="button" onClick={() => { setAreaError(''); void getDeviceLocation() }} disabled={locLoading} className="btn btn-secondary mt-8 w-full sm:w-auto">
                <Compass size={18} aria-hidden="true" />{locLoading ? 'Finding you' : 'Use my location'}
              </button>
              <div className="my-6 flex items-center gap-3 text-[14px] text-[var(--color-text-muted)]"><span className="h-px flex-1 bg-[var(--color-border)]" />or<span className="h-px flex-1 bg-[var(--color-border)]" /></div>
              <label className="label" htmlFor="zip-input">ZIP code</label>
              <div className="mt-2 flex gap-2">
                <input id="zip-input" value={zipInput} onChange={(e) => { setZipInput(e.target.value); setAreaError('') }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void lookupZip() } }} className="input max-w-[12rem]" inputMode="numeric" autoComplete="postal-code" aria-invalid={!!areaError} aria-describedby="area-status" />
                <button type="button" onClick={() => { setAreaError(''); void lookupZip() }} disabled={locLoading || !zipInput.trim()} className="btn btn-secondary">Look up</button>
              </div>
              <p id="area-status" className="mt-3 text-[15px]" aria-live="polite">
                {areaError ? <span className="text-[var(--color-danger)]">{areaError}</span>
                  : location ? <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-primary)]"><MapPin size={16} weight="fill" aria-hidden="true" />{location.locationLabel}{location.zip ? ` ${location.zip}` : ''}</span>
                  : <span className="text-[var(--color-text-muted)]">No area set yet.</span>}
              </p>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="text-[clamp(30px,2.4vw+16px,44px)] font-medium leading-[1.08] tracking-[-0.035em]">What could you help with?</h1>
              <p className="mt-3 text-[17px] text-[var(--color-text-muted)]">Pick any that fit. We let you know when a neighbor nearby needs one of them.</p>
              <fieldset className="mt-8">
                <legend className="sr-only">What you can help with</legend>
                <div className="flex flex-wrap gap-2">
                  {TAGS.map((tag) => {
                    const on = tags.includes(tag)
                    return (
                      <button key={tag} type="button" aria-pressed={on} onClick={() => setTags((prev) => on ? prev.filter((t) => t !== tag) : [...prev, tag])}
                        className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-[15px] font-medium transition-colors duration-150 ${on ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]' : 'border-[var(--color-border-strong)] text-[var(--color-text)] hover:bg-[var(--color-ghost-hover)]'}`}>
                        {on && <Check size={16} weight="bold" aria-hidden="true" />}{tag}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
              <label className="label mt-8" htmlFor="phone">Phone <span className="font-normal text-[var(--color-text-muted)]">(optional)</span></label>
              <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="input mt-2 max-w-[18rem]" autoComplete="tel" inputMode="tel" />
              <p className="help">It never shows on the board or on your posts.</p>
            </>
          )}
        </div>

        <div className="mt-10 flex items-center gap-3">
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="btn btn-secondary"><ArrowLeft size={18} aria-hidden="true" />Back</button>}
          <button type="submit" disabled={loading} className="btn btn-primary">
            {step < steps.length - 1 ? <>Continue<ArrowRight size={18} aria-hidden="true" /></> : loading ? 'Saving' : 'Show needs near me'}
          </button>
        </div>
      </form>

      <aside className="hidden lg:block" aria-label="How neighbors will see you">
        <div className="sticky top-12 rounded-[28px] bg-[var(--color-primary-soft)] p-8">
          <p className="text-[15px] font-medium text-[var(--color-primary-text)]">How neighbors will see you</p>
          <div className="mt-5 rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--color-primary)] text-[15px] font-medium text-[var(--color-primary-ink)]">{initials}</span>
              <span className="min-w-0">
                <span className="block truncate text-[17px] font-medium">{displayName.trim() || 'Your name'}</span>
                <span className="block text-[15px] text-[var(--color-text-muted)]">{area} · <span className="tabular">0.8 km</span> away</span>
              </span>
            </div>
            <div className="mt-4 flex min-h-7 flex-wrap gap-1.5">
              {tags.length ? tags.map((t) => <span key={t} className="chip chip-accent">{t}</span>) : <span className="text-[14px] text-[var(--color-text-muted)]">The kinds of help you pick show here.</span>}
            </div>
          </div>
          <ul className="mt-6 grid gap-3 text-[15px] text-[var(--color-text)]">
            <li className="flex gap-2.5"><LockSimple size={18} className="mt-0.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />Your street address is never on the board.</li>
            <li className="flex gap-2.5"><Handshake size={18} className="mt-0.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />It goes only to the neighbor whose offer you accept.</li>
            <li className="flex gap-2.5"><Phone size={18} className="mt-0.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />Your phone number never shows on the board.</li>
          </ul>
        </div>
      </aside>
    </div>
  )
}
