import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { extractNeed, matchVolunteers } from '../lib/ai'
import { haversineKm } from '../lib/geo'
import { listQueuedNeeds, markQueuedNeedFailed, removeQueuedNeed } from '../lib/offlineQueue'
import { useToast } from '../components/common/ToastProvider'

export function useOfflineSync() {
  const { push } = useToast()
  useEffect(() => {
    async function sync() {
      if (!navigator.onLine) return
      const items = await listQueuedNeeds()
      for (const item of items) {
        if (item.status === 'failed') continue
        try {
          const payload = item.payload as any
          let extracted = null
          try { extracted = await extractNeed(payload.title, payload.description ?? '') } catch {}
          const needInsert = {
            poster_id: (await supabase.auth.getUser()).data.user?.id,
            title: payload.title, description: payload.description || null,
            category: payload.category || extracted?.category, urgency: payload.urgency || extracted?.urgency,
            lat: payload.lat, lng: payload.lng, zip: payload.zip, location_label: payload.location_label || null,
            time_window: payload.time_window || extracted?.time_window || null,
            estimated_duration_minutes: payload.estimated_duration_minutes ?? extracted?.estimated_duration_minutes ?? null,
            required_skills: payload.required_skills?.length ? payload.required_skills : (extracted?.required_skills ?? []),
            required_items: payload.required_items?.length ? payload.required_items : (extracted?.required_items ?? []),
            ai_extracted: !!extracted, status: 'open', match_status: 'pending',
          }
          if (!needInsert.poster_id) throw new Error('Not authenticated')
          const { data: need, error } = await supabase.from('needs').insert(needInsert).select('id,category').single()
          if (error || !need) throw error || new Error('Failed to sync need')
          const { data: candidatesRaw } = await supabase.from('profiles').select('id,tags,lat,lng').neq('id', needInsert.poster_id).limit(200)
          const candidates = (candidatesRaw ?? []).map((p: any) => ({ ...p, distance_km: haversineKm({ lat: payload.lat, lng: payload.lng }, { lat: p.lat, lng: p.lng }) })).filter((p: any) => p.distance_km <= 10 && Array.isArray(p.tags) && p.tags.length > 0).slice(0, 25)
          let matches: any[] = []
          let matchSource: 'ai'|'fallback'|'none' = 'none'
          if (candidates.length) {
            try {
              const aiMatches = await matchVolunteers((extracted ?? { category: payload.category, urgency: payload.urgency, required_skills: needInsert.required_skills, required_items: needInsert.required_items, time_window: needInsert.time_window || '', estimated_duration_minutes: needInsert.estimated_duration_minutes || 60 }) as any, candidates.map((c: any) => ({ id: c.id, tags: c.tags, past_claims: [], distance_km: Number(c.distance_km.toFixed(2)) })))
              matches = aiMatches.filter((m: any) => candidates.some((c: any) => c.id === m.volunteer_id)).slice(0, 5)
              if (matches.length) matchSource = 'ai'
            } catch {}
            if (!matches.length) {
              matchSource = 'fallback'
              matches = candidates.map((c: any) => ({ volunteer_id: c.id, match_score: 1, reason: 'Nearby volunteer with relevant tags.' })).slice(0, 5)
            }
            if (matches.length) {
              await supabase.from('notifications').insert(matches.map((m: any) => ({ user_id: m.volunteer_id, type: 'need_match', title: 'A nearby need matches your skills', body: `${payload.title} (${payload.category}) is near you.`, need_id: need.id, actor_profile_id: needInsert.poster_id })))
            }
          }
          await supabase.from('needs').update({ match_status: matches.length ? matchSource : 'no_matches', matched_at: new Date().toISOString() }).eq('id', need.id)
          await removeQueuedNeed(item.id)
          push('Synced!')
        } catch (e) {
          await markQueuedNeedFailed(item.id, e instanceof Error ? e.message : 'Sync failed')
          push('Offline post sync failed. Check My Needs.', 'error')
        }
      }
    }
    void sync()
    window.addEventListener('online', sync)
    return () => window.removeEventListener('online', sync)
  }, [push])
}
