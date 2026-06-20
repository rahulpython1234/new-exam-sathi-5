import { type InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export function Input({ label, error, hint, className = '', id, ...props }: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium" style={{ color: 'rgba(255,255,255,0.7)' }}>
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`input-field ${error ? 'error' : ''} ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-error">{error}</p>}
      {hint && !error && <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>{hint}</p>}
    </div>
  )
}
