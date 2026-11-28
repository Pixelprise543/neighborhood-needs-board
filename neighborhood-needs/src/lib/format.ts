import { formatDistanceToNow } from 'date-fns'
import type { NeedCategory, NeedUrgency } from '../types/domain'

export const CATEGORY_LABELS: Record<NeedCategory, string> = {
  ride: 'Ride',
  errand: 'Errand',
  childcare: 'Childcare',
  tech_help: 'Tech Help',
  tool_lending: 'Tool Lending',
  cooking: 'Cooking',
  other: 'Other',
}

export const URGENCY_LABELS: Record<NeedUrgency, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  emergency: 'Emergency',
}

export const URGENCY_STYLES: Record<NeedUrgency, string> = {
  low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  high: 'bg-orange-50 text-orange-700 border-orange-200',
  emergency: 'bg-red-50 text-red-700 border-red-200',
}

export function timeAgo(iso: string) {
  return formatDistanceToNow(new Date(iso), { addSuffix: true })
}

export function kmLabel(km: number) {
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`
}
