import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { Flame, Target, Clock, TrendingUp, Check, ChevronRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useJourney } from '../../hooks/useJourney'
import { ProgressRing } from '../../components/ui/ProgressRing'
import { JourneyMap } from '../../components/JourneyMap'
import { Card } from '../../components/ui/Card'
import { MOTION, APP } from '../../design/tokens'
import { fmtMinutes } from '../../lib/journey'
import type { Topic } from '../../types/database.types'

// ── Types ─────────────────────────────────────────────────────────────────────

interface TodayTopicRow {
  id:            string   // plan_item id
  status:        'pending' | 'done' | 'skipped'
  topic_id:      string
  topic:         Pick<Topic, 'name' | 'est_minutes'>
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

function useTodayTopics(planId: string | null | undefined) {
  const today = new Date().toISOString().split('T')[0]
  return useQuery({
    queryKey: ['today-topics', planId, today],
    queryFn: async () => {
      if (!planId) return []
      const { data, error } = await supabase
        .from('plan_items')
        .select('id, status, topic_id, topic:topics(name, est_minutes)')
        .eq('plan_id', planId)
        .eq('scheduled_date', today)
        .order('id')
        .limit(20)
      if (error) throw new Error(error.message)
      // Foreign-key join: cast through unknown because the stub types don't
      // encode plan_items→topics relationship for the query builder.
      return (data ?? []) as unknown as TodayTopicRow[]
    },
    enabled: !!planId,
    staleTime: 30_000,
  })
}

function useMarkTopicDone() {
  const queryClient = useQueryClient()
  const { session } = useAuth()

  return useMutation({
    mutationFn: async ({
      itemId, topicId, planId,
    }: { itemId: string; topicId: string; planId: string }) => {
      const { error: itemErr } = await supabase
        .from('plan_items')
        .update({ status: 'done', completed_at: new Date().toISOString() })
        .eq('id', itemId)
      if (itemErr) throw new Error(itemErr.message)

      // Award XP: write a study_log entry for the topic
      const { error: logErr } = await supabase
        .from('study_logs')
        .insert({
          user_id:  session!.user.id,
          topic_id: topicId,
          minutes:  0,   // 0 minutes = topic checkbox, not timer time
          log_date: new Date().toISOString().split('T')[0],
        })
      if (logErr) throw new Error(logErr.message)

      // Update profile XP
      const { data: p } = await supabase
        .from('profiles')
        .select('xp')
        .eq('id', session!.user.id)
        .single()
      if (p) {
        await supabase
          .from('profiles')
          .update({ xp: p.xp + 20 })
          .eq('id', session!.user.id)
      }

      void planId
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['today-topics', vars.planId] })
      queryClient.invalidateQueries({ queryKey: ['active-plan'] })
    },
  })
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function FlameAvatar({ stage, streak }: { stage: { emoji: string; label: string }; streak: number }) {
  return (
    <div className="flex flex-col items-center">
      <motion.div
        className="text-6xl"
        animate={{
          scale:  [1, 1.08, 1],
          filter: [
            'drop-shadow(0 0 8px rgba(255,107,53,0.4))',
            'drop-shadow(0 0 28px rgba(255,184,0,0.8))',
            'drop-shadow(0 0 8px rgba(255,107,53,0.4))',
          ],
        }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        {stage.emoji}
      </motion.div>
      <p className="text-xs font-semibold mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
        {stage.label} · {streak}🔥
      </p>
    </div>
  )
}

function StatPill({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex-1 flex flex-col items-center py-2 px-1">
      <motion.p
        className="text-xl font-bold text-white"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        key={value}
        transition={MOTION.spring.snappy}
      >
        {value}
      </motion.p>
      <p className="text-[10px] mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{label}</p>
      {sub && (
        <p className="text-[9px] mt-0.5" style={{ color: 'rgba(255,255,255,0.25)' }}>{sub}</p>
      )}
    </div>
  )
}

interface TopicChecklistProps {
  items:   TodayTopicRow[]
  planId:  string
  loading: boolean
}
function TopicChecklist({ items, planId, loading }: TopicChecklistProps) {
  const markDone = useMarkTopicDone()

  if (loading) {
    return (
      <div className="flex flex-col gap-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-14 rounded-xl skeleton" />
        ))}
      </div>
    )
  }

  if (!items.length) {
    return (
      <div className="py-4 text-center">
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
          No topics scheduled for today 🎉
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {items.map(item => {
        const done    = item.status === 'done'
        const pending = markDone.isPending && markDone.variables?.itemId === item.id

        return (
          <motion.button
            key={item.id}
            layout
            onClick={() => {
              if (done || pending) return
              markDone.mutate({ itemId: item.id, topicId: item.topic_id, planId })
            }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all"
            style={{
              background: done ? 'rgba(16,185,129,0.08)' : 'rgba(255,255,255,0.05)',
              border:     done ? '1px solid rgba(16,185,129,0.2)' : '1px solid rgba(255,255,255,0.06)',
              opacity:    pending ? 0.6 : 1,
            }}
            whileTap={{ scale: done ? 1 : 0.97 }}
          >
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
              style={{
                background: done ? '#10B981' : 'rgba(255,255,255,0.08)',
                border:     done ? 'none' : '1.5px solid rgba(255,255,255,0.15)',
              }}
            >
              {done && <Check size={13} className="text-white" />}
            </div>
            <div className="flex-1 min-w-0">
              <p
                className="text-sm font-medium truncate"
                style={{
                  color:           done ? 'rgba(255,255,255,0.4)' : 'white',
                  textDecoration:  done ? 'line-through' : 'none',
                }}
              >
                {item.topic.name}
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>
                ~{fmtMinutes(item.topic.est_minutes)}
              </p>
            </div>
            {!done && (
              <p className="text-xs flex-shrink-0" style={{ color: '#FFB800' }}>+20 XP</p>
            )}
          </motion.button>
        )
      })}
    </div>
  )
}

// ── Main Dashboard ──────────────────────────────────────────────────────────────

export function DashboardScreen() {
  const { profile } = useAuth()
  const { journey, plan, isLoading, error } = useJourney()
  const { data: todayTopics = [], isLoading: topicsLoading } = useTodayTopics(plan?.id)

  const [showFullMap, setShowFullMap] = useState(false)

  if (isLoading) {
    return (
      <div className="screen pt-safe px-4 flex flex-col gap-4 pb-24">
        {[...Array(4)].map((_, i) => <div key={i} className="h-32 rounded-2xl skeleton" />)}
      </div>
    )
  }

  if (error) {
    return (
      <div className="screen pt-safe px-4 flex items-center justify-center">
        <p className="text-error text-sm text-center">{error}</p>
      </div>
    )
  }

  if (!journey || !plan) {
    return (
      <div className="screen pt-safe px-4 flex items-center justify-center">
        <p className="text-sm text-center" style={{ color: 'rgba(255,255,255,0.4)' }}>
          No active plan. Complete onboarding to begin your journey.
        </p>
      </div>
    )
  }

  const survivalProgress = Math.min(1, journey.todayMinutes / APP.SURVIVAL_MINUTES)
  const goalProgress     = Math.min(1, journey.todayMinutes / (profile?.daily_goal_minutes ?? APP.DEFAULT_GOAL_MINUTES))

  // Pace status
  const paceStatus =
    journey.behindByNodes > 5 ? 'behind' :
    journey.behindByNodes < 0 ? 'ahead'  : 'on-track'

  const paceColor =
    paceStatus === 'behind' ? '#EF4444' :
    paceStatus === 'ahead'  ? '#10B981' : '#FFB800'

  const doneCount = todayTopics.filter(t => t.status === 'done').length

  return (
    <div className="screen pt-safe px-0 pb-24 overflow-y-auto scrollbar-hide">
      {/* ── Header ────────────────────────────────────────── */}
      <div
        className="px-5 pt-6 pb-4"
        style={{
          background: 'linear-gradient(180deg, rgba(255,107,53,0.06) 0%, transparent 100%)',
        }}
      >
        <p className="text-sm font-medium mb-0.5" style={{ color: 'rgba(255,255,255,0.5)' }}>
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},
        </p>
        <h1 className="text-2xl font-black text-white">
          {profile?.full_name ?? 'Aspirant'} 👋
        </h1>
      </div>

      {/* ── Flame + Progress Rings ────────────────────────── */}
      <div className="px-5 py-4 flex items-center gap-5">
        <FlameAvatar stage={journey.flameStage} streak={journey.survivalStreak} />

        {/* Nested rings: outer = goal, inner = survival */}
        <div className="relative">
          <ProgressRing
            radius={52} stroke={6}
            progress={goalProgress}
            color="#FFB800"
            trackColor="rgba(255,184,0,0.1)"
          >
            <ProgressRing
              radius={38} stroke={6}
              progress={survivalProgress}
              color="#FF6B35"
              trackColor="rgba(255,107,53,0.08)"
            >
              <div className="text-center">
                <p className="text-lg font-black text-white leading-none">
                  {fmtMinutes(journey.todayMinutes)}
                </p>
                <p className="text-[9px] mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>today</p>
              </div>
            </ProgressRing>
          </ProgressRing>

          {/* Goal/survival labels outside */}
          <p className="absolute -bottom-5 left-0 right-0 text-center text-[9px]"
            style={{ color: 'rgba(255,255,255,0.3)' }}>
            {journey.todayCleared ? '✓ Survival hit' : `${fmtMinutes(APP.SURVIVAL_MINUTES)} survival`}
          </p>
        </div>

        {/* Day status badge */}
        <div className="flex-1 flex flex-col gap-2">
          {journey.todayCleared ? (
            <div
              className="px-3 py-2 rounded-xl text-center"
              style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}
            >
              <p className="text-xs font-bold" style={{ color: '#10B981' }}>
                {journey.todayPerfect ? '⚡ Perfect day!' : '✓ Day cleared'}
              </p>
            </div>
          ) : (
            <div
              className="px-3 py-2 rounded-xl text-center"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.45)' }}>
                {fmtMinutes(APP.SURVIVAL_MINUTES - journey.todayMinutes)} more to survive
              </p>
            </div>
          )}
          <div className="px-3 py-1.5 rounded-xl text-center"
            style={{ background: 'rgba(255,255,255,0.04)' }}>
            <p className="text-xs font-bold" style={{ color: '#8B5CF6' }}>
              Lv.{journey.level} · {journey.xp.toLocaleString()} XP
            </p>
            {journey.rankNextXP > 0 && (
              <p className="text-[9px] mt-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>
                {journey.rankNextXP} XP to next rank
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── Journey Stats Row ─────────────────────────────── */}
      <div className="mx-5 mb-5 rounded-2xl overflow-hidden"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex divide-x" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          <StatPill label="Nodes"   value={`${journey.nodesEarned}/${journey.totalNodes}`} />
          <StatPill label="Streak"  value={`${journey.survivalStreak}🔥`} sub={`best ${journey.longestStreak}`} />
          <StatPill label="Days left" value={String(journey.daysRemaining)} />
          <StatPill label="Rank"    value={journey.rankId.charAt(0).toUpperCase() + journey.rankId.slice(1)} />
        </div>

        {/* Pace indicator */}
        <div
          className="flex items-center justify-center gap-2 py-2 border-t"
          style={{ borderColor: 'rgba(255,255,255,0.06)' }}
        >
          <TrendingUp size={13} style={{ color: paceColor }} />
          <p className="text-xs" style={{ color: paceColor }}>
            {paceStatus === 'behind'
              ? `${journey.behindByNodes} nodes behind pace`
              : paceStatus === 'ahead'
                ? `${Math.abs(journey.behindByNodes)} nodes ahead of pace`
                : 'On pace 👍'}
          </p>
        </div>
      </div>

      {/* ── Journey Map ───────────────────────────────────── */}
      <div className="mx-5 mb-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Target size={15} style={{ color: '#FF6B35' }} />
            Journey to Exam
          </h2>
          <button
            onClick={() => setShowFullMap(v => !v)}
            className="text-xs"
            style={{ color: 'rgba(255,255,255,0.35)' }}
          >
            {showFullMap ? 'Collapse' : 'Expand'}
          </button>
        </div>

        <div
          className="rounded-2xl overflow-hidden py-3"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          <AnimatePresence>
            {showFullMap ? (
              <motion.div
                key="full"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={MOTION.spring.gentle}
              >
                <JourneyMap
                  totalNodes={journey.totalNodes}
                  nodesEarned={journey.nodesEarned}
                  paceMarker={journey.paceMarker}
                />
              </motion.div>
            ) : (
              <motion.div
                key="mini"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <JourneyMap
                  totalNodes={Math.min(journey.totalNodes, 20)}
                  nodesEarned={journey.nodesEarned}
                  paceMarker={journey.paceMarker}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Today's Topics ────────────────────────────────── */}
      <div className="mx-5 mb-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Clock size={15} style={{ color: '#FF6B35' }} />
            Today's Topics
            {todayTopics.length > 0 && (
              <span
                className="text-xs px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(255,107,53,0.15)', color: '#FF6B35' }}
              >
                {doneCount}/{todayTopics.length}
              </span>
            )}
          </h2>
        </div>

        {plan && (
          <TopicChecklist
            items={todayTopics}
            planId={plan.id}
            loading={topicsLoading}
          />
        )}
      </div>

      {/* ── Quick Nav Cards ───────────────────────────────── */}
      <div className="mx-5 mb-5 grid grid-cols-2 gap-3">
        <Card
          className="cursor-pointer"
          onClick={() => {/* navigate to timer — wired in P6 */}}
        >
          <div className="flex items-center gap-3">
            <div className="text-2xl">⏱️</div>
            <div>
              <p className="text-sm font-bold text-white">Study Timer</p>
              <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.4)' }}>Start a session</p>
            </div>
          </div>
        </Card>
        <Card
          className="cursor-pointer"
          onClick={() => {/* navigate to plan — wired in P7 */}}
        >
          <div className="flex items-center gap-3">
            <div className="text-2xl">📋</div>
            <div>
              <p className="text-sm font-bold text-white">My Plan</p>
              <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.4)' }}>View all topics</p>
            </div>
          </div>
        </Card>
      </div>

      {/* ── Streak card ───────────────────────────────────── */}
      {journey.survivalStreak > 0 && (
        <Card glow="orange" className="mx-5 mb-5">
          <div className="flex items-center gap-4">
            <Flame size={28} style={{ color: '#FF6B35' }} />
            <div>
              <p className="text-sm font-bold text-white">
                {journey.survivalStreak}-day streak!
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.45)' }}>
                {journey.survivalStreak >= 7
                  ? "You're on fire — keep going 🔥"
                  : "Study today to keep it going"}
              </p>
            </div>
            <ChevronRight size={18} className="ml-auto" style={{ color: 'rgba(255,255,255,0.3)' }} />
          </div>
        </Card>
      )}
    </div>
  )
}
