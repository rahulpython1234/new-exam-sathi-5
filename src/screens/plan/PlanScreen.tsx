import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Check, RefreshCw, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useJourney } from '../../hooks/useJourney'
import { rebalancePlan } from '../../lib/planner'
import { MOTION } from '../../design/tokens'
import { Button } from '../../components/ui/Button'
import { fmtMinutes } from '../../lib/journey'

// ── Types ────────────────────────────────────────────────────────────────────

interface PlanItemRow {
  id:             string
  status:         'pending' | 'done' | 'skipped'
  scheduled_date: string
  completed_at:   string | null
  topic_id:       string
  topic: {
    name:        string
    est_minutes: number
    subject: {
      name: string
    }
  }
}

type WeekGroup = {
  weekLabel:  string
  startDate:  string
  items:      PlanItemRow[]
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function weekLabel(dateStr: string): string {
  const d = new Date(dateStr)
  const start = new Date(d)
  start.setDate(d.getDate() - d.getDay())
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  const fmt = (dt: Date) => dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  return `${fmt(start)} – ${fmt(end)}`
}

function groupByWeek(items: PlanItemRow[]): WeekGroup[] {
  const map = new Map<string, WeekGroup>()
  for (const item of items) {
    const d = new Date(item.scheduled_date)
    const monday = new Date(d)
    monday.setDate(d.getDate() - d.getDay())
    const key = monday.toISOString().split('T')[0]
    if (!map.has(key)) {
      map.set(key, { weekLabel: weekLabel(item.scheduled_date), startDate: key, items: [] })
    }
    map.get(key)!.items.push(item)
  }
  return [...map.values()].sort((a, b) => a.startDate.localeCompare(b.startDate))
}

// ── Hooks ────────────────────────────────────────────────────────────────────

const PAGE_SIZE = 60

function usePlanItems(planId: string | null | undefined, page: number) {
  return useQuery({
    queryKey: ['plan-items', planId, page],
    queryFn: async () => {
      if (!planId) return []
      const { data, error } = await supabase
        .from('plan_items')
        .select('id, status, scheduled_date, completed_at, topic_id, topic:topics(name, est_minutes, subject:subjects(name))')
        .eq('plan_id', planId)
        .order('scheduled_date')
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)
      if (error) throw new Error(error.message)
      return (data ?? []) as unknown as PlanItemRow[]
    },
    enabled: !!planId,
    staleTime: 30_000,
  })
}

// ── Main Component ────────────────────────────────────────────────────────────

