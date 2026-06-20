import { motion } from 'framer-motion'

interface ProgressRingProps {
  radius:     number
  stroke:     number
  progress:   number      // 0–1
  color:      string
  trackColor?: string
  children?:  React.ReactNode
  className?: string
}

export function ProgressRing({
  radius, stroke, progress, color,
  trackColor = 'rgba(255,255,255,0.06)',
  children, className = '',
}: ProgressRingProps) {
  const normalised = Math.min(1, Math.max(0, progress))
  const size = radius * 2 + stroke
  const circumference = 2 * Math.PI * radius

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {/* Track */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
        />
        {/* Progress arc */}
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - normalised) }}
          transition={{ type: 'spring', stiffness: 120, damping: 20, delay: 0.3 }}
        />
      </svg>
      {children && (
        <div className="absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  )
}
