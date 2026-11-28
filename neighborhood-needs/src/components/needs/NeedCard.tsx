import { Link } from 'react-router-dom'
import { CaretRight } from '@phosphor-icons/react'
import { CATEGORY_LABELS, URGENCY_LABELS, URGENCY_STYLES, kmLabel } from '../../lib/format'
import { approxAreaLabel } from '../../lib/geo'
import type { SafeNeed } from '../../types/domain'

/** The time column drops the day, which the group heading already says. */
function whenLabel(tw: string | null | undefined) {
  const t = (tw || '').replace(/^\s*(today|tomorrow|this weekend)[\s,:-]*/i, '').trim()
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Any time'
}

/** One timetable row: when, what and who, the kind and urgency, and the way in. */
export function NeedRow({ need, index = 0, now = false }: { need: SafeNeed; index?: number; now?: boolean }) {
  const urgent = need.urgency === 'high' || need.urgency === 'emergency'
  const open = need.status === 'open' && !need.is_own && need.match_status !== 'matched'
  return (
    <li className="card-in" style={{ animationDelay: `${Math.min(index, 6) * 50}ms` }}>
      <Link
        to={`/needs/${need.id}`}
        className={`need-row group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-2xl px-3 py-4 transition-colors duration-150 hover:bg-[var(--color-surface)] @3xl:grid-cols-[124px_minmax(0,1fr)_170px_128px] @3xl:px-4 ${now ? 'is-now' : ''}`}
      >
        <span className={`tabular col-span-2 text-[15px] font-medium @3xl:col-span-1 @3xl:text-[17px] ${now ? 'text-[var(--color-primary)]' : 'text-[var(--color-text)]'}`}>
          {whenLabel(need.time_window)}
        </span>
        <span className="col-start-1 row-start-2 min-w-0 @3xl:col-start-auto @3xl:row-start-auto">
          <span className="block text-[17px] font-medium leading-snug tracking-[-0.01em] text-[var(--color-text)]">{need.title}</span>
          <span className="mt-1 block text-[15px] text-[var(--color-text-muted)]">
            {need.is_own ? 'You' : need.poster.display_name} · {approxAreaLabel(need.zip, need.location_label)} · <span className="tabular">{kmLabel(need.distance_km)}</span>
          </span>
        </span>
        <span className="col-span-2 row-start-3 flex flex-wrap gap-1.5 @3xl:col-span-1 @3xl:row-start-auto">
          <span className="chip chip-accent">{CATEGORY_LABELS[need.category]}</span>
          {(urgent || need.urgency === 'medium') && <span className={`chip ${URGENCY_STYLES[need.urgency]}`}>{URGENCY_LABELS[need.urgency]}</span>}
          {need.match_status === 'matched' && <span className="chip">Matched</span>}
        </span>
        <span className="col-start-2 row-start-2 justify-self-end @3xl:col-start-auto @3xl:row-start-auto">
          {need.is_own ? (
            <span className="inline-flex items-center gap-1 text-[15px] font-medium text-[var(--color-text-muted)]">Your post<CaretRight size={16} aria-hidden="true" /></span>
          ) : open ? (
            <span className={`btn pointer-events-none ${urgent ? 'btn-primary' : 'btn-secondary'}`}>Offer help</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[15px] font-medium text-[var(--color-text-muted)]">View<CaretRight size={16} aria-hidden="true" /></span>
          )}
        </span>
      </Link>
    </li>
  )
}
