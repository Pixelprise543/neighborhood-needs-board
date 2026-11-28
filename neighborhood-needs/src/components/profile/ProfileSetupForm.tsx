import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Compass, FloppyDisk, MapPin } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { geocodeZip, reverseGeocode, type GeocodeResult } from '../../lib/geocode'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../common/ToastProvider'

const TAGS = ['Car/Driver', 'Tools', 'Childcare', 'Tech Help', 'Cooking', 'Errands']

export function ProfileSetupForm() {
  const { user, profile, refreshProfile } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [zipInput, setZipInput] = useState(profile?.zip ?? '')
  const [location, setLocation] = useState<GeocodeResult | null>(profile ? { lat: profile.lat, lng: profile.lng, zip: profile.zip, locationLabel: profile.location_label || `ZIP ${profile.zip}` } : null)
  const [tags, setTags] = useState<string[]>(profile?.tags ?? [])
  const [loading, setLoading] = useState(false)
  const [locLoading, setLocLoading] = useState(false)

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

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    if (!location) {
      push('Set your location or enter a ZIP code.', 'error')
      return
    }
    if (displayName.trim().length < 2) {
      push('Display name is required.', 'error')
      return
    }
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
    push('Profile saved.')
    navigate('/')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="surface p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-sky-400"><MapPin size={14} weight="fill" aria-hidden="true" />Profile setup</div>
        <h1 className="mt-3 section-title">Set up your neighborhood profile</h1>
        <p className="section-sub">Your exact location is only shared with claim participants. Others see approximate area and distance.</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="label" htmlFor="display-name">Display name
              <input id="display-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="input mt-1.5" required autoComplete="nickname" placeholder="Alex R." />
              <div className="help">Use first name + last initial for privacy.</div>
            </label>
            <label className="label" htmlFor="phone">Phone <span className="font-normal text-[var(--color-text-muted)]">(optional)</span>
              <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="input mt-1.5" autoComplete="tel" inputMode="tel" placeholder="Not verified" />
            </label>
          </div>

          <div className="surface-muted p-4 sm:p-5">
            <div className="text-sm font-semibold text-[var(--color-text)]">Your location</div>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">Used to show nearby needs. You can use device location or enter a ZIP code.</p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => void getDeviceLocation()} className="btn btn-secondary"><Compass size={18} aria-hidden="true" />{locLoading ? 'Locating...' : 'Use my location'}</button>
              <label className="sr-only" htmlFor="zip-input">ZIP code</label>
              <input id="zip-input" value={zipInput} onChange={(e) => setZipInput(e.target.value)} placeholder="ZIP code" className="input sm:max-w-[10rem]" inputMode="numeric" autoComplete="postal-code" />
              <button type="button" onClick={() => void lookupZip()} className="btn btn-secondary">Lookup ZIP</button>
            </div>
            <div className="mt-3 text-sm text-[var(--color-text-muted)]" aria-live="polite">
              {location ? <span className="inline-flex items-center gap-1.5 text-sky-400"><MapPin size={16} weight="fill" aria-hidden="true" />{location.locationLabel}{location.zip ? ` (${location.zip})` : ''}</span> : 'No location selected yet.'}
            </div>
          </div>

          <fieldset>
            <legend className="text-sm font-semibold text-[var(--color-text)]">Volunteer tags</legend>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">Pick what you can help with. This improves matching.</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {TAGS.map((tag) => {
                const checked = tags.includes(tag)
                return (
                  <label key={tag} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition ${checked ? 'border-emerald-600 bg-sky-400/15 text-sky-300' : 'border-[var(--color-border)] bg-white text-[var(--color-text-muted)] hover:border-sky-400/20'}`}>
                    <input type="checkbox" checked={checked} onChange={(e) => setTags((prev) => e.target.checked ? [...prev, tag] : prev.filter((t) => t !== tag))} className="accent-sky-400" />
                    {tag}
                  </label>
                )
              })}
            </div>
          </fieldset>

          <div className="flex justify-end">
            <button disabled={loading} className="btn btn-primary"><FloppyDisk size={18} aria-hidden="true" />{loading ? 'Saving...' : 'Save profile'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
