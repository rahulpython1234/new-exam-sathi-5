import React, { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline'
  fullWidth?: boolean
  className?: string
}

export const Button = ({
  variant = 'primary',
  fullWidth = true,
  className = '',
  children,
  ...props
}: ButtonProps) => {
  const baseClass = `btn-${variant} ${fullWidth ? 'w-full' : ''} ${className}`
  return (
    <button className={baseClass} {...props}>
      {children}
    </button>
  )
}
