import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface ChipButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'subtle'
  children: ReactNode
}

export function ChipButton({
  variant = 'default',
  className = '',
  type = 'button',
  children,
  ...rest
}: ChipButtonProps) {
  const variantClass = variant === 'subtle' ? 'ui-chip ui-chip-subtle' : 'ui-chip'
  return (
    <button
      type={type}
      className={className ? `${variantClass} ${className}` : variantClass}
      {...rest}
    >
      {children}
    </button>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
}

export function IconButton({
  className = '',
  type = 'button',
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={className ? `ui-icon-btn ${className}` : 'ui-icon-btn'}
      {...rest}
    >
      {children}
    </button>
  )
}

interface BadgeProps {
  tone?: 'dir' | 'file' | 'neutral'
  children: ReactNode
}

export function Badge({ tone = 'neutral', children }: BadgeProps) {
  return <span className={`ui-badge ui-badge-${tone}`}>{children}</span>
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="ui-kbd">{children}</kbd>
}

export function StatusPill({ label }: { label: string }) {
  return (
    <span className="ui-status-pill">
      <span className="ui-status-dot" aria-hidden="true" />
      <span>{label}</span>
    </span>
  )
}
