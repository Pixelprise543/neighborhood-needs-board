import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { z } from 'https://esm.sh/zod@3.23.8'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const NeedInput = z.object({
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().max(1000).optional().nullable(),
  category: z.enum(['ride', 'errand', 'childcare', 'tech_help', 'tool_lending', 'cooking', 'other']),
  urgency: z.enum(['low', 'medium', 'high', 'emergency']),
  time_window: z.string().trim().max(120).optional().nullable(),
  estimated_duration_minutes: z.coerce.number().int().positive().optional().nullable(),
  required_skills: z.array(z.string()).default([]),
  required_items: z.array(z.string()).default([]),
  lat: z.coerce.number(),
  lng: z.coerce.number(),
  zip: z.string().trim().min(2).max(20),
  location_label: z.string().optional().nullable(),
  ai_extracted: z.boolean().optional().default(false),
  force_reextract: z.boolean().optional().default(false),
})

const EXTRACT_PROMPT = `Extract structured data from a neighbor's need post. Return ONLY valid JSON.
Categories: ride, errand, childcare, tech_help, tool_lending, cooking, other
Urgency: low, medium, high, emergency

Input: { title: string, description: string }
Output: {
  category: NeedCategory,
  urgency: NeedUrgency,
  required_skills: string[],
  required_items: string[],
  time_window: string,
  estimated_duration_minutes: number
}`

const MATCH_PROMPT = `Match a need to nearby volunteers. Return ONLY valid JSON array of top 5.
Input: {
  need: ExtractedNeed,
  volunteers: { id: string, tags: string[], past_claims: string[], distance_km: number }[]
}
Output: [{ volunteer_id: string, match_score: number, reason: string }]`

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const s1 = Math.sin(dLat / 2)
  const s2 = Math.sin(dLng / 2)
  const q = s1 * s1 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * s2 * s2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(q)))
}

