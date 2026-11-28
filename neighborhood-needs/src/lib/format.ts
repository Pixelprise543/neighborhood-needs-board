import { formatDistanceToNow } from 'date-fns'
import type { NeedCategory, NeedUrgency } from '../types/domain'

export const CATEGORY_LABELS: Record<NeedCategory, string> = {
  ride: 'Ride',
  errand: 'Errand',
  childcare: 'Childcare',
  tech_help: 'Tech help',
  tool_lending: 'Tool lending',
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
  low: '',
  medium: '',
  high: 'chip-urgent',
  emergency: 'chip-danger',
}

export function timeAgo(iso: string) {
  return formatDistanceToNow(new Date(iso), { addSuffix: true })
}

export function kmLabel(km: number) {
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`
}