export function PlanScreen() {
  const { session, profile } = useAuth()
  const { plan } = useJourney()
  const queryClient = useQueryClient()
  const userId = session?.user.id ?? ''

  const [page,          setPage]          = useState(0)
  const [collapsedWeeks, setCollapsedWeeks] = useState<Set<string>>(new Set())
  const [rebalanceErr,  setRebalanceErr]  = useState('')
  const [rebalanceOk,   setRebalanceOk]   = useState(false)

  const { data: items = [], isLoading, error } = usePlanItems(plan?.id, page)

  const markDone = useMutation({
    mutationFn: async ({ itemId, topicId }: { itemId: string; topicId: string }) => {
      const { error: e1 } = await supabase
        .from('plan_items')
        .update({ status: 'done', completed_at: new Date().toISOString() })
        .eq('id', itemId)
      if (e1) throw new Error(e1.message)

      // Award XP
      const { data: p } = await supabase
        .from('profiles')
        .select('xp')
        .eq('id', userId)
        .single()
      if (p) {
        await supabase
          .from('profiles')
          .update({ xp: p.xp + 20 })
          .eq('id', userId)
      }

      void topicId
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plan-items', plan?.id] })
    },
  })

  const rebalance = useMutation({
    mutationFn: async () => {
      if (!plan) throw new Error('No active plan')

      // Fetch all pending items with est_minutes
      const { data, error: fetchErr } = await supabase
        .from('plan_items')
        .select('id, topic_id, topic:topics(est_minutes)')
        .eq('plan_id', plan.id)
        .eq('status', 'pending')
        .order('scheduled_date')
        .limit(500)
      if (fetchErr) throw new Error(fetchErr.message)

      type PendingRow = { id: string; topic_id: string; topic: { est_minutes: number } }
      const pending = ((data ?? []) as unknown as PendingRow[]).map(r => ({
        id:          r.id,
        topic_id:    r.topic_id,
        est_minutes: r.topic.est_minutes,
      }))

      const today      = new Date().toISOString().split('T')[0]
      const dailyGoal  = profile?.daily_goal_minutes ?? 360
      const updates    = rebalancePlan(pending, today, plan.target_date, dailyGoal)

      // Batch update in chunks
      const CHUNK = 100
      for (let i = 0; i < updates.length; i += CHUNK) {
        const batch = updates.slice(i, i + CHUNK)
        await Promise.all(
          batch.map(u =>
            supabase
              .from('plan_items')
              .update({ scheduled_date: u.scheduled_date })
              .eq('id', u.id)
          )
        )
      }
    },
    onSuccess: () => {
      setRebalanceOk(true)
      setTimeout(() => setRebalanceOk(false), 3000)
      queryClient.invalidateQueries({ queryKey: ['plan-items', plan?.id] })
    },
    onError: (e: Error) => setRebalanceErr(e.message),
  })

  const toggleWeek = (key: string) => {
    setCollapsedWeeks(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const weeks = groupByWeek(items)

  const done    = items.filter(i => i.status === 'done').length
  const total   = items.length
  const pending = items.filter(i => i.status === 'pending').length

  return (
    <div className="screen pt-safe pb-24 overflow-y-auto scrollbar-hide">
      {/* Header */}
      <div className="px-5 pt-6 pb-4 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-black text-white">My Plan</h1>
          {total > 0 && (
            <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.45)' }}>
              {done}/{total} topics done
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          onClick={() => { setRebalanceErr(''); rebalance.mutate() }}
          loading={rebalance.isPending}
          className="flex-shrink-0 text-xs px-3 py-2"
        >
          <RefreshCw size={14} className="inline mr-1.5" />
          {rebalanceOk ? '✓ Done!' : 'Re-balance'}
        </Button>
      </div>

      {rebalanceErr && (
        <div className="mx-5 mb-3 flex items-center gap-2 p-3 rounded-xl"
          style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
          <AlertTriangle size={14} style={{ color: '#EF4444' }} />
          <p className="text-xs" style={{ color: '#EF4444' }}>{rebalanceErr}</p>
        </div>
      )}

      {/* Progress bar */}
      {total > 0 && (
        <div className="mx-5 mb-4 h-1.5 rounded-full overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.06)' }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #FF6B35, #FFB800)' }}
            animate={{ width: `${(done / total) * 100}%` }}
            transition={MOTION.spring.gentle}
          />
        </div>
      )}

      {isLoading && (
        <div className="flex flex-col gap-2 px-5">
          {[...Array(5)].map((_, i) => <div key={i} className="h-14 rounded-xl skeleton" />)}
        </div>
      )}

      {error && (
        <p className="px-5 text-sm text-error">{error instanceof Error ? error.message : 'Error'}</p>
      )}

      {!isLoading && !error && weeks.length === 0 && (
        <div className="flex-1 flex items-center justify-center py-16">
          <p className="text-sm text-center" style={{ color: 'rgba(255,255,255,0.4)' }}>
            No plan items found. Complete onboarding to generate your plan.
          </p>
        </div>
      )}

      {/* Week groups */}
      {weeks.map(week => {
        const collapsed  = collapsedWeeks.has(week.startDate)
        const weekDone   = week.items.filter(i => i.status === 'done').length
        const today      = new Date().toISOString().split('T')[0]
        const hasToday   = week.items.some(i => i.scheduled_date === today)

        return (
          <div key={week.startDate} className="mb-2">
            {/* Week header */}
            <button
              onClick={() => toggleWeek(week.startDate)}
              className="w-full flex items-center justify-between px-5 py-3"
            >
              <div className="flex items-center gap-2">
                {hasToday && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-bold"
                    style={{ background: 'rgba(255,107,53,0.2)', color: '#FF6B35' }}>
                    THIS WEEK
                  </span>
                )}
                <p className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.5)' }}>
                  {week.weekLabel}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
                  {weekDone}/{week.items.length}
                </p>
                {collapsed
                  ? <ChevronDown size={16} style={{ color: 'rgba(255,255,255,0.3)' }} />
                  : <ChevronUp   size={16} style={{ color: 'rgba(255,255,255,0.3)' }} />
                }
              </div>
            </button>

            {/* Items */}
            {!collapsed && (
              <div className="flex flex-col gap-1.5 px-5 pb-2">
                {week.items.map(item => {
                  const done    = item.status === 'done'
                  const isPast  = item.scheduled_date < today && !done
                  const isToday = item.scheduled_date === today
                  const pending = markDone.isPending && markDone.variables?.itemId === item.id

                  return (
                    <motion.button
                      key={item.id}
                      layout
                      onClick={() => {
                        if (done || pending) return
                        markDone.mutate({ itemId: item.id, topicId: item.topic_id })
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left"
                      style={{
                        background: done
                          ? 'rgba(16,185,129,0.06)'
                          : isToday
                            ? 'rgba(255,107,53,0.06)'
                            : isPast
                              ? 'rgba(239,68,68,0.04)'
                              : 'rgba(255,255,255,0.04)',
                        border: done
                          ? '1px solid rgba(16,185,129,0.15)'
                          : isToday
                            ? '1px solid rgba(255,107,53,0.2)'
                            : '1px solid rgba(255,255,255,0.05)',
                        opacity: pending ? 0.6 : 1,
                      }}
                      whileTap={{ scale: done ? 1 : 0.97 }}
                    >
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{
                          background: done ? '#10B981' : 'rgba(255,255,255,0.07)',
                          border:     done ? 'none'    : '1.5px solid rgba(255,255,255,0.12)',
                        }}
                      >
                        {done && <Check size={11} className="text-white" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p
                          className="text-sm font-medium text-white truncate"
                          style={{
                            color:          done ? 'rgba(255,255,255,0.35)' : 'white',
                            textDecoration: done ? 'line-through' : 'none',
                          }}
                        >
                          {item.topic.name}
                        </p>
                        <p className="text-[10px] mt-0.5 truncate" style={{ color: 'rgba(255,255,255,0.3)' }}>
                          {item.topic.subject.name} · {fmtMinutes(item.topic.est_minutes)} · {item.scheduled_date}
                        </p>
                      </div>
                      {!done && (
                        <p className="text-xs flex-shrink-0" style={{ color: '#FFB800' }}>+20 XP</p>
                      )}
                      {isPast && !done && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded flex-shrink-0"
                          style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444' }}>
                          overdue
                        </span>
                      )}
                    </motion.button>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}

      {/* Pagination */}
      {items.length === PAGE_SIZE && (
        <div className="px-5 pb-4 flex gap-3">
          <Button variant="ghost" onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0} className="flex-1 text-sm">
            ← Earlier
          </Button>
          <Button variant="ghost" onClick={() => setPage(p => p + 1)}
            disabled={pending < PAGE_SIZE} className="flex-1 text-sm">
            Later →
          </Button>
        </div>
      )}
    </div>
  )
}
