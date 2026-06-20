/**
 * useJourney — primary data hook for the Journey-to-Exam engine.
 *
 * On every mount it:
 *  1. Fetches the user's active plan + all daily_results for that plan's date range.
 *  2. Identifies unsettled past days (missing daily_results).
 *  3. Calls the daily-rollup Edge Function for those days (fire-and-forget,
 *     then invalidates queries so the UI refreshes).
 *  4. Derives the full JourneyState for the dashboard.
 */

import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { deriveJourneyState, findUnsettledDates, type JourneyState } from '../lib/journey'
import type { Plan, DailyResult } from '../types/database.types'

interface PlanWithDates extends Plan {
  start_date:  string
  target_date: string
  total_nodes: number
}

async function fetchActivePlan(userId: string): Promise<PlanWithDates | null> {
  const { data, error } = await supabase
    .from('plans')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data as PlanWithDates | null
}

async function fetchResults(userId: string, from: string): Promise<DailyResult[]> {
  const { data, error } = await supabase
    .from('daily_results')
    .select('*')
    .eq('user_id', userId)
    .gte('result_date', from)
    .order('result_date', { ascending: true })
    .limit(400)
  if (error) throw new Error(error.message)
  return (data ?? []) as DailyResult[]
}

async function triggerRollup(userId: string, dates: string[]) {
  if (!dates.length) return
  await supabase.functions.invoke('daily-rollup', {
    body: { user_id: userId, dates },
  })
}

export function useJourney(): {
  journey:    JourneyState | null
  plan:       PlanWithDates | null
  results:    DailyResult[]
  isLoading:  boolean
  error:      string | null
} {
  const { session, profile } = useAuth()
  const queryClient = useQueryClient()
  const userId = session?.user.id ?? ''

  const planQuery = useQuery({
    queryKey: ['active-plan', userId],
    queryFn:  () => fetchActivePlan(userId),
    enabled:  !!userId,
    staleTime: 30_000,
  })

  const plan = planQuery.data ?? null

  const resultsQuery = useQuery({
    queryKey: ['daily-results', userId, plan?.start_date],
    queryFn:  () => fetchResults(userId, plan!.start_date),
    enabled:  !!userId && !!plan,
    staleTime: 15_000,
  })

  const results = resultsQuery.data ?? []

  const rollupMutation = useMutation({
    mutationFn: (dates: string[]) => triggerRollup(userId, dates),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['daily-results', userId] }),
        queryClient.invalidateQueries({ queryKey: ['active-plan', userId] }),
      ])
    },
  })

  // Settle past days on mount (once per render cycle)
  useEffect(() => {
    if (!plan || !results || rollupMutation.isPending) return

    const unsettled = findUnsettledDates(results, plan.start_date)
    if (unsettled.length > 0) {
      rollupMutation.mutate(unsettled)
    }
  // We intentionally run this only when plan/results first load,
  // not on every rollup result to avoid infinite loops.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan?.id, results.length])

  const journey: JourneyState | null =
    profile && plan
      ? deriveJourneyState(profile, results, plan.start_date, plan.total_nodes)
      : null

  const isLoading = planQuery.isLoading || resultsQuery.isLoading
  const error =
    planQuery.error instanceof Error ? planQuery.error.message
    : resultsQuery.error instanceof Error ? resultsQuery.error.message
    : null

  return { journey, plan, results, isLoading, error }
}
