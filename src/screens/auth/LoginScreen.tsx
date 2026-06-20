import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Mail, ArrowRight, CheckCircle, ChevronLeft } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { MOTION } from '../../design/tokens'

type Step = 'landing' | 'email' | 'sent'

export function LoginScreen() {
  const [step,    setStep]    = useState<Step>('landing')
  const [email,   setEmail]   = useState('')
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  const handleEmailMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error: authErr } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })

    setLoading(false)
    if (authErr) { setError(authErr.message); return }
    setStep('sent')
  }

  const handleGoogleSignIn = async () => {
    setLoading(true)
    setError('')
    const { error: authErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    if (authErr) { setError(authErr.message); setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Top ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(255,107,53,0.12) 0%, transparent 70%)',
        }}
      />

      <div className="relative flex-1 flex flex-col px-6 py-10 max-w-sm mx-auto w-full">
        {/* Back button on email step */}
        <AnimatePresence>
          {step === 'email' && (
            <motion.button
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              onClick={() => { setStep('landing'); setError('') }}
              className="flex items-center gap-1 mb-8 w-fit"
              style={{ color: 'rgba(255,255,255,0.5)' }}
            >
              <ChevronLeft size={18} />
              <span className="text-sm">Back</span>
            </motion.button>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {/* ── Landing ─────────────────────────────────── */}
          {step === 'landing' && (
            <motion.div
              key="landing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={MOTION.spring.gentle}
              className="flex-1 flex flex-col justify-center"
            >
              <motion.div
                className="text-8xl mb-8 text-center"
                animate={{
                  filter: [
                    'drop-shadow(0 0 12px rgba(255,107,53,0.5))',
                    'drop-shadow(0 0 32px rgba(255,184,0,0.7))',
                    'drop-shadow(0 0 12px rgba(255,107,53,0.5))',
                  ],
                }}
                transition={{ duration: 2.5, repeat: Infinity }}
              >
                🔥
              </motion.div>

              <h1 className="text-5xl font-black flame-text text-center mb-2">Joti</h1>
              <p className="text-center text-sm font-semibold tracking-widest uppercase mb-2"
                style={{ color: 'rgba(255,255,255,0.4)' }}>
                The Discipline Engine
              </p>
              <p className="text-center text-base mb-12" style={{ color: 'rgba(255,255,255,0.55)' }}>
                Of the student, by the student,<br />for the student.
              </p>

              <div className="flex flex-col gap-3">
                {/* Google */}
                <button
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-3 py-3.5 rounded-xl font-semibold text-white transition-all active:scale-95 disabled:opacity-50"
                  style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}
                >
                  <svg width="20" height="20" viewBox="0 0 48 48">
                    <path fill="#FFC107" d="M43.6 20H24v8h11.1C33.6 33 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.7 1.1 7.8 2.9L37 10.6C33.6 7.5 29 5.5 24 5.5 13.2 5.5 4.5 14.2 4.5 25S13.2 44.5 24 44.5C34.7 44.5 43 36 43 25c0-1.7-.2-3.3-.5-5H43.6z"/>
                    <path fill="#FF3D00" d="M6.3 15.6l6.6 4.8C14.7 16.1 19 13 24 13c3 0 5.7 1.1 7.8 2.9L37 10.6C33.6 7.5 29 5.5 24 5.5c-7.7 0-14.3 4.4-17.7 10.1z"/>
                    <path fill="#4CAF50" d="M24 44.5c5 0 9.5-1.9 12.9-5l-6-4.9C29 36.5 26.6 37.5 24 37.5c-5.1 0-9.5-3-11.1-7.3l-6.5 5C9.7 40.2 16.3 44.5 24 44.5z"/>
                    <path fill="#1976D2" d="M43.6 20H24v8h11.1c-.8 2.3-2.3 4.2-4.2 5.6l6 4.9C40.8 35 43.5 30.4 43.5 25c0-1.7-.2-3.3-.5-5H43.6z"/>
                  </svg>
                  Continue with Google
                </button>

                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
                  <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>or</span>
                  <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
                </div>

                <Button onClick={() => setStep('email')} variant="ghost">
                  <Mail size={18} className="inline mr-2" />
                  Continue with Email
                </Button>
              </div>

              {error && <p className="text-error text-sm text-center mt-4">{error}</p>}

              <p className="text-center text-xs mt-8" style={{ color: 'rgba(255,255,255,0.25)' }}>
                Free 30-day trial · No credit card required
              </p>
            </motion.div>
          )}

          {/* ── Email entry ──────────────────────────────── */}
          {step === 'email' && (
            <motion.div
              key="email"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={MOTION.spring.gentle}
              className="flex-1 flex flex-col justify-center"
            >
              <Mail size={40} className="mb-6" style={{ color: '#FF6B35' }} />
              <h2 className="text-2xl font-bold text-white mb-2">Enter your email</h2>
              <p className="text-sm mb-8" style={{ color: 'rgba(255,255,255,0.5)' }}>
                We'll send you a magic link — no password needed.
              </p>

              <form onSubmit={handleEmailMagicLink} className="flex flex-col gap-4">
                <Input
                  type="email"
                  label="Email address"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  autoFocus
                  required
                  error={error}
                />
                <Button type="submit" loading={loading} disabled={!email.trim()}>
                  Send Magic Link
                  <ArrowRight size={18} className="inline ml-2" />
                </Button>
              </form>
            </motion.div>
          )}

          {/* ── Sent confirmation ────────────────────────── */}
          {step === 'sent' && (
            <motion.div
              key="sent"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={MOTION.spring.bouncy}
              className="flex-1 flex flex-col justify-center items-center text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ ...MOTION.spring.bouncy, delay: 0.1 }}
              >
                <CheckCircle size={64} style={{ color: '#10B981' }} className="mb-6" />
              </motion.div>
              <h2 className="text-2xl font-bold text-white mb-3">Check your inbox</h2>
              <p className="text-sm mb-2" style={{ color: 'rgba(255,255,255,0.6)' }}>
                Magic link sent to
              </p>
              <p className="font-semibold text-white mb-8">{email}</p>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>
                Click the link in the email to sign in. You can close this tab.
              </p>
              <button
                className="mt-10 text-sm underline"
                style={{ color: 'rgba(255,255,255,0.4)' }}
                onClick={() => { setStep('email'); setError('') }}
              >
                Try a different email
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="text-center pb-8">
        <p className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>
          By continuing you accept our Terms of Service
        </p>
      </div>
    </div>
  )
}

// ── Auth callback screen (mounted at /auth/callback) ──────────────────────────

export function AuthCallbackScreen() {
  const navigate = useNavigate()

  useEffect(() => {
    // Supabase handles the magic-link token automatically via onAuthStateChange.
    // We just redirect to root; AuthProvider picks up the new session.
    const timer = setTimeout(() => navigate('/', { replace: true }), 1500)
    return () => clearTimeout(timer)
  }, [navigate])

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center">
      <motion.div
        className="text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="text-5xl mb-4 animate-pulse-flame">🔥</div>
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>Signing you in…</p>
      </motion.div>
    </div>
  )
}
