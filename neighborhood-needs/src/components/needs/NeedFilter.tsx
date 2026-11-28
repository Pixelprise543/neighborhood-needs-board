import { useState, type ReactNode } from 'react'
import { CaretDown, LockSimple, MagnifyingGlass, X } from '@phosphor-icons/react'
import { CATEGORY_LABELS, URGENCY_LABELS } from '../../lib/format'
import { NEED_CATEGORIES, NEED_URGENCIES, type NeedCategory, type NeedUrgency } from '../../types/domain'

const RADII = [1, 2, 5, 10]

export type NeedSort = 'when' | 'nearest' | 'urgent' | 'newest'
export const SORTS: Array<{ key: NeedSort; label: string }> = [
  { key: 'when', label: 'When needed' },
  { key: 'nearest', label: 'Nearest' },
  { key: 'urgent', label: 'Most urgent' },
  { key: 'newest', label: 'Newest' },
]

/** A filter group whose heading opens and closes it; the summary shows the current choice while closed. */
function Section({ id, title, summary, defaultOpen = true, children }: { id: string; title: string; summary?: string; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-[var(--color-border)] pb-4">
      <h2>
        <button type="button" aria-expanded={open} aria-controls={`f-${id}`} onClick={() => setOpen((o) => !o)}
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl text-left text-[15px] font-medium text-[var(--color-text)] hover:text-[var(--color-primary)]">
          <span>{title}</span>
          <span className="flex items-center gap-2">
            {!open && summary && <span className="text-[14px] font-normal text-[var(--color-text-muted)]">{summary}</span>}
            <CaretDown size={16} aria-hidden="true" className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
          </span>
        </button>
      </h2>
      <div id={`f-${id}`} className={`grid transition-[grid-template-rows] duration-200 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className={`min-h-0 overflow-hidden ${open ? 'pt-2' : ''}`} inert={!open}>{children}</div>
      </div>
    </div>
  )
}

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

function ListPick<T extends string>({ label, value, options, onChange, format, counts, noAll = false }: {
  label: string; value: T | ''; options: readonly T[]; onChange: (v: T | '') => void; format: (v: T) => string; counts?: Partial<Record<T, number>>; noAll?: boolean
}) {
  const all = (noAll ? [...options] : ['', ...options]) as Array<T | ''>
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5 lg:grid lg:gap-0.5">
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
  sort, onSort, query, onQuery,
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
  sort: NeedSort
  onSort: (s: NeedSort) => void
  query: string
  onQuery: (q: string) => void
}) {
  const search = (
    <label className="relative block">
      <span className="sr-only">Search needs</span>
      <MagnifyingGlass size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
      <input type="search" value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search needs" className="input !rounded-full !pl-11 !pr-11" />
      {query && (
        <button type="button" onClick={() => onQuery('')} aria-label="Clear search" className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-[var(--color-text-muted)] hover:bg-[var(--color-ghost-hover)] hover:text-[var(--color-text)]">
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </label>
  )
  const sortLabel = SORTS.find((x) => x.key === sort)?.label ?? ''

  if (compact) {
    return (
      <section aria-label="Filters" className="grid gap-4">
        {search}
        <Section id="m-far" title="How far" summary={`${radius} km`} defaultOpen={false}><Segmented label="Distance" value={radius} options={RADII} onChange={onRadius} format={(r) => `${r} km`} /></Section>
        <Section id="m-sort" title="Sort by" summary={sortLabel} defaultOpen={false}><ListPick label="Sort by" value={sort} options={SORTS.map((x) => x.key)} onChange={(v) => onSort((v || 'when') as NeedSort)} format={(k) => SORTS.find((x) => x.key === k)!.label} noAll /></Section>
        <Section id="m-kind" title="Kind of help" summary={category ? CATEGORY_LABELS[category] : 'All'} defaultOpen={false}><ListPick label="Kind of help" value={category} options={NEED_CATEGORIES} onChange={onCategory} format={(c) => CATEGORY_LABELS[c]} counts={counts} /></Section>
      </section>
    )
  }

  return (
    <section aria-label="Filters" className="grid gap-4">
      {search}
      <Section id="far" title="How far" summary={`${radius} km`}><Segmented label="Distance" value={radius} options={RADII} onChange={onRadius} format={(r) => `${r} km`} /></Section>
      <Section id="sort" title="Sort by" summary={sortLabel}><ListPick label="Sort by" value={sort} options={SORTS.map((x) => x.key)} onChange={(v) => onSort((v || 'when') as NeedSort)} format={(k) => SORTS.find((x) => x.key === k)!.label} noAll /></Section>
      <Section id="kind" title="Kind of help" summary={category ? CATEGORY_LABELS[category] : 'All'}><ListPick label="Kind of help" value={category} options={NEED_CATEGORIES} onChange={onCategory} format={(c) => CATEGORY_LABELS[c]} counts={counts} /></Section>
      <Section id="urg" title="Urgency" summary={urgency ? URGENCY_LABELS[urgency] : 'All'} defaultOpen={false}><ListPick label="Urgency" value={urgency} options={NEED_URGENCIES} onChange={onUrgency} format={(u) => URGENCY_LABELS[u]} /></Section>
      {area && (
        <div className="pt-2">
          <h2 className="text-[13px] font-medium text-[var(--color-text-muted)]">Your area</h2>
          <p className="mt-1.5 text-[15px] text-[var(--color-text)]">{area}</p>
          <p className="mt-1.5 flex gap-2 text-[14px] leading-snug text-[var(--color-text-muted)]"><LockSimple size={16} className="mt-0.5 shrink-0" aria-hidden="true" />Neighbors see your area and distance, never your street.</p>
        </div>
      )}
    </section>
  )
}
