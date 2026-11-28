# Neighborhood Needs Board

PWA for neighbors to post local needs and match with nearby volunteers. Built for CSC Winter Sparkathon.

## Stack
- React 19 + Vite + TypeScript + Tailwind CSS v4
- Supabase Auth, Postgres, Realtime, Edge Functions
- Groq (server-side via Supabase Edge Functions)
- Leaflet + OpenStreetMap
- vite-plugin-pwa

## Setup

### 1. Install
```bash
npm install
```

### 2. Environment
Copy `.env.example` to `.env.local`:
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Supabase schema
Run `supabase/schema.sql` in Supabase SQL Editor.

### 4. Supabase Auth
- Enable Email magic link.
- Add redirect URLs: `http://localhost:5173`, your Vercel URL.

### 5. Groq key
This build uses client-side Groq calls for hackathon/demo speed. Add your Groq key to `.env.local`:
```env
VITE_GROQ_API_KEY=your_groq_api_key
```
Note: `VITE_` keys are exposed in browser builds. For production, move Groq calls back to a server-side proxy.

### 6. Run
```bash
npm run dev
npm run build
npm run preview
```

## Notes
- Demo build: Groq is called directly from the browser using `VITE_GROQ_API_KEY`.
- Canonical schema is corrected from draft prompt for privacy, RLS, and race handling.
- Exact locations are only exposed to active claim participants via gated RPC.
- Offline support queues need posts only; other actions require connectivity.
