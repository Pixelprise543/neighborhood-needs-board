import { useState, type FormEvent } from 'react'
import { GoogleLogo, PaperPlaneTilt } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useToast } from '../common/ToastProvider'

export function LoginForm({ variant = 'card' }: { variant?: 'card' | 'landing' } = {}) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { push } = useToast()

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/` },
    })
    setLoading(false)
    if (error) {
      push(error.message, 'error')
      return
    }
    setSent(true)
  }

  async function signInWithGoogle() {
    setGoogleLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/` },
    })
    if (error) {
      setGoogleLoading(false)
      push(error.message, 'error')
    }
  }

  if (variant === 'landing') {
    // the landing page's sign-in, in the taste kit's form markup (fields 48px, labels you can see)
    return (
      <div className="signin">
        {sent ? (
          <p className="signin__sent" role="status">Your sign-in link is on its way to <b>{email}</b>. Open it on this device to finish signing in.</p>
        ) : (
          <>
            <button type="button" onClick={() => void signInWithGoogle()} disabled={googleLoading || loading} className="btn btn--secondary signin__google">
              <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
              {googleLoading ? 'Opening Google' : 'Continue with Google'}
            </button>
            <form onSubmit={onSubmit} className="signin__form" noValidate={false}>
              <div className="field">
                <label htmlFor="signin-email">Email</label>
                <input id="signin-email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <button type="submit" disabled={loading || googleLoading} className="btn btn--secondary">{loading ? 'Sending' : 'Email me a sign-in link'}</button>
            </form>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="surface mx-auto w-full max-w-md p-6 sm:p-8">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-400/15 text-sky-400">
        <PaperPlaneTilt size={24} weight="fill" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[var(--color-text)]">Welcome back</h1>
      <p className="mt-2 text-sm text-[var(--color-text-muted)]">Sign in to post needs and help your neighbors.</p>
      {sent ? (
        <div className="mt-6 rounded-xl border border-sky-400/20 bg-sky-400/10 p-4 text-sm text-sky-200" role="status">
          <p className="font-medium">Check your email</p>
          <p className="mt-1 text-sky-300/90">We sent a sign-in link to <span className="font-medium">{email}</span>.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <button type="button" onClick={() => void signInWithGoogle()} disabled={googleLoading || loading} className="btn btn-secondary w-full">
            <GoogleLogo size={18} weight="bold" aria-hidden="true" />
            {googleLoading ? 'Redirecting...' : 'Continue with Google'}
          </button>
          <div className="flex items-center gap-3 text-xs text-[var(--color-text-muted)]">
            <div className="h-px flex-1 bg-[var(--color-border)]" />
            <span>or use your email</span>
            <div className="h-px flex-1 bg-[var(--color-border)]" />
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <label className="label" htmlFor="email">Email address
              <input id="email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input mt-1.5" placeholder="you@example.com" />
            </label>
            <button disabled={loading || googleLoading} className="btn btn-primary sheen-once w-full">{loading ? 'Sending...' : <><PaperPlaneTilt size={18} aria-hidden="true" />Email me a sign-in link</>}</button>
          </form>
        </div>
      )}
    </div>
  )
}
