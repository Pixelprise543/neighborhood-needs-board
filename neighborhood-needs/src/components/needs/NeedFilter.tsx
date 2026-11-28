import { FunnelSimple } from '@phosphor-icons/react'
import { CATEGORY_LABELS, URGENCY_LABELS } from '../../lib/format'
import { NEED_CATEGORIES, NEED_URGENCIES, type NeedCategory, type NeedUrgency } from '../../types/domain'

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`chip cursor-pointer transition duration-200 active:scale-95 ${active ? 'border-sky-400/40 bg-sky-400/15 text-sky-300' : 'border-[var(--color-border)] bg-white/5 text-[var(--color-text-muted)] hover:border-sky-400/30 hover:text-[var(--color-text)]'}`}>
      {children}
    </button>
  )
}

export function NeedFilter({
  radius, category, urgency, onRadius, onCategory, onUrgency,
}: {
  radius: number
  category: NeedCategory | ''
  urgency: NeedUrgency | ''
  onRadius: (n: number) => void
  onCategory: (v: NeedCategory | '') => void
  onUrgency: (v: NeedUrgency | '') => void
}) {
  return (
    <section className="surface p-5" aria-label="Filters">
      <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text)]">
        <FunnelSimple size={18} aria-hidden="true" className="text-sky-400" />
        Filter nearby needs
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,220px)_1fr]">
        <label className="label">
          <div className="flex items-center justify-between">
            <span>Radius</span>
            <span className="text-sky-400">{radius} km</span>
          </div>
          <input type="range" min={1} max={10} value={radius} onChange={(e) => onRadius(Number(e.target.value))} className="mt-3 w-full accent-sky-400 cursor-pointer" aria-label={`Radius ${radius} kilometers`} />
          <div className="mt-1 flex justify-between text-[11px] text-[var(--color-text-muted)]"><span>1 km</span><span>10 km</span></div>
        </label>

        <div className="space-y-4">
          <div>
            <div className="mb-2 text-sm font-medium text-[var(--color-text)]">Category</div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Category filter">
              <FilterChip active={category === ''} onClick={() => onCategory('')}>All</FilterChip>
              {NEED_CATEGORIES.map((c) => <FilterChip key={c} active={category === c} onClick={() => onCategory(c)}>{CATEGORY_LABELS[c]}</FilterChip>)}
            </div>
          </div>
          <div>
            <div className="mb-2 text-sm font-medium text-[var(--color-text)]">Urgency</div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Urgency filter">
              <FilterChip active={urgency === ''} onClick={() => onUrgency('')}>All</FilterChip>
              {NEED_URGENCIES.map((u) => <FilterChip key={u} active={urgency === u} onClick={() => onUrgency(u)}>{URGENCY_LABELS[u]}</FilterChip>)}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
