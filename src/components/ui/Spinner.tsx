import { motion } from 'framer-motion'

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  color?: string
  className?: string
}

const sizes = { sm: 16, md: 32, lg: 48 }

export function Spinner({ size = 'md', color = '#FF6B35', className = '' }: SpinnerProps) {
  const px = sizes[size]
  return (
    <motion.div
      className={className}
      style={{
        width: px,
        height: px,
        borderRadius: '50%',
        border: `2px solid rgba(255,255,255,0.08)`,
        borderTopColor: color,
      }}
      animate={{ rotate: 360 }}
      transition={{ duration: 0.75, repeat: Infinity, ease: 'linear' }}
    />
  )
}
