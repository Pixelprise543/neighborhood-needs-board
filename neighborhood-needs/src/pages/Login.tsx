import { Fragment, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { ChatCircle, Flask, PencilSimple, Sparkle } from '@phosphor-icons/react'
import { LoginForm } from '../components/auth/LoginForm'
import { useAuth, enableDemoMode } from '../hooks/useAuth'
import { TopographyBackdrop } from '../components/ui/TopographyBackdrop'
import { NeighborhoodPulse, type PulseStage } from '../components/ui/NeighborhoodPulse'
import { DEMO_NEEDS } from '../lib/demoData'

export function LoginPage() {
  const { user, profile, loading } = useAuth()
  const [stage, setStage] = useState<PulseStage>('post')
  if (loading) return <div className="flex min-h-screen items-center justify-center text-sm text-[var(--color-text-muted)]">Loading...</div>
  if (user && profile) return <Navigate to="/" replace />
  if (user && !profile) return <Navigate to="/profile-setup" replace />
  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-10 sm:py-16">
      <TopographyBackdrop />
      <div className="page-wrap grid max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="max-w-xl enter-rise stagger-1">
          <h1 className="text-4xl font-semibold tracking-tight text-[var(--color-text)] sm:text-5xl lg:text-6xl">
            {['Help,', 'right', 'around', 'the'].map((w, i) => (
              <Fragment key={w}><span className="word-rise" style={{ animationDelay: `${120 + i * 70}ms` }}>{w}</span>{' '}</Fragment>
            ))}
            <span className="word-rise relative text-sky-400" style={{ animationDelay: '400ms' }}>
              corner<span className="text-[var(--color-text)]">.</span>
              <svg className="ink-underline pointer-events-none absolute -bottom-[0.12em] left-0 h-[0.22em] w-[calc(100%-0.3em)]" viewBox="0 0 220 16" preserveAspectRatio="none" aria-hidden="true">
                <path d="M3 11 C 60 3, 150 3, 217 9" fill="none" stroke="#fb923c" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-[var(--color-text-muted)] sm:text-lg card-in" style={{ animationDelay: '520ms' }}>
            Ask for a hand with small things, like a ride or a borrowed drill. Neighbors nearby can offer to help.
          </p>
          <div className="surface mt-8 overflow-hidden card-in" style={{ animationDelay: '640ms' }}>
            <NeighborhoodPulse titles={DEMO_NEEDS.map((n) => n.title)} onStage={setStage} className="aspect-[37/26] w-full" />
          </div>
          <ol className="mt-3 grid gap-3 sm:grid-cols-3" aria-label="How it works">
            {([
              ['post', 'Post', 'Describe a need in plain language.', PencilSimple],
              ['match', 'Match', 'We let neighbors nearby know.', Sparkle],
              ['connect', 'Connect', 'Chat to sort out the details.', ChatCircle],
            ] as const).map(([key, title, body, Icon], i) => (
              <li key={title} aria-current={stage === key ? 'step' : undefined} className={`step-card card-in ${stage === key ? 'is-active' : ''}`} style={{ animationDelay: `${720 + i * 80}ms` }}>
                <Icon size={22} aria-hidden="true" className="card-icon mb-2" />
                <div className="text-sm font-semibold text-[var(--color-text)]">{title}</div>
                <div className="mt-1 text-sm leading-6 text-[var(--color-text-muted)]">{body}</div>
              </li>
            ))}
          </ol>
        </div>
        <div className="panel-in lg:justify-self-end lg:w-full lg:max-w-md space-y-3">
          <LoginForm />
          <button type="button" onClick={() => { enableDemoMode(); window.location.href = '/' }} className="btn btn-secondary w-full">
            <Flask size={18} aria-hidden="true" />Try demo mode
          </button>
        </div>
      </div>
    </div>
  )
}
