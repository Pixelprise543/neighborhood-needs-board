import { useState, type FormEvent } from 'react'
import { GoogleLogo, PaperPlaneTilt } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useToast } from '../common/ToastProvider'

export function LoginForm() {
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
