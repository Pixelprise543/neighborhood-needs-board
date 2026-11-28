import { LockSimple } from '@phosphor-icons/react'
import { CATEGORY_LABELS, URGENCY_LABELS } from '../../lib/format'
import { NEED_CATEGORIES, NEED_URGENCIES, type NeedCategory, type NeedUrgency } from '../../types/domain'

const RADII = [1, 2, 5, 10]

function Segmented<T extends string | number>({ label, value, options, onChange, format }: {
  label: string; value: T; options: readonly T[]; onChange: (v: T) => void; format: (v: T) => string
}) {
  return (
    <div role="group" aria-label={label} className="grid max-w-[360px] grid-cols-4 gap-1.5">
      {options.map((o) => (
        <button key={String(o)} type="button" aria-pressed={value === o} onClick={() => onChange(o)}
          className={`h-10 whitespace-nowrap rounded-full border px-1 text-[15px] font-medium transition-colors duration-150 ${value === o ? 'border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)]' : 'border-[var(--color-border-strong)] text-[var(--color-text)] hover:bg-[var(--color-ghost-hover)]'}`}>
          {format(o)}
        </button>
      ))}
    </div>
  )
}

function ListPick<T extends string>({ label, value, options, onChange, format, counts }: {
  label: string; value: T | ''; options: readonly T[]; onChange: (v: T | '') => void; format: (v: T) => string; counts?: Partial<Record<T, number>>
}) {
  const all = ['', ...options] as Array<T | ''>
  return (
    <div role="group" aria-label={label} className="flex gap-1.5 overflow-x-auto pb-1 lg:grid lg:gap-0.5 lg:overflow-visible lg:pb-0">
      {all.map((o) => {
        const on = value === o
        const n = o === '' ? undefined : counts?.[o as T]
        return (
          <button key={o || 'all'} type="button" aria-pressed={on} onClick={() => onChange(o)}
            className={`flex h-10 shrink-0 items-center justify-between gap-3 rounded-full px-4 text-[15px] transition-colors duration-150 lg:rounded-xl lg:px-3 ${on ? 'bg-[var(--color-primary-soft)] font-medium text-[var(--color-primary-text)]' : 'text-[var(--color-text)] hover:bg-[var(--color-ghost-hover)]'}`}>
            <span>{o === '' ? 'All' : format(o as T)}</span>
            {n ? <span className="tabular text-[13px] text-[var(--color-text-muted)]">{n}</span> : null}
          </button>
        )
      })}
    </div>
  )
}

export function NeedFilter({
  radius, category, urgency, onRadius, onCategory, onUrgency, area, counts, compact = false,
}: {
  radius: number
  category: NeedCategory | ''
  urgency: NeedUrgency | ''
  onRadius: (n: number) => void
  onCategory: (v: NeedCategory | '') => void
  onUrgency: (v: NeedUrgency | '') => void
  area?: string
  counts?: Partial<Record<NeedCategory, number>>
  compact?: boolean
}) {
  const head = 'mb-2.5 text-[13px] font-medium text-[var(--color-text-muted)]'
  return (
    <section aria-label="Filters" className={compact ? 'grid gap-4' : 'grid gap-6'}>
      <div><h2 className={head}>How far</h2><Segmented label="Distance" value={radius} options={RADII} onChange={onRadius} format={(r) => `${r} km`} /></div>
      <div><h2 className={head}>Kind of help</h2><ListPick label="Kind of help" value={category} options={NEED_CATEGORIES} onChange={onCategory} format={(c) => CATEGORY_LABELS[c]} counts={counts} /></div>
      {!compact && <div><h2 className={head}>Urgency</h2><ListPick label="Urgency" value={urgency} options={NEED_URGENCIES} onChange={onUrgency} format={(u) => URGENCY_LABELS[u]} /></div>}
      {area && (
        <div className="hidden lg:block">
          <h2 className={head}>Your area</h2>
          <p className="text-[15px] text-[var(--color-text)]">{area}</p>
          <p className="mt-1.5 flex gap-2 text-[14px] leading-snug text-[var(--color-text-muted)]"><LockSimple size={16} className="mt-0.5 shrink-0" aria-hidden="true" />Neighbors see your area and distance, never your street.</p>
        </div>
      )}
    </section>
  )
}
