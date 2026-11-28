import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { House, PlusCircle, SignOut, UserCircle } from '@phosphor-icons/react'
import { Moon, Sun } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { getStoredTheme, setTheme, type Theme } from '../../lib/theme'
import { OfflineBanner } from '../common/OfflineBanner'
import { NotificationBell } from '../notifications/NotificationBell'
import { ExpandableTabs } from '../ui/expandable-tabs'
import { TopographyBackdrop } from '../ui/TopographyBackdrop'

function navClass(active: boolean) {
  return `inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition duration-200 cursor-pointer ${active ? 'bg-sky-400/15 text-sky-400' : 'text-[var(--color-text-muted)] hover:bg-[var(--color-ghost-hover)] hover:text-[var(--color-text)]'}`
}

export function AppShell() {
  const { profile, signOut } = useAuth()
  const location = useLocation()
  const hideFab = location.pathname === '/post-need'
  const [theme, setThemeState] = useState<Theme>(() => getStoredTheme())

  useEffect(() => {
    const sync = () => setThemeState((document.documentElement.dataset.theme as Theme) || getStoredTheme())
    const obs = new MutationObserver(sync)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [])

  return (
    <div className="min-h-screen text-[var(--color-text)]">
      <TopographyBackdrop />
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-[var(--color-bg)] focus:px-4 focus:py-2 focus:shadow-lg focus:text-[var(--color-text)]">Skip to content</a>
      <OfflineBanner />
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-overlay)] backdrop-blur-xl">
        <div className="page-wrap flex h-16 items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 rounded-lg">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500 text-sky-950 shadow-sm">
              <House size={18} weight="fill" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-tight text-[var(--color-text)] sm:text-base">Neighborhood Needs</div>
              <div className="hidden text-[11px] text-[var(--color-text-muted)] sm:block">Neighbors helping neighbors</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            <NavLink to="/" end className={({ isActive }) => navClass(isActive)}>
              <House size={18} aria-hidden="true" />
              <span>Home</span>
            </NavLink>
            <NavLink to="/post-need" className={({ isActive }) => navClass(isActive)}>
              <PlusCircle size={18} aria-hidden="true" />
              <span>Post Need</span>
            </NavLink>
            <NavLink to="/notifications" className={({ isActive }) => navClass(isActive)}>
              <NotificationBell />
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <ExpandableTabs
              tabs={[
                { title: 'Light', icon: Sun },
                { title: 'Dark', icon: Moon },
              ]}
              selected={theme === 'light' ? 0 : 1}
              onChange={(index) => {
                if (index === 0) { setTheme('light'); setThemeState('light') }
                if (index === 1) { setTheme('dark'); setThemeState('dark') }
              }}
              activeColor="text-sky-400"
              className="!gap-1 !rounded-xl !p-0.5 border-[var(--color-border)] bg-[var(--color-btn-secondary-bg)] backdrop-blur-sm"
            />
            <div className="hidden items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-btn-secondary-bg)] px-3 py-1.5 text-sm text-[var(--color-text-muted)] lg:flex">
              <UserCircle size={18} aria-hidden="true" />
              <span className="max-w-[10rem] truncate">{profile?.display_name || 'Neighbor'}</span>
            </div>
            <button type="button" onClick={() => void signOut()} className="btn btn-secondary !px-3 !py-2" aria-label="Sign out">
              <SignOut size={18} aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="page-wrap py-6 pb-24 md:pb-10">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--color-border)] bg-[var(--color-overlay-strong)] px-4 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2 backdrop-blur-xl md:hidden" aria-label="Mobile">
        <div className="mx-auto grid max-w-lg grid-cols-3 gap-2">
          <NavLink to="/" end className={({ isActive }) => `flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs font-medium ${isActive ? 'bg-sky-400/15 text-sky-400' : 'text-[var(--color-text-muted)]'}`}>
            <House size={22} weight={location.pathname === '/' ? 'fill' : 'regular'} aria-hidden="true" />
            Home
          </NavLink>
          <NavLink to="/post-need" className={({ isActive }) => `flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs font-medium ${isActive ? 'bg-sky-400/15 text-sky-400' : 'text-[var(--color-text-muted)]'}`}>
            <PlusCircle size={22} weight={location.pathname === '/post-need' ? 'fill' : 'regular'} aria-hidden="true" />
            Post
          </NavLink>
          <NavLink to="/notifications" className={({ isActive }) => `flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs font-medium ${isActive ? 'bg-sky-400/15 text-sky-400' : 'text-[var(--color-text-muted)]'}`}>
            <NotificationBell mobile active={location.pathname === '/notifications'} />
          </NavLink>
        </div>
      </nav>

      {!hideFab && (
        <Link to="/post-need" className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] right-4 z-30 btn btn-primary shadow-lg md:hidden" aria-label="Post a need">
          <PlusCircle size={20} weight="bold" aria-hidden="true" />
          <span>Post Need</span>
        </Link>
      )}
    </div>
  )
}
