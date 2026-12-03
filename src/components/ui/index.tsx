import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { ChevronDown, LoaderCircle } from 'lucide-react'
import { clsx } from 'clsx'

export const Card = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => <section className={clsx('card', className)} {...props} />

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  loading?: boolean
}

export const Button = ({ className, variant = 'primary', loading, children, disabled, ...props }: ButtonProps) => (
  <button className={clsx('button', `button-${variant}`, className)} disabled={disabled || loading} {...props}>
    {loading && <LoaderCircle aria-hidden="true" className="spin" size={18} />}
    {children}
  </button>
)

export const IconButton = ({ className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button className={clsx('icon-button', className)} {...props}>{children}</button>
)

export const Field = ({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: ReactNode }) => (
  <label className="field">
    <span className="field-label">{label}</span>
    {children}
    {error ? <span className="field-error" role="alert">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
  </label>
)

export const SelectShell = ({ children }: { children: ReactNode }) => <span className="select-shell">{children}<ChevronDown size={16} aria-hidden="true" /></span>

export const Skeleton = ({ className }: { className?: string }) => <span className={clsx('skeleton', className)} aria-hidden="true" />
