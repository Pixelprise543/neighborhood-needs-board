import { z } from 'zod'
import { NEED_CATEGORIES, NEED_URGENCIES, type ExtractedNeed } from '../types/domain'

const extractedSchema = z.object({
  category: z.enum(NEED_CATEGORIES),
  urgency: z.enum(NEED_URGENCIES),
  required_skills: z.array(z.string()).default([]),
  required_items: z.array(z.string()).default([]),
  time_window: z.string().default(''),
  estimated_duration_minutes: z.coerce.number().int().positive().default(60),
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

async function groqJson(system: string, user: unknown) {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY
  if (!apiKey) throw new Error('Missing VITE_GROQ_API_KEY')
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'system', content: system }, { role: 'user', content: JSON.stringify(user) }],
      temperature: 0.1,
      response_format: { type: 'json_object' },
    }),
  })
  if (!res.ok) throw new Error(`Groq error: ${await res.text()}`)
  const completion = await res.json()
  const content = completion?.choices?.[0]?.message?.content ?? '{}'
  return JSON.parse(content)
}

export async function extractNeed(title: string, description: string): Promise<ExtractedNeed> {
  const raw = await groqJson(EXTRACT_PROMPT, { title, description })
  return extractedSchema.parse(raw)
}

export async function matchVolunteers(need: ExtractedNeed, volunteers: Array<{ id: string; tags: string[]; past_claims: string[]; distance_km: number }>) {
  const raw = await groqJson(MATCH_PROMPT, { need, volunteers })
  const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.matches) ? raw.matches : []
  return arr as Array<{ volunteer_id: string; match_score: number; reason: string }>
}
