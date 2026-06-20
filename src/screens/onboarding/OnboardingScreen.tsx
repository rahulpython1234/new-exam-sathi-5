import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, ChevronLeft, AlertTriangle, Check, Target } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { buildPlan, type PlannerResult } from '../../lib/planner'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { MOTION, APP } from '../../design/tokens'
import type { Exam, Subject, Topic } from '../../types/database.types'

// ── Types ─────────────────────────────────────────────────────────────────────

interface TopicRow extends Topic { subject: Subject }

type Step = 'name' | 'exam' | 'goal' | 'preview'

const STEP_ORDER: Step[] = ['name', 'exam', 'goal', 'preview']

const EXAM_CATEGORIES = ['UPSC', 'SSC', 'NEET', 'STATE', 'OTHER'] as const

// ── Helpers ──────────────────────────────────────────────────────────────────

function todayISO() {
  return new Date().toISOString().split('T')[0]
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

function minToLabel(m: number) {
  const h = Math.floor(m / 60)
  const min = m % 60
  if (!h) return `${min}m`
  if (!min) return `${h}h`
  return `${h}h ${min}m`
}

// ── Hooks ────────────────────────────────────────────────────────────────────

function useExams() {
  return useQuery({
    queryKey: ['exams'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exams')
        .select('*')
        .eq('is_active', true)
        .order('category')
        .order('name')
      if (error) throw new Error(error.message)
      return data as Exam[]
    },
    staleTime: Infinity,
  })
}

function useTopicsForExam(examId: string | null) {
  return useQuery({
    queryKey: ['topics-for-plan', examId],
    queryFn: async () => {
      if (!examId) return []
      const { data, error } = await supabase
        .from('topics')
        .select('*, subject:subjects(*)')
        .eq('subjects.exam_id', examId)
        .order('display_order')
      if (error) throw new Error(error.message)
      return (data ?? []) as TopicRow[]
    },
    enabled: !!examId,
    staleTime: Infinity,
  })
}

// ── Sub-components ────────────────────────────────────────────────────────────

interface StepNameProps {
  value: string
  onChange: (v: string) => void
  onNext: () => void
  error: string
}
function StepName({ value, onChange, onNext, error }: StepNameProps) {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="text-4xl mb-3">👋</p>
        <h2 className="text-2xl font-bold text-white mb-1">What should we call you?</h2>
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
          This appears on your flame leaderboard.
        </p>
      </div>
      <Input
        label="Your name"
        placeholder="e.g. Arjun"
        value={value}
        onChange={e => onChange(e.target.value)}
        autoFocus
        maxLength={40}
        error={error}
      />
      <Button onClick={onNext} disabled={!value.trim()}>
        Continue <ChevronRight size={18} className="inline ml-1" />
      </Button>
    </div>
  )
}

