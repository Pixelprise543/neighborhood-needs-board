import type { ReactNode } from 'react'

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="enter-rise rounded-[var(--radius-card)] border border-dashed border-[var(--color-border-strong)] px-6 py-14 text-center">
      <h2 className="text-[20px] font-medium tracking-[-0.01em] text-[var(--color-text)]">{title}</h2>
      {body && <p className="mx-auto mt-2 max-w-md text-[16px] text-[var(--color-text-muted)]">{body}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  )
}
