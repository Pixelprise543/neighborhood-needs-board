export const NEED_CATEGORIES = ['ride', 'errand', 'childcare', 'tech_help', 'tool_lending', 'cooking', 'other'] as const
export const NEED_URGENCIES = ['low', 'medium', 'high', 'emergency'] as const
export const NEED_STATUSES = ['open', 'matched', 'claimed', 'completed', 'cancelled'] as const
export const CLAIM_STATUSES = ['active', 'completed', 'cancelled'] as const
export const NOTIFICATION_TYPES = [
  'need_match',
  'need_claimed',
  'claim_cancelled',
  'completion_requested',
  'need_completed',
  'rating_received',
] as const

export type NeedCategory = (typeof NEED_CATEGORIES)[number]
export type NeedUrgency = (typeof NEED_URGENCIES)[number]
export type NeedStatus = (typeof NEED_STATUSES)[number]
export type ClaimStatus = (typeof CLAIM_STATUSES)[number]
export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export interface Profile {
  id: string
  email: string
  phone: string | null
  display_name: string
  zip: string
  lat: number
  lng: number
  location_label: string | null
  tags: string[]
  created_at: string
  updated_at: string
}

export interface PublicProfile {
  id: string
  display_name: string
  tags: string[]
  avg_rating: number | null
  rating_count: number
  completed_helps: number
}

export interface Need {
  id: string
  poster_id: string
  title: string
  description: string | null
  category: NeedCategory
  urgency: NeedUrgency
  lat: number
  lng: number
  zip: string
  location_label: string | null
  time_window: string | null
  estimated_duration_minutes: number | null
  required_skills: string[]
  required_items: string[]
  ai_extracted: boolean
  match_status: 'pending' | 'matched' | 'fallback' | 'no_matches' | 'failed'
  matched_at: string | null
  status: NeedStatus
  created_at: string
  updated_at: string
}

export interface SafeNeed extends Omit<Need, 'lat' | 'lng' | 'ai_extracted' | 'required_items' | 'required_skills'> {
  distance_km: number
  poster: PublicProfile
  claim_id?: string | null
  is_own: boolean
}

export interface Claim {
  id: string
  need_id: string
  volunteer_id: string
  status: ClaimStatus
  claimed_at: string
  poster_confirmed_at: string | null
  volunteer_confirmed_at: string | null
  completed_at: string | null
  cancelled_at: string | null
  cancelled_by: string | null
  cancel_reason: string | null
}

export interface Message {
  id: string
  claim_id: string
  sender_id: string
  body: string
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  body: string
  need_id: string | null
  claim_id: string | null
  actor_profile_id: string | null
  read_at: string | null
  created_at: string
}

export interface Rating {
  id: string
  claim_id: string
  from_profile_id: string
  to_profile_id: string
  score: number
  note: string | null
  created_at: string
}

export interface ExtractedNeed {
  category: NeedCategory
  urgency: NeedUrgency
  required_skills: string[]
  required_items: string[]
  time_window: string
  estimated_duration_minutes: number
}
