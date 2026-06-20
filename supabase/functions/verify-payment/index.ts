/**
 * Joti — Razorpay Payment Verification Edge Function
 *
 * POST /functions/v1/verify-payment
 * Body: { "razorpay_order_id": "...", "razorpay_payment_id": "...", "razorpay_signature": "..." }
 *
 * The client NEVER marks itself as paid. Only this function does after
 * cryptographically verifying Razorpay's HMAC-SHA256 signature.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const PAID_PERIOD_DAYS = 30

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  const authHeader = req.headers.get('Authorization') ?? ''
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey  = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const rzpSecret   = Deno.env.get('RAZORPAY_KEY_SECRET')!

  if (!rzpSecret) return new Response('Razorpay secret not configured', { status: 500 })

  // Authenticate caller
  const callerClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  })
  const { data: { user }, error: authErr } = await callerClient.auth.getUser()
  if (authErr || !user) return new Response('Unauthorized', { status: 401 })

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json()

  // Verify HMAC-SHA256 signature
  const message  = `${razorpay_order_id}|${razorpay_payment_id}`
  const encoder  = new TextEncoder()
  const keyData  = encoder.encode(rzpSecret)
  const msgData  = encoder.encode(message)

  const key = await crypto.subtle.importKey('raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sigBuf  = await crypto.subtle.sign('HMAC', key, msgData)
  const computed = Array.from(new Uint8Array(sigBuf))
    .map(b => b.toString(16).padStart(2, '0')).join('')

  if (computed !== razorpay_signature) {
    return new Response(JSON.stringify({ error: 'Signature mismatch' }), { status: 400 })
  }

  // Mark subscription active
  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
  const expiresAt = new Date(Date.now() + PAID_PERIOD_DAYS * 86_400_000).toISOString()

  const { error: updateErr } = await supabase
    .from('profiles')
    .update({ subscription_status: 'active', subscription_expires_at: expiresAt })
    .eq('id', user.id)

  if (updateErr) return new Response(updateErr.message, { status: 500 })

  return new Response(
    JSON.stringify({ success: true, expires_at: expiresAt }),
    { headers: { 'Content-Type': 'application/json' } },
  )
})
