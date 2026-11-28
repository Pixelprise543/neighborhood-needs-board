import { Link } from 'react-router-dom'
import { ArrowRight, Clock, MapPin, User } from '@phosphor-icons/react'
import { CATEGORY_LABELS, URGENCY_LABELS, URGENCY_STYLES, kmLabel, timeAgo } from '../../lib/format'
import { approxAreaLabel } from '../../lib/geo'
import type { SafeNeed } from '../../types/domain'

export function NeedCard({ need, index = 0 }: { need: SafeNeed; index?: number }) {
  const urgent = need.urgency === 'high' || need.urgency === 'emergency'
  return (
    <Link to={`/needs/${need.id}`} className="surface interactive-card card-in group block p-5 focus-visible:outline-none" style={{ animationDelay: `${Math.min(index, 6) * 75}ms` }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`chip border gap-1.5 ${URGENCY_STYLES[need.urgency]}`}>
            {urgent && <span className="live-dot h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
            {URGENCY_LABELS[need.urgency]}
          </span>
          <span className="chip border-slate-500/20 bg-slate-500/5 text-slate-400">{CATEGORY_LABELS[need.category]}</span>
          {need.is_own && <span className="chip border-sky-400/20 bg-sky-400/15 text-sky-300">Your need</span>}
          {need.status !== 'open' && <span className="chip border-slate-500/30 bg-slate-500/10 text-slate-300 capitalize">{need.status}</span>}
        </div>
        <span className="shrink-0 text-xs text-[var(--color-text-muted)]">{timeAgo(need.created_at)}</span>
      </div>

      <h3 className="mt-3 text-lg font-semibold tracking-tight text-[var(--color-text)] group-hover:text-sky-300">{need.title}</h3>
      {need.description && <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-[var(--color-text-muted)]">{need.description}</p>}

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[var(--color-text-muted)]">
        <span className="inline-flex items-center gap-1.5"><MapPin size={14} aria-hidden="true" className="text-emerald-600" />{kmLabel(need.distance_km)} · {approxAreaLabel(need.zip, need.location_label)}</span>
        {need.time_window && <span className="inline-flex items-center gap-1.5"><Clock size={14} aria-hidden="true" />{need.time_window}</span>}
        <span className="inline-flex items-center gap-1.5"><User size={14} aria-hidden="true" />{need.poster.display_name}</span>
      </div>

      <div className="mt-4 flex items-center text-sm font-medium text-sky-400">
        View details <ArrowRight size={16} aria-hidden="true" className="ml-1 transition duration-200 group-hover:translate-x-0.5" />
      </div>
    </Link>
  )
}
