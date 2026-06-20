import React, { InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  className?: string
}

export const Input = ({ label, error, className = '', ...props }: InputProps) => {
  return (
    <div className={`flex-col gap-1 w-full ${className}`}>
      {label && <label className="text-sm font-medium text-navy">{label}</label>}
      <input className={`input-field ${error ? 'border-red-500' : ''}`} {...props} />
      {error && <span className="text-xs text-error">{error}</span>}
    </div>
  )
}
