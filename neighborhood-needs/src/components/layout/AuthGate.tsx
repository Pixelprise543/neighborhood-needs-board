import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { TopographyBackdrop } from '../ui/TopographyBackdrop'

function LoadingScreen() {
  return (
    <div className="relative flex min-h-screen items-center justify-center text-sm text-[var(--color-text-muted)]">
      <TopographyBackdrop />
      Loading...
    </div>
  )
}

export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

export function RequireProfile() {
  const { profile, loading } = useAuth()
  const location = useLocation()
  if (loading) return <LoadingScreen />
  if (!profile) return <Navigate to="/profile-setup" replace state={{ from: location }} />
  return <Outlet />
}
