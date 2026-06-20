// Design token system — use these in Framer Motion + logic; Tailwind handles CSS tokens

export const MOTION = {
  spring: {
    gentle: { type: 'spring' as const, stiffness: 280, damping: 28 },
    snappy: { type: 'spring' as const, stiffness: 500, damping: 38 },
    bouncy: { type: 'spring' as const, stiffness: 380, damping: 18 },
    slow:   { type: 'spring' as const, stiffness: 140, damping: 22 },
  },
  ease: {
    smooth: [0.4, 0, 0.2, 1] as [number, number, number, number],
    out:    [0.0, 0, 0.2, 1] as [number, number, number, number],
    in:     [0.4, 0, 1.0, 1] as [number, number, number, number],
  },
  duration: {
    fast:   0.15,
    normal: 0.3,
    slow:   0.5,
    xslow:  0.8,
  },
} as const

export const COLORS = {
  canvas:         '#0A0A0F',
  surface:        '#111118',
  surfaceElevated:'#1A1A24',
  surfaceHigh:    '#22222F',
  flameAmber:     '#FFB800',
  flameOrange:    '#FF6B35',
  flameViolet:    '#8B5CF6',
  success:        '#10B981',
  warning:        '#F59E0B',
  error:          '#EF4444',
} as const

// Rank progression — ordered, first match from end wins
export const RANK_TIERS = [
  { id: 'novice',  label: 'Novice',  color: '#94A3B8', glow: 'rgba(148,163,184,0.3)', minXP: 0 },
  { id: 'adept',   label: 'Adept',   color: '#10B981', glow: 'rgba(16,185,129,0.3)',  minXP: 500 },
  { id: 'warrior', label: 'Warrior', color: '#F59E0B', glow: 'rgba(245,158,11,0.3)',  minXP: 2000 },
  { id: 'master',  label: 'Master',  color: '#8B5CF6', glow: 'rgba(139,92,246,0.3)',  minXP: 5000 },
] as const

export type RankId = typeof RANK_TIERS[number]['id']

export function getRankForXP(xp: number) {
  return [...RANK_TIERS].reverse().find(r => xp >= r.minXP) ?? RANK_TIERS[0]
}

// XP awarded per action
export const XP = {
  dayCleared:  100,
  perfectDay:  200,
  topicDone:    20,
  mockTest:     50,
  journalEntry: 30,
  streak7:     500,
  streak30:   2000,
} as const

// App-wide constants (configurable here, never in components)
export const APP = {
  SURVIVAL_MINUTES:    120,  // 2h — minimum to earn a node
  DEFAULT_GOAL_MINUTES: 360, // 6h — default daily target
  TRIAL_DAYS:           30,
  PAID_PERIOD_DAYS:     30,
  PRICE_INR:           199,
  // Planner: reserve last ~12% of days as revision buffer
  REVISION_BUFFER_PCT: 0.12,
  ROLLING_WINDOW_DAYS:  14,  // days of history for pace forecast
} as const

// Flame avatar stages keyed on streak length
export const FLAME_STAGES = [
  { minStreak:  0, label: 'Spark',    emoji: '✨' },
  { minStreak:  3, label: 'Ember',    emoji: '🔥' },
  { minStreak:  7, label: 'Flame',    emoji: '🔥' },
  { minStreak: 14, label: 'Blaze',    emoji: '🌟' },
  { minStreak: 30, label: 'Inferno',  emoji: '⚡' },
  { minStreak: 60, label: 'Phoenix',  emoji: '🦅' },
] as const

export function getFlameStage(streak: number) {
  return [...FLAME_STAGES].reverse().find(s => streak >= s.minStreak) ?? FLAME_STAGES[0]
}
