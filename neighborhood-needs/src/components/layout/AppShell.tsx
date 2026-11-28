import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { House, Moon, Plus, SignOut, Sun } from '@phosphor-icons/react'
import { useAuth } from '../../hooks/useAuth'
import { getStoredTheme, setTheme, type Theme } from '../../lib/theme'
import { OfflineBanner } from '../common/OfflineBanner'
import { NotificationBell } from '../notifications/NotificationBell'

function ThemeSwitch() {
  const [theme, setThemeState] = useState<Theme>(() => getStoredTheme())
  useEffect(() => {
    const sync = () => setThemeState((document.documentElement.dataset.theme as Theme) || getStoredTheme())
    const obs = new MutationObserver(sync)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [])
  const pick = (t: Theme) => { setTheme(t); setThemeState(t) }
  return (
    <div className="flex h-11 items-center rounded-full border border-[var(--color-border-strong)] p-1" role="group" aria-label="Theme">
      {([['light', Sun, 'Light theme'], ['dark', Moon, 'Dark theme']] as const).map(([t, Icon, label]) => (
        <button key={t} type="button" onClick={() => pick(t)} aria-pressed={theme === t} aria-label={label}
          className={`grid h-9 w-9 place-items-center rounded-full transition-colors duration-150 ${theme === t ? 'bg-[var(--color-text)] text-[var(--color-bg)]' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'}`}>
          <Icon size={18} weight={theme === t ? 'fill' : 'regular'} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

function DemoBar({ onLeave }: { onLeave: () => void }) {
  return (
    <div className="bg-[var(--color-primary)] text-[var(--color-primary-ink)]">
      <div className="page-wrap flex min-h-10 flex-wrap items-center justify-center gap-x-4 gap-y-1 py-2 text-center text-[14px]">
        <span>You're in demo mode with four sample needs near Central Square.<span className="hidden sm:inline"> Nothing reaches a real neighbor.</span></span>
        <button type="button" onClick={onLeave} className="font-medium underline underline-offset-4 hover:no-underline">Leave demo</button>
      </div>
    </div>
  )
}

const navLink = ({ isActive }: { isActive: boolean }) =>
  `inline-flex h-10 items-center gap-2 rounded-full px-4 text-[15px] font-medium transition-colors duration-150 ${isActive ? 'bg-[var(--color-text)] text-[var(--color-bg)]' : 'text-[var(--color-text-muted)] hover:bg-[var(--color-ghost-hover)] hover:text-[var(--color-text)]'}`

const tabLink = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[13px] font-medium ${isActive ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}`

export function AppShell() {
  const { profile, signOut, isDemo } = useAuth()
  const location = useLocation()

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-[var(--color-surface)] focus:px-4 focus:py-2 focus:text-[var(--color-text)]">Skip to content</a>
      {isDemo && <DemoBar onLeave={() => void signOut()} />}
      <OfflineBanner />
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-bg)]">
        <div className="page-wrap flex h-[72px] items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 rounded-full text-[20px] font-medium tracking-[-0.02em]">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-[var(--color-text)] text-[16px] font-semibold text-[var(--color-bg)]" aria-hidden="true">N</span>
            <span className="hidden sm:inline">Neighborhood Needs</span>
          </Link>

          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Primary">
            <NavLink to="/" end className={navLink}>Board</NavLink>
            <NavLink to="/notifications" className={navLink}><NotificationBell /></NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <ThemeSwitch />
            {!isDemo && profile?.display_name && <span className="hidden max-w-[10rem] truncate text-[15px] text-[var(--color-text-muted)] lg:inline">{profile.display_name}</span>}
            {!isDemo && (
              <button type="button" onClick={() => void signOut()} className="btn btn-secondary !px-4" aria-label="Sign out">
                <SignOut size={18} aria-hidden="true" /><span className="hidden lg:inline">Sign out</span>
              </button>
            )}
            {location.pathname !== '/post-need' && (
              <Link to="/post-need" className="btn btn-primary hidden md:inline-flex"><Plus size={18} weight="bold" aria-hidden="true" />Post a need</Link>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="page-wrap pb-28 pt-8 md:pb-16 md:pt-10">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--color-border)] bg-[var(--color-bg)] px-4 pb-[calc(env(safe-area-inset-bottom)+0.25rem)] pt-1 md:hidden" aria-label="Mobile">
        <div className="mx-auto grid max-w-lg grid-cols-3 gap-2">
          <NavLink to="/" end className={tabLink}>
            <House size={24} weight={location.pathname === '/' ? 'fill' : 'regular'} aria-hidden="true" />Board
          </NavLink>
          <NavLink to="/post-need" className={tabLink}>
            <span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--color-primary)] text-[var(--color-primary-ink)]"><Plus size={16} weight="bold" aria-hidden="true" /></span>Post a need
          </NavLink>
          <NavLink to="/notifications" className={tabLink}>
            <NotificationBell mobile active={location.pathname === '/notifications'} />
          </NavLink>
        </div>
      </nav>
    </div>
  )
}
