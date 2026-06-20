/**
 * Joti — End-of-Day Roll-up Edge Function
 *
 * Settles all un-rolled days for a user (or all users if called without a userId).
 * Called from the client on app-open (to settle yesterday and earlier),
 * and can be scheduled via pg_cron or Supabase cron for midnight batch runs.
 *
 * Deterministic — no AI. Pure arithmetic on study_logs + profiles.
 *
 * POST /functions/v1/daily-rollup
 * Body (optional): { "user_id": "<uuid>", "date": "YYYY-MM-DD" }
 *   - omit user_id to settle all users (service-role only)
 *   - omit date to settle all unsettled days up to yesterday
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SURVIVAL_MINUTES = 120
const XP_DAY_CLEARED   = 100
const XP_PERFECT_DAY   = 200

interface RollupBody {
  user_id?: string
  date?: string     // YYYY-MM-DD; if omitted, settles all dates before today
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey  = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  // Use service role for writes to daily_results and profiles
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  })

  // Parse caller identity
  const callerClient = createClient(
    supabaseUrl,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } },
  )
  const { data: { user: caller } } = await callerClient.auth.getUser()

  let body: RollupBody = {}
  try { body = await req.json() } catch { /* empty body is fine */ }

  // Security: unprivileged callers can only settle their own data
  const isService = authHeader.startsWith('Bearer ' + serviceKey)
  const targetUserId: string | null = body.user_id ?? caller?.id ?? null

  if (!isService && body.user_id && body.user_id !== caller?.id) {
    return new Response('Forbidden', { status: 403 })
  }

  if (!targetUserId && !isService) {
    return new Response('Unauthorized', { status: 401 })
  }

  const today = new Date().toISOString().split('T')[0]  // YYYY-MM-DD

  // Build query for unsettled days
  let logsQuery = supabase
    .from('study_logs')
    .select('user_id, log_date, minutes')
    .lt('log_date', today)   // only past days

  if (targetUserId) logsQuery = logsQuery.eq('user_id', targetUserId)

  const { data: logs, error: logsErr } = await logsQuery
  if (logsErr) return new Response(logsErr.message, { status: 500 })
  if (!logs?.length) return new Response(JSON.stringify({ settled: 0 }), { status: 200 })

  // Group by user + date
  const grouped = new Map<string, { userId: string; date: string; minutes: number }>()
  for (const log of logs) {
    const key = `${log.user_id}:${log.log_date}`
    const entry = grouped.get(key) ?? { userId: log.user_id, date: log.log_date, minutes: 0 }
    entry.minutes += log.minutes
    grouped.set(key, entry)
  }

  // Check which days are already settled
  const allDates  = [...grouped.keys()]
  const userIds   = [...new Set(allDates.map(k => k.split(':')[0]))]
  const { data: existing } = await supabase
    .from('daily_results')
    .select('user_id, result_date')
    .in('user_id', userIds)

  const settledSet = new Set(
    (existing ?? []).map((r: { user_id: string; result_date: string }) => `${r.user_id}:${r.result_date}`)
  )

  // Settle unsettled days
  const toSettle = [...grouped.values()].filter(e => !settledSet.has(`${e.userId}:${e.date}`))
  if (!toSettle.length) return new Response(JSON.stringify({ settled: 0 }), { status: 200 })

  // Fetch each user's daily goal once
  const uniqueUsers = [...new Set(toSettle.map(e => e.userId))]
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, daily_goal_minutes, current_streak, longest_streak, last_cleared_date, xp, current_level, rank_tier')
    .in('id', uniqueUsers)

  const profileMap = new Map((profiles ?? []).map((p: {
    id: string
    daily_goal_minutes: number
    current_streak: number
    longest_streak: number
    last_cleared_date: string | null
    xp: number
    current_level: number
    rank_tier: string
  }) => [p.id, p]))

  let totalSettled = 0

  for (const entry of toSettle.sort((a, b) => a.date.localeCompare(b.date))) {
    const profile = profileMap.get(entry.userId)
    if (!profile) continue

    const cleared    = entry.minutes >= SURVIVAL_MINUTES
    const perfect    = entry.minutes >= profile.daily_goal_minutes
    const nodeEarned = cleared

    // Calculate XP gain
    let xpGain = 0
    if (cleared) xpGain += XP_DAY_CLEARED
    if (perfect) xpGain += XP_PERFECT_DAY

    // Update streak
    let newStreak = profile.current_streak
    if (cleared) {
      const prevDate = profile.last_cleared_date
      const prevDateObj = prevDate ? new Date(prevDate) : null
      const entryDateObj = new Date(entry.date)
      const dayDiff = prevDateObj
        ? Math.round((entryDateObj.getTime() - prevDateObj.getTime()) / 86_400_000)
        : 999

      if (dayDiff === 1) {
        newStreak += 1
      } else if (dayDiff > 1) {
        newStreak = 1  // streak broke; restart
      }
      // dayDiff === 0 means same day settled twice — no change
    } else {
      newStreak = 0
    }

    const newLongest = Math.max(profile.longest_streak, newStreak)
    const newXP      = profile.xp + xpGain
    const newLevel   = Math.floor(newXP / 200) + 1   // 200 XP per level

    // Rank tier from XP
    const rankTier =
      newXP >= 5000 ? 'master'  :
      newXP >= 2000 ? 'warrior' :
      newXP >= 500  ? 'adept'   : 'novice'

    // Upsert daily_result
    const { error: drErr } = await supabase
      .from('daily_results')
      .upsert({
        user_id:       entry.userId,
        result_date:   entry.date,
        total_minutes: entry.minutes,
        cleared,
        perfect,
        node_earned:   nodeEarned,
      }, { onConflict: 'user_id,result_date' })

    if (drErr) { console.error('daily_results upsert error', drErr); continue }

    // Update profile
    const profileUpdate: Record<string, unknown> = {
      xp:             newXP,
      current_level:  newLevel,
      rank_tier:      rankTier,
      current_streak: newStreak,
      longest_streak: newLongest,
    }
    if (cleared) profileUpdate['last_cleared_date'] = entry.date

    await supabase.from('profiles').update(profileUpdate).eq('id', entry.userId)

    // Update in-memory profile for subsequent dates of same user
    profile.xp             = newXP
    profile.current_level  = newLevel
    profile.rank_tier      = rankTier
    profile.current_streak = newStreak
    profile.longest_streak = newLongest
    if (cleared) profile.last_cleared_date = entry.date

    totalSettled++
  }

  return new Response(
    JSON.stringify({ settled: totalSettled }),
    { headers: { 'Content-Type': 'application/json' } },
  )
})
