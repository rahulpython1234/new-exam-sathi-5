import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Profile } from '../types/database.types'
import { APP } from '../design/tokens'

interface AuthContextValue {
  session:   Session | null
  user:      User | null
  profile:   Profile | null
  isLoading: boolean
  signOut:   () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  session:  null,
  user:     null,
  profile:  null,
  isLoading: true,
  signOut:  async () => {},
  refreshProfile: async () => {},
})

export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session,   setSession]   = useState<Session | null>(null)
  const [user,      setUser]      = useState<User | null>(null)
  const [profile,   setProfile]   = useState<Profile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchProfile = async (uid: string) => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle()

    setProfile(data ?? null)
  }

  const ensureProfile = async (u: User) => {
    // Create profile row on first sign-in if it doesn't exist
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', u.id)
      .maybeSingle()

    if (!existing) {
      const trialExpires = new Date(Date.now() + APP.TRIAL_DAYS * 86_400_000).toISOString()
      await supabase.from('profiles').insert({
        id:                     u.id,
        full_name:              u.user_metadata?.['full_name'] ?? null,
        trial_started_at:       new Date().toISOString(),
        subscription_status:    'trial',
        subscription_expires_at: trialExpires,
      })
    }

    await fetchProfile(u.id)
    setIsLoading(false)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s)
      setUser(s?.user ?? null)
      if (s?.user) {
        ensureProfile(s.user)
      } else {
        setIsLoading(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evt, s) => {
      setSession(s)
      setUser(s?.user ?? null)
      if (s?.user) {
        ensureProfile(s.user)
      } else {
        setProfile(null)
        setIsLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id)
  }

  return (
    <AuthContext.Provider value={{ session, user, profile, isLoading, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}