async function groqJson(groqKey: string, system: string, user: unknown) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${groqKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: Deno.env.get('GROQ_MODEL') ?? 'llama-3.3-70b-versatile',
      messages: [{ role: 'system', content: system }, { role: 'user', content: JSON.stringify(user) }],
      temperature: 0.1,
      response_format: { type: 'json_object' },
    }),
  })
  if (!res.ok) throw new Error(await res.text())
  const completion = await res.json()
  return JSON.parse(completion?.choices?.[0]?.message?.content ?? '{}')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const auth = req.headers.get('Authorization')
    if (!auth) return Response.json({ error: 'Missing auth' }, { status: 401, headers: corsHeaders })
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const userClient = createClient(supabaseUrl, anon, { global: { headers: { Authorization: auth } } })
    const admin = createClient(supabaseUrl, service)
    const { data: { user }, error: userErr } = await userClient.auth.getUser()
    if (userErr || !user) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders })

    const body = NeedInput.parse(await req.json())
    const { data: profile } = await admin.from('profiles').select('*').eq('id', user.id).single()
    if (!profile) return Response.json({ error: 'Profile required' }, { status: 400, headers: corsHeaders })

    const groqKey = Deno.env.get('GROQ_API_KEY')
    let extracted = {
      category: body.category, urgency: body.urgency, required_skills: body.required_skills,
      required_items: body.required_items, time_window: body.time_window ?? '', estimated_duration_minutes: body.estimated_duration_minutes ?? 60,
    }
    let aiExtracted = !!body.ai_extracted
    if (groqKey && (body.force_reextract || !body.ai_extracted)) {
      try {
        const raw = await groqJson(groqKey, EXTRACT_PROMPT, { title: body.title, description: body.description ?? '' })
        const p = z.object({
          category: z.enum(['ride','errand','childcare','tech_help','tool_lending','cooking','other']),
          urgency: z.enum(['low','medium','high','emergency']),
          required_skills: z.array(z.string()).default([]),
          required_items: z.array(z.string()).default([]),
          time_window: z.string().default(''),
          estimated_duration_minutes: z.coerce.number().int().positive().default(60),
        }).safeParse(raw)
        if (p.success) { extracted = p.data; aiExtracted = true }
      } catch { aiExtracted = false }
    }

    const { data: need, error: needErr } = await admin.from('needs').insert({
      poster_id: user.id,
      title: body.title,
      description: body.description || null,
      category: body.category || extracted.category,
      urgency: body.urgency || extracted.urgency,
      lat: body.lat, lng: body.lng, zip: body.zip, location_label: body.location_label || null,
      time_window: body.time_window || extracted.time_window || null,
      estimated_duration_minutes: body.estimated_duration_minutes ?? extracted.estimated_duration_minutes ?? null,
      required_skills: body.required_skills?.length ? body.required_skills : extracted.required_skills,
      required_items: body.required_items?.length ? body.required_items : extracted.required_items,
      ai_extracted: aiExtracted,
      status: 'open',
      match_status: 'pending',
    }).select('*').single()
    if (needErr || !need) return Response.json({ error: needErr?.message || 'Failed to create need' }, { status: 500, headers: corsHeaders })

    // candidates
    const { data: candidatesRaw } = await admin.from('profiles').select('id,tags,lat,lng').neq('id', user.id).limit(200)
    const candidates = (candidatesRaw ?? []).map((p: any) => ({
      ...p,
      distance_km: haversineKm(body.lat, body.lng, p.lat, p.lng),
    })).filter((p: any) => p.distance_km <= 10 && Array.isArray(p.tags) && p.tags.length > 0).slice(0, 25)

    let matches: Array<{ volunteer_id: string; match_score: number; reason: string }> = []
    let matchSource: 'ai' | 'fallback' | 'none' = 'none'
    if (candidates.length > 0) {
      if (groqKey) {
        try {
          const raw = await groqJson(groqKey, MATCH_PROMPT, {
            need: extracted,
            volunteers: candidates.map((c: any) => ({ id: c.id, tags: c.tags, past_claims: [], distance_km: Number(c.distance_km.toFixed(2)) })),
          })
          const arr = Array.isArray(raw) ? raw : (Array.isArray(raw?.matches) ? raw.matches : [])
          matches = arr.filter((m: any) => candidates.some((c: any) => c.id === m.volunteer_id)).slice(0, 5)
          if (matches.length > 0) matchSource = 'ai'
        } catch { /* fallback below */ }
      }
      if (matches.length === 0) {
        matchSource = 'fallback'
        matches = candidates.map((c: any) => {
          const overlap = (c.tags || []).filter((t: string) => extracted.required_skills.includes(t) || need.category.includes(t.toLowerCase().replace(/ /g, '_'))).length
          const distScore = c.distance_km < 1 ? 2 : c.distance_km < 2 ? 1 : c.distance_km < 5 ? 0.5 : 0.1
          return { volunteer_id: c.id, match_score: overlap * 3 + distScore, reason: 'Nearby volunteer with relevant tags.' }
        }).sort((a: any, b: any) => b.match_score - a.match_score).slice(0, 5)
      }
    }

    if (matches.length > 0) {
      const notifications = matches.map((m) => ({
        user_id: m.volunteer_id,
        type: 'need_match',
        title: 'A nearby need matches your skills',
        body: `${need.title} (${need.category}) is near you.`,
        need_id: need.id,
        actor_profile_id: user.id,
      }))
      await admin.from('notifications').insert(notifications)
      await admin.from('needs').update({ match_status: matchSource === 'ai' ? 'matched' : 'fallback', matched_at: new Date().toISOString() }).eq('id', need.id)
    } else {
      await admin.from('needs').update({ match_status: 'no_matches', matched_at: new Date().toISOString() }).eq('id', need.id)
    }

    return Response.json({ need: { id: need.id }, match: { notified: matches.length, source: matches.length ? matchSource : 'none' } }, { headers: corsHeaders })
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error'
    return Response.json({ error: message }, { status: 500, headers: corsHeaders })
  }
})
