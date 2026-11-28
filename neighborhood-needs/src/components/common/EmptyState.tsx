import type { ReactNode } from 'react'
import { MagnifyingGlass } from '@phosphor-icons/react'

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="surface enter-rise flex flex-col items-center px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-400/15 text-sky-300">
        <MagnifyingGlass size={24} weight="duotone" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-[var(--color-text)]">{title}</h2>
      {body && <p className="mt-2 max-w-md text-sm text-[var(--color-text-muted)]">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
