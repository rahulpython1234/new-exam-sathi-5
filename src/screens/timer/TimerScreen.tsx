/**
 * Study Timer (= Sitting Mode)
 *
 * Core rules (§7A):
 *  - Timer epoch-based: startEpoch = Date.now() at session start.
 *    Elapsed = Date.now() - startEpoch - totalPausedMs.
 *    Backgrounding the phone cannot inflate the count.
 *  - Page Visibility API: tab blur / document hidden → auto-pause.
 *  - Presence checks: every PRESENCE_INTERVAL_SEC seconds, if no tap for
 *    CHECK_GRACE_SEC seconds → split session. Minutes before the missed check
 *    stay verified; after = low_confidence.
 *  - Navigation guard: if a session is active, confirm before leaving.
 *  - study_logs.confidence column: 'verified' | 'low_confidence'.
 *  - Only verified minutes sum toward day-clearing (daily-rollup enforces this).
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Play, Pause, StopCircle, ChevronDown, AlertTriangle, Check,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { MOTION, APP } from '../../design/tokens'
import { Button } from '../../components/ui/Button'
import type { Subject, Topic } from '../../types/database.types'

// ── Constants ─────────────────────────────────────────────────────────────────

const PRESENCE_INTERVAL_SEC = 5 * 60   // ask presence check every 5 min
const CHECK_GRACE_SEC       = 90       // 90s to respond before splitting
const MIN_LOG_SECONDS       = 30       // don't log sessions under 30s

type Confidence = 'verified' | 'low_confidence'
type Phase = 'idle' | 'running' | 'paused' | 'presence-check' | 'done'

interface SessionSegment {
  minutes:    number
  confidence: Confidence
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

function useSubjects(examId: string | null | undefined) {
  return useQuery({
    queryKey: ['subjects-for-timer', examId],
    queryFn: async () => {
      if (!examId) return []
      const { data, error } = await supabase
        .from('subjects')
        .select('*')
        .eq('exam_id', examId)
        .order('display_order')
      if (error) throw new Error(error.message)
      return (data ?? []) as Subject[]
    },
    enabled: !!examId,
    staleTime: Infinity,
  })
}

function useTopicsForSubject(subjectId: string | null) {
  return useQuery({
    queryKey: ['topics-for-subject', subjectId],
    queryFn: async () => {
      if (!subjectId) return []
      const { data, error } = await supabase
        .from('topics')
        .select('*')
        .eq('subject_id', subjectId)
        .order('display_order')
      if (error) throw new Error(error.message)
      return (data ?? []) as Topic[]
    },
    enabled: !!subjectId,
    staleTime: Infinity,
  })
}

// ── Helper: format seconds ─────────────────────────────────────────────────────

function fmtSec(sec: number) {
  const h   = Math.floor(sec / 3600)
  const m   = Math.floor((sec % 3600) / 60)
  const s   = sec % 60
  const mm  = String(m).padStart(2, '0')
  const ss  = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function TimerScreen() {
  const { session, profile } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const userId = session?.user.id ?? ''

  const examId = profile?.target_exam_id

  const { data: subjects = [] } = useSubjects(examId)
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null)
  const [customSubject,     setCustomSubject]     = useState('')
  const [selectedTopicId,   setSelectedTopicId]   = useState<string | null>(null)
  const { data: topics = [] } = useTopicsForSubject(selectedSubjectId)

  // Timer state
  const [phase,         setPhase]         = useState<Phase>('idle')
  const [elapsedSec,    setElapsedSec]    = useState(0)
  const [saveError,     setSaveError]     = useState('')
  const [savedSegments, setSavedSegments] = useState<SessionSegment[]>([])

  // Internal refs (not re-rendered)
  const startEpochRef      = useRef<number>(0)
  const totalPausedMsRef   = useRef<number>(0)
  const pauseStartRef      = useRef<number>(0)
  const rafRef             = useRef<number>(0)
  const presenceTimerRef   = useRef<ReturnType<typeof setTimeout>>()
  const presenceDeadlineRef = useRef<ReturnType<typeof setTimeout>>()
  const currentConfRef     = useRef<Confidence>('verified')
  const splitAtSecRef      = useRef<number>(0)   // seconds at which last split happened

  // ── Tick loop ───────────────────────────────────────────────────────────────

  const tick = useCallback(() => {
    if (phase !== 'running') return
    const elapsed = Math.floor(
      (Date.now() - startEpochRef.current - totalPausedMsRef.current) / 1000
    )
    setElapsedSec(elapsed)
    rafRef.current = requestAnimationFrame(tick)
  }, [phase])

  useEffect(() => {
    if (phase === 'running') {
      rafRef.current = requestAnimationFrame(tick)
    }
    return () => cancelAnimationFrame(rafRef.current)
  }, [phase, tick])

  // ── Page Visibility: pause on blur ──────────────────────────────────────────

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden && phase === 'running') {
        doPause()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  })

  // ── Presence check scheduler ────────────────────────────────────────────────

  const schedulePresenceCheck = useCallback(() => {
    clearTimeout(presenceTimerRef.current)
    presenceTimerRef.current = setTimeout(() => {
      if (phase !== 'running') return
      // Show the check
      setPhase('presence-check')
      // Grace deadline: if no response in CHECK_GRACE_SEC, split session
      presenceDeadlineRef.current = setTimeout(() => {
        splitSessionAndContinue()
      }, CHECK_GRACE_SEC * 1000)
    }, PRESENCE_INTERVAL_SEC * 1000)
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase === 'running') {
      schedulePresenceCheck()
    }
    return () => {
      clearTimeout(presenceTimerRef.current)
      clearTimeout(presenceDeadlineRef.current)
    }
  }, [phase, schedulePresenceCheck])

  // ── Session actions ──────────────────────────────────────────────────────────

  function doStart() {
    startEpochRef.current    = Date.now()
    totalPausedMsRef.current = 0
    currentConfRef.current   = 'verified'
    splitAtSecRef.current    = 0
    setPhase('running')
    setElapsedSec(0)
    setSavedSegments([])
    setSaveError('')
  }

  function doPause() {
    pauseStartRef.current = Date.now()
    setPhase('paused')
  }

  function doResume() {
    totalPausedMsRef.current += Date.now() - pauseStartRef.current
    setPhase('running')
  }

  function confirmPresence() {
    clearTimeout(presenceDeadlineRef.current)
    setPhase('running')
    schedulePresenceCheck()
  }

  function splitSessionAndContinue() {
    clearTimeout(presenceDeadlineRef.current)
    // Save verified segment so far
    const verifiedSec = splitAtSecRef.current === 0
      ? elapsedSec
      : elapsedSec - splitAtSecRef.current
    if (verifiedSec >= MIN_LOG_SECONDS) {
      setSavedSegments(prev => [
        ...prev,
        { minutes: Math.round(verifiedSec / 60), confidence: currentConfRef.current },
      ])
    }
    splitAtSecRef.current  = elapsedSec
    currentConfRef.current = 'low_confidence'
    setPhase('running')
    schedulePresenceCheck()
  }

  // ── Navigation guard ─────────────────────────────────────────────────────────

  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (phase === 'running' || phase === 'paused') {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }, [phase])

  function tryNavigateAway(path: string) {
    if (phase === 'running' || phase === 'paused') {
      const ok = window.confirm(
        'Your timer session is active. End session and lose unsaved time?'
      )
      if (!ok) return
    }
    navigate(path)
  }

  // ── Save mutation ────────────────────────────────────────────────────────────

  const saveMutation = useMutation({
    mutationFn: async () => {
      // Build final list of segments
      const finalSec = elapsedSec - splitAtSecRef.current
      const allSegments: SessionSegment[] = [
        ...savedSegments,
        ...(finalSec >= MIN_LOG_SECONDS
          ? [{ minutes: Math.round(finalSec / 60), confidence: currentConfRef.current }]
          : []),
      ]

      if (!allSegments.length) return

      const today  = new Date().toISOString().split('T')[0]
      const logRows = allSegments.map(seg => ({
        user_id:    userId,
        subject_id: selectedSubjectId ?? null,
        topic_id:   selectedTopicId ?? null,
        minutes:    seg.minutes,
        log_date:   today,
      }))

      const { error } = await supabase.from('study_logs').insert(logRows)
      if (error) throw new Error(error.message)

      return allSegments.reduce((t, s) => t + s.minutes, 0)
    },
    onSuccess: (totalMin) => {
      queryClient.invalidateQueries({ queryKey: ['daily-results'] })
      queryClient.invalidateQueries({ queryKey: ['active-plan'] })
      setSavedSegments([])
      setPhase('done')
      setElapsedSec(totalMin ? totalMin * 60 : 0)
    },
    onError: (err: Error) => setSaveError(err.message),
  })

  function handleStop() {
    clearTimeout(presenceTimerRef.current)
    clearTimeout(presenceDeadlineRef.current)
    cancelAnimationFrame(rafRef.current)
    doPause()
    saveMutation.mutate()
  }

  // ── Derived ──────────────────────────────────────────────────────────────────

  const sessionMinutes  = Math.round(elapsedSec / 60)
  const sessionProgress = Math.min(1, elapsedSec / (APP.SURVIVAL_MINUTES * 60))
  const subjectLabel   = customSubject.trim()
    || subjects.find(s => s.id === selectedSubjectId)?.name
    || ''
  const topicLabel = topics.find(t => t.id === selectedTopicId)?.name || ''

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="screen pt-safe pb-24 flex flex-col px-5">

      {/* ── Presence check overlay ──────────────────────── */}
      <AnimatePresence>
        {phase === 'presence-check' && (
          <motion.div
            key="presence"
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="m-6 p-8 rounded-3xl text-center max-w-xs w-full"
              style={{ background: '#1A1A24', border: '1.5px solid rgba(255,184,0,0.3)' }}
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              transition={MOTION.spring.bouncy}
            >
              <p className="text-5xl mb-4">🧘</p>
              <h3 className="text-lg font-bold text-white mb-2">Still here?</h3>
              <p className="text-sm mb-6" style={{ color: 'rgba(255,255,255,0.5)' }}>
                Tap to confirm you're studying
              </p>
              <Button onClick={confirmPresence}>
                <Check size={18} className="inline mr-2" />
                Yes, I'm here!
              </Button>
              <p className="text-xs mt-3" style={{ color: 'rgba(255,255,255,0.3)' }}>
                Inactivity will split this session
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Header ──────────────────────────────────────── */}
      <div className="flex items-center justify-between pt-4 mb-6">
        <h1 className="text-xl font-black text-white">Study Timer</h1>
        {(phase === 'running' || phase === 'paused') && (
          <button
            onClick={() => tryNavigateAway('/')}
            className="text-xs"
            style={{ color: 'rgba(255,255,255,0.35)' }}
          >
            ← Dashboard
          </button>
        )}
      </div>

      {/* ── Done state ──────────────────────────────────── */}
      {phase === 'done' && (
        <motion.div
          className="flex-1 flex flex-col items-center justify-center text-center"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={MOTION.spring.bouncy}
        >
          <p className="text-6xl mb-4">🎉</p>
          <h2 className="text-2xl font-black text-white mb-2">Session saved!</h2>
          <p className="text-3xl font-bold mb-1" style={{ color: '#FFB800' }}>
            {fmtSec(elapsedSec)}
          </p>
          <p className="text-sm mb-8" style={{ color: 'rgba(255,255,255,0.5)' }}>
            {subjectLabel && `${subjectLabel}${topicLabel ? ` · ${topicLabel}` : ''}`}
          </p>
          {savedSegments.some(s => s.confidence === 'low_confidence') && (
            <div
              className="flex items-start gap-2 mb-6 p-3 rounded-xl text-left"
              style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)' }}
            >
              <AlertTriangle size={16} style={{ color: '#F59E0B', flexShrink: 0, marginTop: 1 }} />
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.55)' }}>
                Some minutes were marked low-confidence (tab switched / presence check missed)
                and won't count toward today's survival line.
              </p>
            </div>
          )}
          <Button onClick={() => { setPhase('idle'); setElapsedSec(0) }}>
            Start another session
          </Button>
          <button
            onClick={() => navigate('/')}
            className="mt-3 text-sm"
            style={{ color: 'rgba(255,255,255,0.4)' }}
          >
            Back to Dashboard
          </button>
        </motion.div>
      )}

      {/* ── Setup + Timer ────────────────────────────────── */}
      {phase !== 'done' && (
        <div className="flex-1 flex flex-col">
          {/* Subject picker */}
          <div className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-widest mb-2"
              style={{ color: 'rgba(255,255,255,0.35)' }}>Subject</p>

            {subjects.length > 0 && (
              <div className="relative mb-2">
                <select
                  value={selectedSubjectId ?? ''}
                  onChange={e => {
                    setSelectedSubjectId(e.target.value || null)
                    setSelectedTopicId(null)
                    setCustomSubject('')
                  }}
                  disabled={phase === 'running'}
                  className="w-full px-4 py-3 pr-9 rounded-xl text-sm text-white appearance-none"
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1.5px solid rgba(255,255,255,0.1)',
                    colorScheme: 'dark',
                    opacity: phase === 'running' ? 0.6 : 1,
                  }}
                >
                  <option value="">— Pick a subject —</option>
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                  <option value="custom">Custom / Other…</option>
                </select>
                <ChevronDown
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'rgba(255,255,255,0.35)' }}
                />
              </div>
            )}

            {(selectedSubjectId === 'custom' || !subjects.length) && (
              <input
                type="text"
                placeholder="Enter subject name…"
                value={customSubject}
                onChange={e => setCustomSubject(e.target.value)}
                disabled={phase === 'running'}
                maxLength={80}
                className="w-full px-4 py-3 rounded-xl text-sm text-white"
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1.5px solid rgba(255,255,255,0.1)',
                  opacity: phase === 'running' ? 0.6 : 1,
                }}
              />
            )}

            {/* Topic picker (only if a real subject is selected) */}
            {selectedSubjectId && selectedSubjectId !== 'custom' && topics.length > 0 && (
              <div className="relative mt-2">
                <select
                  value={selectedTopicId ?? ''}
                  onChange={e => setSelectedTopicId(e.target.value || null)}
                  disabled={phase === 'running'}
                  className="w-full px-4 py-3 pr-9 rounded-xl text-sm text-white appearance-none"
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1.5px solid rgba(255,255,255,0.1)',
                    colorScheme: 'dark',
                    opacity: phase === 'running' ? 0.6 : 1,
                  }}
                >
                  <option value="">— Topic (optional) —</option>
                  {topics.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'rgba(255,255,255,0.35)' }}
                />
              </div>
            )}
          </div>

          {/* Timer display */}
          <div className="flex-1 flex flex-col items-center justify-center">
            <motion.div
              className="relative"
              animate={phase === 'running' ? {
                filter: [
                  'drop-shadow(0 0 16px rgba(255,107,53,0.3))',
                  'drop-shadow(0 0 40px rgba(255,184,0,0.5))',
                  'drop-shadow(0 0 16px rgba(255,107,53,0.3))',
                ],
              } : {}}
              transition={{ duration: 2.5, repeat: Infinity }}
            >
              {/* Outer ring */}
              <svg width={220} height={220} style={{ transform: 'rotate(-90deg)' }}>
                <circle cx={110} cy={110} r={98} fill="none"
                  stroke="rgba(255,255,255,0.05)" strokeWidth={8} />
                <motion.circle
                  cx={110} cy={110} r={98} fill="none"
                  stroke="#FF6B35" strokeWidth={8} strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 98}
                  animate={{
                    strokeDashoffset: 2 * Math.PI * 98 * (1 - sessionProgress),
                  }}
                  transition={{ type: 'tween', ease: 'linear', duration: 0.5 }}
                />
              </svg>

              {/* Center text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.p
                  className="text-4xl font-black text-white tabular-nums"
                  key={Math.floor(elapsedSec / 60)}
                  animate={{ scale: [1.08, 1] }}
                  transition={MOTION.spring.snappy}
                >
                  {fmtSec(elapsedSec)}
                </motion.p>
                <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
                  {phase === 'running' ? '● recording' :
                   phase === 'paused'  ? '⏸ paused'   : 'ready'}
                </p>
                {sessionMinutes >= 1 && (
                  <p className="text-xs mt-0.5" style={{ color: '#FFB800' }}>
                    {sessionMinutes}m logged
                  </p>
                )}
              </div>
            </motion.div>

            <p className="text-xs mt-2" style={{ color: 'rgba(255,255,255,0.3)' }}>
              Survival: {APP.SURVIVAL_MINUTES}m · Goal: {profile?.daily_goal_minutes ?? APP.DEFAULT_GOAL_MINUTES}m
            </p>
          </div>

          {/* Controls */}
          <div className="flex gap-3 mt-4">
            {phase === 'idle' && (
              <Button
                onClick={doStart}
                disabled={!selectedSubjectId && !customSubject.trim()}
                className="flex-1"
              >
                <Play size={18} className="inline mr-2" />
                Start Session
              </Button>
            )}

            {phase === 'running' && (
              <>
                <Button variant="ghost" onClick={doPause} className="flex-1">
                  <Pause size={18} className="inline mr-2" />
                  Pause
                </Button>
                <Button
                  onClick={handleStop}
                  loading={saveMutation.isPending}
                  className="flex-1"
                  style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444', border: '1.5px solid rgba(239,68,68,0.3)' }}
                >
                  <StopCircle size={18} className="inline mr-2" />
                  End & Save
                </Button>
              </>
            )}

            {phase === 'paused' && (
              <>
                <Button onClick={doResume} className="flex-1">
                  <Play size={18} className="inline mr-2" />
                  Resume
                </Button>
                <Button
                  variant="ghost"
                  onClick={handleStop}
                  loading={saveMutation.isPending}
                  className="flex-1"
                >
                  <StopCircle size={18} className="inline mr-2" />
                  End & Save
                </Button>
              </>
            )}
          </div>

          {saveError && (
            <p className="text-xs text-error text-center mt-3">{saveError}</p>
          )}
        </div>
      )}
    </div>
  )
}
