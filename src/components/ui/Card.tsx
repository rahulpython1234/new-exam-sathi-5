import { motion, type HTMLMotionProps, type MotionStyle } from 'framer-motion'

type Glow = 'orange' | 'amber' | 'violet'

interface CardProps extends HTMLMotionProps<'div'> {
  glow?: Glow | null
  glass?: boolean
}

const glowShadow: Record<Glow, string> = {
  orange: '0 0 28px rgba(255, 107, 53, 0.45)',
  amber:  '0 0 20px rgba(255, 184, 0, 0.4)',
  violet: '0 0 20px rgba(139, 92, 246, 0.45)',
}

export function Card({
  glow = null,
  glass = false,
  children,
  className = '',
  style,
  ...props
}: CardProps) {
  const baseStyle: MotionStyle = {
    background:           glass ? 'rgba(26, 26, 36, 0.85)' : '#1A1A24',
    border:               '1px solid rgba(255,255,255,0.08)',
    borderRadius:         '1rem',
    backdropFilter:       glass ? 'blur(16px)' : undefined,
    WebkitBackdropFilter: glass ? 'blur(16px)' : undefined,
    boxShadow:            glow ? glowShadow[glow] : undefined,
    ...style,
  }

  return (
    <motion.div
      className={`p-5 ${className}`}
      style={baseStyle}
      whileTap={props.onClick ? { scale: 0.98 } : undefined}
      {...props}
    >
      {children}
    </motion.div>
  )
}
