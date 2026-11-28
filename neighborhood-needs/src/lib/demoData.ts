import type { SafeNeed } from '../types/domain'
import type { Notification, Profile } from '../types/domain'

export const DEMO_PROFILE: Profile = {
  id: 'demo-user',
  email: 'demo@neighborhood.local',
  phone: null,
  display_name: 'Alex D.',
  zip: '02139',
  lat: 42.3736,
  lng: -71.1097,
  location_label: 'Cambridge, MA',
  tags: ['Errands', 'Tech Help', 'Cooking'],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}

export const DEMO_NEEDS: SafeNeed[] = [
  {
    id: 'demo-1',
    poster_id: 'demo-p1',
    title: 'Ride to pharmacy this afternoon',
    description: 'Need a quick ride to pick up a prescription. I can be ready in 10 minutes.',
    category: 'ride',
    urgency: 'high',
    zip: '02139',
    location_label: 'Near Central Square',
    time_window: 'Today 3:00-5:00 PM',
    estimated_duration_minutes: 45,
    match_status: 'pending',
    matched_at: null,
    status: 'open',
    created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
    distance_km: 0.8,
    poster: { id: 'demo-p1', display_name: 'Maya R.', tags: ['Childcare'], avg_rating: 4.8, rating_count: 12, completed_helps: 9 },
    is_own: false,
  },
  {
    id: 'demo-2',
    poster_id: 'demo-p2',
    title: 'Help setting up a new laptop',
    description: 'Looking for someone comfortable with Windows setup, email, and installing a printer.',
    category: 'tech_help',
    urgency: 'medium',
    zip: '02139',
    location_label: 'Near Harvard Square',
    time_window: 'This weekend',
    estimated_duration_minutes: 60,
    match_status: 'matched',
    matched_at: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    status: 'open',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    distance_km: 1.4,
    poster: { id: 'demo-p2', display_name: 'Sam L.', tags: ['Tech Help'], avg_rating: 5.0, rating_count: 4, completed_helps: 3 },
    is_own: false,
  },
  {
    id: 'demo-3',
    poster_id: 'demo-user',
    title: 'Borrow a drill for shelf install',
    description: 'Need a cordless drill for about an hour to mount two shelves.',
    category: 'tool_lending',
    urgency: 'low',
    zip: '02139',
    location_label: 'Cambridgeport',
    time_window: 'Tomorrow morning',
    estimated_duration_minutes: 60,
    match_status: 'pending',
    matched_at: null,
    status: 'open',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    distance_km: 0.3,
    poster: { id: 'demo-user', display_name: 'Alex D.', tags: ['Errands', 'Tech Help', 'Cooking'], avg_rating: 4.9, rating_count: 7, completed_helps: 5 },
    is_own: true,
  },
  {
    id: 'demo-4',
    poster_id: 'demo-p3',
    title: 'Grocery pickup for elderly neighbor',
    description: 'Small grocery list, already paid for. Just need pickup and doorstep drop-off.',
    category: 'errand',
    urgency: 'medium',
    zip: '02139',
    location_label: 'Inman Square',
    time_window: 'Today before 7 PM',
    estimated_duration_minutes: 30,
    match_status: 'pending',
    matched_at: null,
    status: 'open',
    created_at: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    distance_km: 1.9,
    poster: { id: 'demo-p3', display_name: 'Jordan P.', tags: ['Errands', 'Cooking'], avg_rating: 4.7, rating_count: 8, completed_helps: 6 },
    is_own: false,
  },
]
/** Sample inbox for demo mode, so the Notifications screen never asks Supabase about the fake user. */
export const DEMO_NOTIFICATIONS: Notification[] = [
  {
    id: 'demo-n1', user_id: 'demo-user', type: 'need_match', title: 'A nearby need matches your skills',
    body: 'Help setting up a new laptop (Tech help) is 1.4 km from you.', need_id: 'demo-2', claim_id: null,
    actor_profile_id: 'demo-p2', read_at: null, created_at: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
  },
  {
    id: 'demo-n2', user_id: 'demo-user', type: 'need_match', title: 'Someone near you needs a ride',
    body: 'Ride to pharmacy this afternoon is 0.8 km from you.', need_id: 'demo-1', claim_id: null,
    actor_profile_id: 'demo-p1', read_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(), created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
  },
]

const DEMO_READ_KEY = 'nnb_demo_read'
export const NOTIFICATIONS_CHANGED = 'nnb-notifications-changed'

/** Demo notifications with the ones the visitor has opened marked read (kept in localStorage). */
export function demoNotifications(): Notification[] {
  const read = new Set<string>(JSON.parse(localStorage.getItem(DEMO_READ_KEY) || '[]'))
  return DEMO_NOTIFICATIONS.map((n) => (read.has(n.id) && !n.read_at ? { ...n, read_at: new Date().toISOString() } : n))
}

export function markDemoNotificationsRead(ids: string[]) {
  const read = new Set<string>(JSON.parse(localStorage.getItem(DEMO_READ_KEY) || '[]'))
  ids.forEach((id) => read.add(id))
  localStorage.setItem(DEMO_READ_KEY, JSON.stringify([...read]))
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED))
}
