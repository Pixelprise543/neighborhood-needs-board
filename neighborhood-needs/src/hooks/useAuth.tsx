import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { DEMO_PROFILE } from '../lib/demoData'
import type { Profile } from '../types/domain'

const DEMO_KEY = 'nnb_demo_mode'

export function isDemoMode() {
  return localStorage.getItem(DEMO_KEY) === '1'
}
export function enableDemoMode() {
  localStorage.setItem(DEMO_KEY, '1')
}
export function disableDemoMode() {
  localStorage.removeItem(DEMO_KEY)
  localStorage.removeItem('nnb_demo_read')
}

const DEMO_USER = { id: DEMO_PROFILE.id, email: DEMO_PROFILE.email } as User
const DEMO_SESSION = { user: DEMO_USER } as Session

interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: Profile | null
  loading: boolean
  isDemo: boolean
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  // the user id whose profile has been fetched: until it matches the session, auth is still loading,
  // so a returning user is never sent to profile setup before their profile arrives
  const [profileFor, setProfileFor] = useState<string | null>(null)

  const demo = isDemoMode()

  const refreshProfile = async () => {
    if (isDemoMode()) {
      setProfile(DEMO_PROFILE)
      return
    }
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setProfile(null)
      return
    }
    const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle()
    if (error) console.error(error)
    setProfile(error ? null : ((data as Profile) ?? null))
    setProfileFor(user.id)
  }

  useEffect(() => {
    if (isDemoMode()) {
      setSession(DEMO_SESSION)
      setProfile(DEMO_PROFILE)
      setLoading(false)
      return
    }
    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setLoading(false)
    })
    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (isDemoMode()) return
    if (!session?.user) {
      setProfile(null)
      return
    }
    void refreshProfile()
  }, [session?.user?.id])

  const value = useMemo<AuthContextValue>(() => ({
    session: demo ? DEMO_SESSION : session,
    user: demo ? DEMO_USER : (session?.user ?? null),
    profile,
    loading: loading || (!demo && !!session?.user && profileFor !== session.user.id),
    isDemo: demo,
    refreshProfile,
    signOut: async () => {
      if (isDemoMode()) {
        disableDemoMode()
        setSession(null)
        setProfile(null)
        return
      }
      await supabase.auth.signOut()
    },
  }), [session, profile, loading, demo, profileFor])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
