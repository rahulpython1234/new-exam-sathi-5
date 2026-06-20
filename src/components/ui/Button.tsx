import { motion, type HTMLMotionProps } from 'framer-motion'

type Variant = 'primary' | 'ghost' | 'outline'

interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: Variant
  loading?: boolean
  fullWidth?: boolean
}

const variantClass: Record<Variant, string> = {
  primary: 'btn-primary',
  ghost:   'btn-ghost',
  outline: 'btn-outline',
}

export function Button({
  variant = 'primary',
  loading = false,
  fullWidth = true,
  children,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: disabled || loading ? 1 : 0.95 }}
      transition={{ type: 'spring', stiffness: 500, damping: 38 }}
      className={`${variantClass[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="flex items-center justify-center gap-2">
          <span className="inline-block w-4 h-4 rounded-full border-2 animate-spin"
            style={{ borderColor: 'rgba(255,255,255,0.25)', borderTopColor: '#fff' }}
          />
          <span>Loading…</span>
        </span>
      ) : children}
    </motion.button>
  )
}
