/**
 * UpgradeScreen — shown when trial has expired.
 *
 * Flow:
 *  1. Call create-order Edge Function → get Razorpay order_id + amount.
 *  2. Open Razorpay checkout widget (loaded from CDN).
 *  3. On payment success, call verify-payment Edge Function with
 *     razorpay_order_id + razorpay_payment_id + razorpay_signature.
 *  4. verify-payment checks HMAC-SHA256, marks profile active server-side.
 *  5. On verify success, refresh profile and navigate to dashboard.
 *
 * The client NEVER sets subscription_status itself.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { MOTION, APP } from '../../design/tokens'
import { Button } from '../../components/ui/Button'

declare global {
  interface Window {
    // Razorpay checkout injected via CDN script
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance
  }
}

interface RazorpayOptions {
  key:         string
  amount:      number
  currency:    string
  order_id:    string
  name:        string
  description: string
  prefill:     { email?: string; name?: string }
  theme:       { color: string }
  handler:     (response: RazorpayResponse) => void
}
interface RazorpayResponse {
  razorpay_order_id:   string
  razorpay_payment_id: string
  razorpay_signature:  string
}
interface RazorpayInstance {
  open: () => void
  on:   (event: string, cb: () => void) => void
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise(resolve => {
    if (window.Razorpay) { resolve(true); return }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload  = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export function UpgradeScreen() {
  const { session, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  const handleUpgrade = async () => {
    setLoading(true)
    setError('')

    try {
      // 1. Load Razorpay script
      const ok = await loadRazorpayScript()
      if (!ok) throw new Error('Could not load payment SDK. Check your connection.')

      // 2. Create order via Edge Function
      const { data: { session: s } } = await supabase.auth.getSession()
      const res = await supabase.functions.invoke('create-order', {
        headers: { Authorization: `Bearer ${s?.access_token}` },
      })
      if (res.error) throw new Error(res.error.message)

      const { order_id, amount, currency, key_id } = res.data as {
        order_id: string; amount: number; currency: string; key_id: string
      }

      // 3. Open Razorpay checkout
      await new Promise<void>((resolve, reject) => {
        const rzp = new window.Razorpay({
          key:         key_id,
          amount,
          currency,
          order_id,
          name:        'Joti — The Discipline Engine',
          description: `30-day access · ₹${APP.PRICE_INR}`,
          prefill:     {
            email: session?.user.email,
            name:  profile?.full_name ?? undefined,
          },
          theme: { color: '#FF6B35' },
          handler: async (response: RazorpayResponse) => {
            try {
              // 4. Verify payment server-side
              const verifyRes = await supabase.functions.invoke('verify-payment', {
                body: {
                  razorpay_order_id:   response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature:  response.razorpay_signature,
                },
              })
              if (verifyRes.error) throw new Error(verifyRes.error.message)

              // 5. Refresh profile and redirect
              await refreshProfile()
              navigate('/', { replace: true })
              resolve()
            } catch (e) {
              reject(e)
            }
          },
        })
        rzp.on('payment.failed', () => reject(new Error('Payment failed or cancelled')))
        rzp.open()
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center px-6">
      {/* Ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(139,92,246,0.1) 0%, transparent 70%)',
        }}
      />

      <motion.div
        className="relative max-w-sm w-full text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={MOTION.spring.gentle}
      >
        <motion.div
          className="text-7xl mb-6"
          animate={{
            filter: [
              'drop-shadow(0 0 12px rgba(139,92,246,0.4))',
              'drop-shadow(0 0 32px rgba(139,92,246,0.7))',
              'drop-shadow(0 0 12px rgba(139,92,246,0.4))',
            ],
          }}
          transition={{ duration: 2.5, repeat: Infinity }}
        >
          🔥
        </motion.div>

        <h1 className="text-3xl font-black text-white mb-2">Keep the flame alive</h1>
        <p className="text-base mb-8" style={{ color: 'rgba(255,255,255,0.55)' }}>
          Your trial has ended. Continue your journey for ₹{APP.PRICE_INR}/month.
        </p>

        {/* Feature list */}
        <div
          className="text-left mb-8 p-5 rounded-2xl"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
        >
          {[
            '✓ Full adaptive plan across your entire syllabus',
            '✓ Unlimited study sessions + Sitting Mode',
            '✓ Journey-to-Exam tracking with ranks & XP',
            '✓ Daily roll-up, streaks, and milestone badges',
            '✓ Re-balance anytime as your pace changes',
          ].map(f => (
            <p key={f} className="text-sm py-1.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
              {f}
            </p>
          ))}
        </div>

        <Button onClick={handleUpgrade} loading={loading} className="w-full text-lg py-4 mb-4">
          Pay ₹{APP.PRICE_INR} — Continue Journey 🔥
        </Button>

        {error && (
          <p className="text-sm text-error mt-2">{error}</p>
        )}

        <p className="text-xs mt-4" style={{ color: 'rgba(255,255,255,0.25)' }}>
          Secure payment via Razorpay · UPI, cards, netbanking accepted
        </p>
      </motion.div>
    </div>
  )
}
