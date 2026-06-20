import type { ReactNode } from 'react'

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'flame' | 'violet'

interface BadgeProps {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
}

const styles: Record<BadgeVariant, { bg: string; color: string }> = {
  default: { bg: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.6)' },
  success: { bg: 'rgba(16,185,129,0.15)',  color: '#10B981' },
  warning: { bg: 'rgba(245,158,11,0.15)',  color: '#F59E0B' },
  error:   { bg: 'rgba(239,68,68,0.15)',   color: '#EF4444' },
  flame:   { bg: 'rgba(255,107,53,0.15)',  color: '#FF6B35' },
  violet:  { bg: 'rgba(139,92,246,0.15)',  color: '#8B5CF6' },
}

export function Badge({ variant = 'default', children, className = '' }: BadgeProps) {
  const s = styles[variant]
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${className}`}
      style={{ background: s.bg, color: s.color }}
    >
      {children}
    </span>
  )
}