interface StepExamProps {
  exams:    Exam[]
  selected: string | null
  onSelect: (id: string) => void
  onNext:   () => void
  onBack:   () => void
}
function StepExam({ exams, selected, onSelect, onNext, onBack }: StepExamProps) {
  const grouped = EXAM_CATEGORIES.reduce<Partial<Record<string, Exam[]>>>((acc, cat) => {
    const list = exams.filter(e => e.category === cat)
    if (list.length) acc[cat] = list
    return acc
  }, {})

  const categoryLabel: Record<string, string> = {
    UPSC: 'UPSC', SSC: 'SSC', NEET: 'NEET', STATE: 'State PCS', OTHER: 'Others',
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-4xl mb-3">🎯</p>
        <h2 className="text-2xl font-bold text-white mb-1">Which exam are you targeting?</h2>
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
          Your plan and syllabus will be built from this.
        </p>
      </div>

      <div className="flex flex-col gap-5 max-h-[55vh] overflow-y-auto pr-1 scrollbar-hide">
        {Object.entries(grouped).map(([cat, list]) => (
          <div key={cat}>
            <p className="text-xs font-semibold tracking-widest uppercase mb-2"
              style={{ color: 'rgba(255,255,255,0.35)' }}>
              {categoryLabel[cat] ?? cat}
            </p>
            <div className="flex flex-col gap-2">
              {list!.map(exam => (
                <button
                  key={exam.id}
                  onClick={() => onSelect(exam.id)}
                  className="w-full text-left px-4 py-3 rounded-xl transition-all"
                  style={{
                    background:  selected === exam.id ? 'rgba(255,107,53,0.15)' : 'rgba(255,255,255,0.05)',
                    border:      selected === exam.id ? '1.5px solid #FF6B35' : '1.5px solid rgba(255,255,255,0.08)',
                    color:       '#fff',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm">{exam.name}</p>
                      {exam.exam_date && (
                        <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>
                          {formatDate(exam.exam_date)}
                        </p>
                      )}
                    </div>
                    {selected === exam.id && (
                      <Check size={18} style={{ color: '#FF6B35', flexShrink: 0 }} />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <Button variant="ghost" onClick={onBack} className="w-12 flex-shrink-0">
          <ChevronLeft size={18} />
        </Button>
        <Button onClick={onNext} disabled={!selected} className="flex-1">
          Continue <ChevronRight size={18} className="inline ml-1" />
        </Button>
      </div>
    </div>
  )
}

interface StepGoalProps {
  goalMinutes:  number
  targetDate:   string
  onGoalChange: (m: number) => void
  onDateChange: (d: string) => void
  onNext:       () => void
  onBack:       () => void
  error:        string
}
function StepGoal({
  goalMinutes, targetDate,
  onGoalChange, onDateChange,
  onNext, onBack, error,
}: StepGoalProps) {
  const minDate = new Date()
  minDate.setDate(minDate.getDate() + 7)
  const minDateStr = minDate.toISOString().split('T')[0]

  const sliderMarks = [30, 60, 120, 180, 240, 360, 480]

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="text-4xl mb-3">⏱️</p>
        <h2 className="text-2xl font-bold text-white mb-1">Set your study goal</h2>
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
          This shapes your daily plan. You can adjust it anytime.
        </p>
      </div>

      <div>
        <div className="flex items-baseline justify-between mb-3">
          <p className="text-sm font-medium text-white">Daily study goal</p>
          <p className="text-2xl font-bold" style={{ color: '#FFB800' }}>
            {minToLabel(goalMinutes)}
          </p>
        </div>

        <input
          type="range"
          min={30}
          max={480}
          step={30}
          value={goalMinutes}
          onChange={e => onGoalChange(Number(e.target.value))}
          className="w-full accent-flame-amber"
          style={{ accentColor: '#FFB800' }}
        />

        <div className="flex justify-between mt-1">
          {sliderMarks.map(m => (
            <span key={m} className="text-[10px]" style={{ color: 'rgba(255,255,255,0.25)' }}>
              {minToLabel(m)}
            </span>
          ))}
        </div>

        <p className="mt-3 text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
          Survival line (minimum to keep streak): {minToLabel(APP.SURVIVAL_MINUTES)}
        </p>
      </div>

      <div>
        <p className="text-sm font-medium text-white mb-2">Target exam date</p>
        <input
          type="date"
          value={targetDate}
          min={minDateStr}
          onChange={e => onDateChange(e.target.value)}
          className="w-full px-4 py-3 rounded-xl text-white text-sm"
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: '1.5px solid rgba(255,255,255,0.12)',
            colorScheme: 'dark',
          }}
        />
        {error && (
          <p className="mt-2 text-xs text-error">{error}</p>
        )}
      </div>

      <div className="flex gap-3">
        <Button variant="ghost" onClick={onBack} className="w-12 flex-shrink-0">
          <ChevronLeft size={18} />
        </Button>
        <Button onClick={onNext} disabled={!targetDate} className="flex-1">
          Preview plan <ChevronRight size={18} className="inline ml-1" />
        </Button>
      </div>
    </div>
  )
}

interface StepPreviewProps {
  result:    PlannerResult
  examName:  string
  goal:      number
  target:    string
  onConfirm: () => void
  onBack:    () => void
  loading:   boolean
  error:     string
}
function StepPreview({
  result, examName, goal, target,
  onConfirm, onBack, loading, error,
}: StepPreviewProps) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Target size={32} className="mb-3" style={{ color: '#FF6B35' }} />
        <h2 className="text-2xl font-bold text-white mb-1">Your plan is ready</h2>
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
          {examName} · {minToLabel(goal)}/day · ends {formatDate(target)}
        </p>
      </div>

      {/* Fit warning */}
      {result.fitWarning && (
        <div
          className="flex gap-3 p-4 rounded-xl"
          style={{ background: 'rgba(251,191,36,0.1)', border: '1.5px solid rgba(251,191,36,0.25)' }}
        >
          <AlertTriangle size={20} style={{ color: '#FBBF24', flexShrink: 0 }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: '#FBBF24' }}>
              Syllabus is tight — only {result.coveragePct}% fits
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.5)' }}>
              You'd need {minToLabel(result.fitWarning.requiredMinPerDay)}/day to cover everything.
              The plan schedules the highest-priority topics first.
            </p>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'Total days',   value: String(result.totalNodes) },
          { label: 'Buffer days',  value: String(result.bufferDays) },
          { label: 'Topics scheduled', value: String(result.slots.length) },
          { label: 'Syllabus covered', value: `${result.coveragePct}%` },
        ].map(s => (
          <div
            key={s.label}
            className="p-3 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <p className="text-xl font-bold text-white">{s.value}</p>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.45)' }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* First 5 days preview */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-2"
          style={{ color: 'rgba(255,255,255,0.35)' }}>
          First 5 days
        </p>
        <div className="flex flex-col gap-1.5">
          {result.slots
            .filter((s, _i, arr) => {
              const dates = [...new Set(arr.map(x => x.scheduledDate))]
              return dates.indexOf(s.scheduledDate) < 5
            })
            .slice(0, 8)
            .map((slot) => (
              <div key={slot.topicId} className="flex items-center gap-3 py-1.5 px-3 rounded-lg"
                style={{ background: 'rgba(255,255,255,0.04)' }}>
                <p className="text-xs w-[84px] flex-shrink-0" style={{ color: 'rgba(255,255,255,0.4)' }}>
                  {formatDate(slot.scheduledDate)}
                </p>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{slot.topicName}</p>
                  <p className="text-xs truncate" style={{ color: 'rgba(255,255,255,0.35)' }}>
                    {slot.subjectName} · {minToLabel(slot.estMinutes)}
                  </p>
                </div>
              </div>
            ))}
        </div>
      </div>

      {error && <p className="text-xs text-error">{error}</p>}

      <div className="flex gap-3">
        <Button variant="ghost" onClick={onBack} disabled={loading} className="w-12 flex-shrink-0">
          <ChevronLeft size={18} />
        </Button>
        <Button onClick={onConfirm} loading={loading} className="flex-1">
          Let's go 🔥
        </Button>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

export function OnboardingScreen() {
  const { session, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const userId = session?.user.id ?? ''

  const [step,        setStep]        = useState<Step>('name')
  const [name,        setName]        = useState(session?.user.user_metadata?.['full_name'] ?? '')
  const [selectedExam, setSelectedExam] = useState<string | null>(null)
  const [goalMinutes, setGoalMinutes] = useState<number>(APP.DEFAULT_GOAL_MINUTES)
  const [targetDate,  setTargetDate]  = useState('')
  const [planResult,  setPlanResult]  = useState<PlannerResult | null>(null)
  const [fieldError,  setFieldError]  = useState('')
  const [saveError,   setSaveError]   = useState('')

  const { data: exams = [] }   = useExams()
  const { data: topics = [] }  = useTopicsForExam(selectedExam)
  const selectedExamObj = exams.find(e => e.id === selectedExam)

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!planResult || !selectedExam) throw new Error('Plan not ready')

      const today = todayISO()

      // 1. Update profile
      const { error: profileErr } = await supabase
        .from('profiles')
        .update({
          full_name:          name.trim(),
          target_exam_id:     selectedExam,
          daily_goal_minutes: goalMinutes,
        })
        .eq('id', userId)
      if (profileErr) throw new Error(profileErr.message)

      // 2. Archive any existing active plan for this user
      await supabase
        .from('plans')
        .update({ status: 'archived' })
        .eq('user_id', userId)
        .eq('status', 'active')

      // 3. Insert plan
      const { data: planRow, error: planErr } = await supabase
        .from('plans')
        .insert({
          user_id:     userId,
          exam_id:     selectedExam,
          start_date:  today,
          target_date: targetDate,
          total_nodes: planResult.totalNodes,
          status:      'active',
        })
        .select('id')
        .single()
      if (planErr || !planRow) throw new Error(planErr?.message ?? 'Plan insert failed')

      // 4. Bulk insert plan_items in chunks of 500
      const CHUNK = 500
      for (let i = 0; i < planResult.slots.length; i += CHUNK) {
        const chunk = planResult.slots.slice(i, i + CHUNK)
        const { error: itemsErr } = await supabase
          .from('plan_items')
          .insert(
            chunk.map(s => ({
              plan_id:        planRow.id,
              topic_id:       s.topicId,
              scheduled_date: s.scheduledDate,
              status:         'pending' as const,
            }))
          )
        if (itemsErr) throw new Error(itemsErr.message)
      }
    },
    onSuccess: async () => {
      await refreshProfile()
      navigate('/', { replace: true })
    },
    onError: (err: Error) => {
      setSaveError(err.message)
    },
  })

  const goForward = () => {
    const idx = STEP_ORDER.indexOf(step)
    setFieldError('')
    setStep(STEP_ORDER[idx + 1])
  }

  const goBack = () => {
    const idx = STEP_ORDER.indexOf(step)
    setFieldError('')
    setStep(STEP_ORDER[Math.max(0, idx - 1)])
  }

  const handleNameNext = () => {
    if (!name.trim()) { setFieldError('Please enter your name'); return }
    goForward()
  }

  const handleExamNext = () => {
    if (!selectedExam) { setFieldError('Please select an exam'); return }
    goForward()
  }

  const handleGoalNext = () => {
    if (!targetDate) { setFieldError('Please choose a target date'); return }
    if (new Date(targetDate) < new Date(todayISO())) {
      setFieldError('Target date must be in the future'); return
    }

    const today = todayISO()
    const result = buildPlan(topics, today, targetDate, goalMinutes)
    setPlanResult(result)
    goForward()
  }

  const progress = ((STEP_ORDER.indexOf(step) + 1) / STEP_ORDER.length) * 100

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Progress bar */}
      <div className="h-1 w-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <motion.div
          className="h-full"
          style={{ background: 'linear-gradient(90deg, #FF6B35, #FFB800)' }}
          animate={{ width: `${progress}%` }}
          transition={MOTION.spring.gentle}
        />
      </div>

      <div className="flex-1 flex flex-col px-6 py-8 max-w-sm mx-auto w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={MOTION.spring.gentle}
            className="flex-1 flex flex-col justify-center"
          >
            {step === 'name' && (
              <StepName
                value={name}
                onChange={v => { setName(v); setFieldError('') }}
                onNext={handleNameNext}
                error={fieldError}
              />
            )}

            {step === 'exam' && (
              <StepExam
                exams={exams}
                selected={selectedExam}
                onSelect={id => { setSelectedExam(id); setFieldError('') }}
                onNext={handleExamNext}
                onBack={goBack}
              />
            )}

            {step === 'goal' && (
              <StepGoal
                goalMinutes={goalMinutes}
                targetDate={targetDate}
                onGoalChange={setGoalMinutes}
                onDateChange={v => { setTargetDate(v); setFieldError('') }}
                onNext={handleGoalNext}
                onBack={goBack}
                error={fieldError}
              />
            )}

            {step === 'preview' && planResult && (
              <StepPreview
                result={planResult}
                examName={selectedExamObj?.name ?? ''}
                goal={goalMinutes}
                target={targetDate}
                onConfirm={() => { setSaveError(''); saveMutation.mutate() }}
                onBack={goBack}
                loading={saveMutation.isPending}
                error={saveError}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
