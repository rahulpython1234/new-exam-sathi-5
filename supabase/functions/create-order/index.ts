/**
 * create-order — Razorpay order creation (server-side)
 *
 * Called by the client's upgrade flow.
 * Returns the Razorpay order ID + amount for the checkout widget.
 * The secret key NEVER leaves this function.
 *
 * Env vars required in Supabase (Settings → Edge Functions → Secrets):
 *   RAZORPAY_KEY_ID
 *   RAZORPAY_KEY_SECRET
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const PRICE_PAISE = 19900   // ₹199

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS })
  }

  try {
    // Authenticate the calling user
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...CORS, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    )
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...CORS, 'Content-Type': 'application/json' },
      })
    }

    // Create Razorpay order
    const keyId     = Deno.env.get('RAZORPAY_KEY_ID')!
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET')!
    const creds     = btoa(`${keyId}:${keySecret}`)

    const orderRes = await fetch('https://api.razorpay.com/v1/orders', {
      method:  'POST',
      headers: {
        'Authorization': `Basic ${creds}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({
        amount:   PRICE_PAISE,
        currency: 'INR',
        receipt:  `joti_${user.id}_${Date.now()}`,
        notes:    { user_id: user.id },
      }),
    })

    if (!orderRes.ok) {
      const err = await orderRes.text()
      return new Response(JSON.stringify({ error: `Razorpay error: ${err}` }), {
        status: 502, headers: { ...CORS, 'Content-Type': 'application/json' },
      })
    }

    const order = await orderRes.json()

    return new Response(
      JSON.stringify({
        order_id: order.id,
        amount:   order.amount,
        currency: order.currency,
        key_id:   keyId,
      }),
      { headers: { ...CORS, 'Content-Type': 'application/json' } },
    )
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...CORS, 'Content-Type': 'application/json' },
    })
  }
})
