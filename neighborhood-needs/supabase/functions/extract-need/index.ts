import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { z } from 'https://esm.sh/zod@3.23.8'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const ExtractedSchema = z.object({
  category: z.enum(['ride', 'errand', 'childcare', 'tech_help', 'tool_lending', 'cooking', 'other']),
  urgency: z.enum(['low', 'medium', 'high', 'emergency']),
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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const auth = req.headers.get('Authorization')
    if (!auth) return Response.json({ ok: false, error: 'Missing auth' }, { status: 401, headers: corsHeaders })

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: auth } },
    })
    const { data: { user }, error: userErr } = await supabase.auth.getUser()
    if (userErr || !user) return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401, headers: corsHeaders })

    const { title, description } = await req.json()
    if (!title || typeof title !== 'string') return Response.json({ ok: false, error: 'Title required' }, { status: 400, headers: corsHeaders })

    const groqKey = Deno.env.get('GROQ_API_KEY')
    if (!groqKey) return Response.json({ ok: false, error: 'GROQ_API_KEY not configured' }, { status: 500, headers: corsHeaders })

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${groqKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: Deno.env.get('GROQ_MODEL') ?? 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: EXTRACT_PROMPT },
          { role: 'user', content: JSON.stringify({ title, description: description ?? '' }) },
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' },
      }),
    })
    if (!groqRes.ok) {
      const text = await groqRes.text()
      return Response.json({ ok: false, fallback: true, error: `Groq error: ${text.slice(0, 200)}` }, { status: 502, headers: corsHeaders })
    }
    const completion = await groqRes.json()
    const content = completion?.choices?.[0]?.message?.content ?? '{}'
    const parsed = ExtractedSchema.safeParse(JSON.parse(content))
    if (!parsed.success) return Response.json({ ok: false, fallback: true, error: 'Invalid AI output' }, { status: 502, headers: corsHeaders })
    return Response.json({ ok: true, extracted: parsed.data, source: 'ai' }, { headers: corsHeaders })
  } catch (e) {
    return Response.json({ ok: false, fallback: true, error: e instanceof Error ? e.message : 'Unknown error' }, { status: 500, headers: corsHeaders })
  }
})
