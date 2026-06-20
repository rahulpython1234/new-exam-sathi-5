/**
 * Joti — Journey-to-Exam Engine (client side)
 *
 * The server (daily-rollup Edge Function) is authoritative for XP/streak/rank.
 * This module:
 *  1. Calls daily-rollup for any unsettled past days on app open.
 *  2. Derives the deterministic "journey state" for the UI from DB data.
 *
 * Journey state:
 *  - nodes = daily_results rows where node_earned = true
 *  - currentNode = nodesEarned (0-based index = where you stand now)
 *  - paceMarker = how many nodes a "perfectly on-pace" aspirant would have
 *                 by today (totalNodes * daysElapsed / totalDays)
 *  - survivalStreak = consecutive cleared days
 *  - todayCleared = whether today's minimum was hit
 */

import type { DailyResult, Profile } from '../types/database.types'
import { RANK_TIERS, getRankForXP, getFlameStage, FLAME_STAGES } from '../design/tokens'

export interface JourneyState {
  totalNodes:     number   // from active plan
  nodesEarned:    number   // node_earned=true rows
  paceMarker:     number   // expected nodes at this point in time
  daysElapsed:    number
  daysRemaining:  number
  survivalStreak: number
  longestStreak:  number
  xp:             number
  level:          number
  rankId:         string
  rankNextXP:     number   // XP needed for next rank (0 if master)
  flameStage:     typeof FLAME_STAGES[number]
  todayCleared:   boolean
  todayPerfect:   boolean
  todayMinutes:   number
  behindByNodes:  number   // positive = behind pace, negative = ahead
}

function daysBetween(from: string, to: string): number {
  return Math.round(
    (new Date(to).getTime() - new Date(from).getTime()) / 86_400_000,
  )
}

export function deriveJourneyState(
  profile:    Profile,
  results:    DailyResult[],
  planStartDate: string,
  planTotalNodes: number,
): JourneyState {
  const today = new Date().toISOString().split('T')[0]

  const nodesEarned = results.filter(r => r.node_earned).length
  const daysElapsed = Math.max(0, daysBetween(planStartDate, today))
  const totalDays   = Math.max(1, planTotalNodes)  // totalNodes = total days in plan
  const daysRemaining = Math.max(0, totalDays - daysElapsed)

  // Pace marker: integer nodes expected by today if perfectly on-pace
  const paceMarker = Math.floor((daysElapsed / totalDays) * planTotalNodes)

  const todayResult = results.find(r => r.result_date === today)
  const todayCleared = todayResult?.cleared ?? false
  const todayPerfect = todayResult?.perfect ?? false
  const todayMinutes = todayResult?.total_minutes ?? 0

  const rank = getRankForXP(profile.xp)
  const flameStage = getFlameStage(profile.current_streak)

  // XP threshold for next rank
  const tierIdx = RANK_TIERS.findIndex(t => t.id === rank.id)
  const nextTier = RANK_TIERS[tierIdx + 1]
  const rankNextXP = nextTier ? nextTier.minXP - profile.xp : 0

  const behindByNodes = paceMarker - nodesEarned

  return {
    totalNodes:     planTotalNodes,
    nodesEarned,
    paceMarker,
    daysElapsed,
    daysRemaining,
    survivalStreak: profile.current_streak,
    longestStreak:  profile.longest_streak,
    xp:             profile.xp,
    level:          profile.current_level,
    rankId:         rank.id,
    rankNextXP,
    flameStage,
    todayCleared,
    todayPerfect,
    todayMinutes,
    behindByNodes,
  }
}

/**
 * Format minutes as h:mm for display (e.g. 125 → "2:05")
 */
export function fmtMinutes(m: number): string {
  const h   = Math.floor(m / 60)
  const min = m % 60
  return h ? `${h}:${String(min).padStart(2, '0')}` : `${min}m`
}

/**
 * Returns the ISO date for N days ago (or ahead if negative).
 */
export function isoRelative(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString().split('T')[0]
}

/**
 * All dates from startDate up to (but not including) today, where
 * no daily_result row exists. These are "unsettled" days that need
 * to be passed to the daily-rollup Edge Function.
 */
export function findUnsettledDates(
  results:       DailyResult[],
  planStartDate: string,
): string[] {
  const today = new Date().toISOString().split('T')[0]
  const settledSet = new Set(results.map(r => r.result_date))
  const unsettled: string[] = []

  const start = new Date(planStartDate)
  const end   = new Date(today)

  const cur = new Date(start)
  while (cur < end) {
    const iso = cur.toISOString().split('T')[0]
    if (!settledSet.has(iso)) unsettled.push(iso)
    cur.setDate(cur.getDate() + 1)
  }

  return unsettled
}
