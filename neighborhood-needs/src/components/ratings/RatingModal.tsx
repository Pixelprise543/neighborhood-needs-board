import { useState, type FormEvent } from 'react'
import { Star, X } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useToast } from '../common/ToastProvider'

export function RatingModal({ claimId, onClose }: { claimId: string; onClose: () => void }) {
  const { push } = useToast()
  const [score, setScore] = useState(5)
  const [popKey, setPopKey] = useState(0)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    const { error } = await supabase.rpc('submit_rating', { p_claim_id: claimId, p_score: score, p_note: note || null })
    setSaving(false)
    if (error) return push(error.message, 'error')
    push('Rating submitted.')
    onClose()
  }

  return (
    <div className="backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Rate your neighbor">
      <form onSubmit={submit} className="modal-in surface w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-[var(--color-text)]">Rate your neighbor</h2>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">How did this help go?</p>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost !p-2" aria-label="Close"><X size={18} aria-hidden="true" /></button>
        </div>

        <fieldset className="mt-5">
          <legend className="label">Score</legend>
          <div className="mt-2 flex gap-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} type="button" onClick={() => { setScore(s); setPopKey((k) => k + 1) }} className="rounded-lg p-1.5 transition hover:bg-amber-400/10 hover:scale-110 active:scale-95 cursor-pointer" aria-label={`${s} star${s === 1 ? '' : 's'}`} aria-pressed={score === s}>
                <Star
                  key={s <= score ? `on-${popKey}` : 'off'}
                  size={28}
                  weight={s <= score ? 'fill' : 'regular'}
                  className={s <= score ? `text-amber-400 ${popKey > 0 ? 'pop-in' : ''}` : 'text-slate-400'}
                  style={popKey > 0 ? { animationDelay: `${(s - 1) * 60}ms` } : undefined}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </fieldset>

        <label className="label mt-4 block" htmlFor="rating-note">Note <span className="font-normal text-[var(--color-text-muted)]">(optional)</span>
          <textarea id="rating-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={4} className="input mt-1.5 resize-y" placeholder="What went well?" />
        </label>

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-secondary">Later</button>
          <button disabled={saving} className="btn btn-primary">{saving ? 'Saving...' : 'Submit rating'}</button>
        </div>
      </form>
    </div>
  )
}
