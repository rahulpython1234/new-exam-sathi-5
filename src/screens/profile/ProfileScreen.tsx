import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Edit2, Save, X, LogOut, Bell, BellOff } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { MOTION, RANK_TIERS, getRankForXP, APP } from '../../design/tokens'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import type { Badge, UserBadge } from '../../types/database.types'

// ── Types ────────────────────────────────────────────────────────────────────

interface UserBadgeWithBadge extends UserBadge {
  badge: Badge
}

// ── Hooks ────────────────────────────────────────────────────────────────────

function useUserBadges(userId: string) {
  return useQuery({
    queryKey: ['user-badges', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_badges')
        .select('*, badge:badges(*)')
        .eq('user_id', userId)
        .order('earned_at', { ascending: false })
        .limit(50)
      if (error) throw new Error(error.message)
      return (data ?? []) as unknown as UserBadgeWithBadge[]
    },
    enabled: !!userId,
    staleTime: 60_000,
  })
}

function minToLabel(m: number) {
  const h   = Math.floor(m / 60)
  const min = m % 60
  if (!h) return `${min}m`
  if (!min) return `${h}h`
  return `${h}h ${min}m`
}

// ── Main Component ────────────────────────────────────────────────────────────

export function ProfileScreen() {
  const { profile, signOut, refreshProfile, session } = useAuth()
  const queryClient = useQueryClient()
  const userId = session?.user.id ?? ''

  const { data: userBadges = [] } = useUserBadges(userId)

  const [editingName,  setEditingName]  = useState(false)
  const [editingGoal,  setEditingGoal]  = useState(false)
  const [nameVal,      setNameVal]      = useState(profile?.full_name ?? '')
  const [goalVal,      setGoalVal]      = useState(profile?.daily_goal_minutes ?? APP.DEFAULT_GOAL_MINUTES)
  const [saveError,    setSaveError]    = useState('')
  const [notifEnabled, setNotifEnabled] = useState(false)

  const saveMutation = useMutation({
    mutationFn: async (updates: { full_name?: string; daily_goal_minutes?: number }) => {
      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
      if (error) throw new Error(error.message)
    },
    onSuccess: async () => {
      await refreshProfile()
      queryClient.invalidateQueries({ queryKey: ['active-plan'] })
      setEditingName(false)
      setEditingGoal(false)
      setSaveError('')
    },
    onError: (e: Error) => setSaveError(e.message),
  })

  const rank = profile ? getRankForXP(profile.xp) : RANK_TIERS[0]

  // XP progress toward next rank
  const tierIdx = RANK_TIERS.findIndex(t => t.id === rank.id)
  const nextTier = RANK_TIERS[tierIdx + 1]
  const xpProgress = nextTier
    ? (profile!.xp - rank.minXP) / (nextTier.minXP - rank.minXP)
    : 1

  const toggleNotifications = async () => {
    if (!('Notification' in window)) return
    if (Notification.permission === 'denied') return

    if (Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') return
    }
    setNotifEnabled(v => !v)
  }

  if (!profile) {
    return (
      <div className="screen pt-safe flex items-center justify-center">
        <div className="h-8 w-8 rounded-full skeleton" />
      </div>
    )
  }

  return (
    <div className="screen pt-safe pb-24 overflow-y-auto scrollbar-hide px-5">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="pt-6 pb-5 flex items-start justify-between">
        <div>
          {editingName ? (
            <div className="flex items-center gap-2">
              <Input
                label=""
                value={nameVal}
                onChange={e => setNameVal(e.target.value)}
                maxLength={40}
                autoFocus
                placeholder="Your name"
                className="text-xl font-black"
              />
              <button onClick={() => saveMutation.mutate({ full_name: nameVal.trim() })}
                className="p-2 rounded-lg" style={{ color: '#10B981' }}>
                <Save size={18} />
              </button>
              <button onClick={() => { setEditingName(false); setNameVal(profile.full_name ?? '') }}
                className="p-2 rounded-lg" style={{ color: 'rgba(255,255,255,0.4)' }}>
                <X size={18} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-white">{profile.full_name}</h1>
              <button onClick={() => setEditingName(true)}
                className="p-1.5 rounded-lg" style={{ color: 'rgba(255,255,255,0.3)' }}>
                <Edit2 size={15} />
              </button>
            </div>
          )}
          <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
            {session?.user.email}
          </p>
        </div>

        <button
          onClick={signOut}
          className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl"
          style={{ background: 'rgba(239,68,68,0.1)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)' }}
        >
          <LogOut size={14} />
          Sign out
        </button>
      </div>

      {saveError && (
        <p className="mb-4 text-xs text-error">{saveError}</p>
      )}

      {/* ── Rank + XP ─────────────────────────────────────── */}
      <Card glow="violet" className="mb-4">
        <div className="flex items-center gap-4 mb-3">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-2xl"
            style={{ background: `${rank.glow}`, border: `2px solid ${rank.color}` }}
          >
            {rank.id === 'novice'  ? '🌱' :
             rank.id === 'adept'   ? '⚡' :
             rank.id === 'warrior' ? '🔥' : '👑'}
          </div>
          <div>
            <p className="text-lg font-black" style={{ color: rank.color }}>{rank.label}</p>
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
              Level {profile.current_level} · {profile.xp.toLocaleString()} XP
            </p>
          </div>
        </div>

        {nextTier && (
          <div>
            <div className="flex justify-between mb-1">
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>To {nextTier.label}</p>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
                {(nextTier.minXP - profile.xp).toLocaleString()} XP left
              </p>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden"
              style={{ background: 'rgba(255,255,255,0.07)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: rank.color }}
                animate={{ width: `${xpProgress * 100}%` }}
                transition={MOTION.spring.gentle}
              />
            </div>
          </div>
        )}
      </Card>

      {/* ── Stats ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {[
          { label: 'Current streak',  value: `${profile.current_streak}🔥` },
          { label: 'Longest streak',  value: `${profile.longest_streak}🏅` },
          { label: 'Subscription',    value: profile.subscription_status },
          { label: 'Trial started',   value: profile.trial_started_at
              ? new Date(profile.trial_started_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
              : '—' },
        ].map(s => (
          <div key={s.label} className="p-3 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <p className="text-lg font-bold text-white">{s.value}</p>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── Daily goal ────────────────────────────────────── */}
      <div className="mb-4 p-4 rounded-2xl"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-sm font-semibold text-white">Daily study goal</p>
            <p className="text-xl font-black mt-0.5" style={{ color: '#FFB800' }}>
              {minToLabel(editingGoal ? goalVal : profile.daily_goal_minutes)}
            </p>
          </div>
          {editingGoal ? (
            <div className="flex gap-2">
              <button onClick={() => saveMutation.mutate({ daily_goal_minutes: goalVal })}
                className="p-2 rounded-lg" style={{ color: '#10B981' }}>
                <Save size={16} />
              </button>
              <button onClick={() => { setEditingGoal(false); setGoalVal(profile.daily_goal_minutes) }}
                className="p-2 rounded-lg" style={{ color: 'rgba(255,255,255,0.4)' }}>
                <X size={16} />
              </button>
            </div>
          ) : (
            <button onClick={() => setEditingGoal(true)}
              className="p-2 rounded-lg" style={{ color: 'rgba(255,255,255,0.3)' }}>
              <Edit2 size={15} />
            </button>
          )}
        </div>

        {editingGoal && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
            <input
              type="range"
              min={30} max={480} step={30}
              value={goalVal}
              onChange={e => setGoalVal(Number(e.target.value))}
              className="w-full"
              style={{ accentColor: '#FFB800' }}
            />
            <div className="flex justify-between text-[10px] mt-1"
              style={{ color: 'rgba(255,255,255,0.3)' }}>
              <span>30m</span><span>8h</span>
            </div>
          </motion.div>
        )}
      </div>

      {/* ── Notification toggle ───────────────────────────── */}
      <div className="mb-4 p-4 rounded-2xl flex items-center justify-between"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <div>
          <p className="text-sm font-semibold text-white">Study reminders</p>
          <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>
            Daily nudge at your scheduled time
          </p>
        </div>
        <button
          onClick={toggleNotifications}
          className="p-2 rounded-xl"
          style={{
            background: notifEnabled ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.06)',
            color:      notifEnabled ? '#10B981' : 'rgba(255,255,255,0.4)',
            border:     notifEnabled ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {notifEnabled ? <Bell size={18} /> : <BellOff size={18} />}
        </button>
      </div>

      {/* ── Badges ───────────────────────────────────────── */}
      {userBadges.length > 0 && (
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-white mb-3">Badges earned</h2>
          <div className="grid grid-cols-3 gap-3">
            {userBadges.map(ub => (
              <motion.div
                key={ub.id}
                className="flex flex-col items-center p-3 rounded-2xl"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
                whileTap={{ scale: 0.96 }}
              >
                <span className="text-3xl mb-1">{ub.badge.icon}</span>
                <p className="text-[10px] font-semibold text-white text-center">{ub.badge.name}</p>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Upgrade prompt if trial/expired */}
      {(profile.subscription_status === 'trial' || profile.subscription_status === 'expired') && (
        <div
          className="mb-4 p-4 rounded-2xl text-center"
          style={{ background: 'rgba(139,92,246,0.1)', border: '1.5px solid rgba(139,92,246,0.25)' }}
        >
          <p className="text-sm font-bold mb-1" style={{ color: '#8B5CF6' }}>
            {profile.subscription_status === 'expired' ? 'Trial ended' : 'Enjoying the trial?'}
          </p>
          <p className="text-xs mb-3" style={{ color: 'rgba(255,255,255,0.5)' }}>
            Unlock full access for ₹199/month
          </p>
          <Button>
            Upgrade — ₹199/mo
          </Button>
        </div>
      )}
    </div>
  )
}
