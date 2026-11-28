import { useState, type FormEvent } from 'react'
import { PaperPlaneTilt } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useToast } from '../common/ToastProvider'

// The last address a sign-in link went to, so a returning neighbor finds it filled in.
const LAST_EMAIL_KEY = 'nnb_last_email'

function lastEmail() {
  try { return localStorage.getItem(LAST_EMAIL_KEY) ?? '' } catch { return '' }
}

export function LoginForm({ variant = 'card' }: { variant?: 'card' | 'landing' } = {}) {
  const [remembered] = useState(lastEmail)
  const [email, setEmail] = useState(remembered)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { push } = useToast()

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    const address = email.trim()
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: `${window.location.origin}/` },
    })
    setLoading(false)
    if (error) {
      push(error.message, 'error')
      return
    }
    try { localStorage.setItem(LAST_EMAIL_KEY, address) } catch { /* private mode: nothing to remember */ }
    setSent(true)
  }

  const welcomeBack = !!remembered && email.trim() === remembered

  if (variant === 'landing') {
    // the landing page's sign-in, in the taste kit's form markup (fields 48px, labels you can see)
    return (
      <div className="signin">
        {sent ? (
          <p className="signin__sent" role="status">Your sign-in link is on its way to <b>{email}</b>. Open it on this device and you stay signed in here.</p>
        ) : (
          <form onSubmit={onSubmit} className="signin__form">
            <div className="field">
              <label htmlFor="signin-email">Email</label>
              <input id="signin-email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              {welcomeBack && <p className="signin__hint">Welcome back. This is the address you used last time.</p>}
            </div>
            <button type="submit" disabled={loading} className="btn btn--primary">{loading ? 'Sending' : 'Email me a sign-in link'}</button>
          </form>
        )}
      </div>
    )
  }

  return (
    <div className="surface mx-auto w-full max-w-md p-6 sm:p-8">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
        <PaperPlaneTilt size={24} weight="fill" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[var(--color-text)]">{welcomeBack ? 'Welcome back' : 'Sign in'}</h1>
      <p className="mt-2 text-sm text-[var(--color-text-muted)]">We email you a one-time link. No password.</p>
      {sent ? (
        <div className="mt-6 rounded-xl bg-[var(--color-primary-soft)] p-4 text-sm text-[var(--color-text)]" role="status">
          <p className="font-medium">Check your email</p>
          <p className="mt-1">We sent a sign-in link to <span className="font-medium">{email}</span>. Open it on this device and you stay signed in here.</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <label className="label" htmlFor="email">Email address
            <input id="email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input mt-1.5" />
          </label>
          <button disabled={loading} className="btn btn-primary w-full">{loading ? 'Sending...' : <><PaperPlaneTilt size={18} aria-hidden="true" />Email me a sign-in link</>}</button>
        </form>
      )}
    </div>
  )
}
