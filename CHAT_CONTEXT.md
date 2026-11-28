# Neighborhood Needs Board - Chat Context

## Workspace
- **Repo/workspace**: `C:\Users\mvall\OneDrive\Desktop\software\Hackathon\CSC Winter Sparkathon`
- **App root**: `neighborhood-needs/`
- **Spec**: `.plans/neighborhood-needs-board-spec.md`
- **Stack**: React 19, Vite, TypeScript, Tailwind CSS v4, Supabase Auth/Postgres/Realtime/RPC, Groq, Leaflet+OSM, `vite-plugin-pwa`, Phosphor icons.

## Environment / Secrets (redacted)
`neighborhood-needs/.env.local` and `.env.example` require:
- `VITE_SUPABASE_URL=https://kzywhzovcjzjzgknaoht.supabase.co`
- `VITE_SUPABASE_ANON_KEY=<redacted>`
- `VITE_GROQ_API_KEY=<redacted>`

**Security note**: `.env.local` currently contains real Supabase anon and Groq keys in the workspace; treat as exposed/rotate if shared. Do not commit secrets.

## Supabase Setup
- Run `neighborhood-needs/supabase/schema.sql` in Supabase SQL Editor.
- If schema cache issue: `notify pgrst, 'reload schema';`
- Enable Email magic link; add redirect URL `http://localhost:5173`.
- For Google auth: enable Google provider in Supabase Auth, configure Google client ID/secret, add redirect URLs.

## What Was Built (prior + this chat context)
- MVP app scaffolded in `neighborhood-needs/` with auth/profile gate, feed/filters, post need with AI analyze, need detail/claim, claim detail with Leaflet map+realtime chat, completion+rating, notifications, offline post queue/sync, PWA config.
- Groq browser-direct calls via `VITE_GROQ_API_KEY` in `src/lib/ai.ts`, `src/components/needs/PostNeedForm.tsx`, `src/hooks/useOfflineSync.ts`.
- UI revamp with design tokens in `src/index.css`; major pages/components redesigned.
- Realtime NotificationBell fix: unique channel per instance and safe effect/cleanup.

## Major Changes in This Chat

### 1. Topography Background Integration
- Installed deps: `motion`, `@animate-ui/react`, `clsx`, `tailwind-merge`.
- Added `@/*` alias in `tsconfig.app.json` (`paths: {"@/*":["./src/*"]}`) and `vite.config.ts` (`@ -> src`, `import.meta.dirname`).
- Added `src/lib/utils.ts` with `cn`.
- Added `src/components/ui/backgrounds-topography.tsx` (user-provided Topography component; minor TS unused var fix).
- Added `src/components/ui/TopographyBackdrop.tsx` as shared fixed backdrop.
- Wired backdrop into `AppShell`, `Login`, `ProfileSetup`, `AuthGate` loading screen.
- Replaced old ambient orb/grid background.

### 2. Dark Mode Background / Sky Blue Theme
- Converted theme to dark sky-blue tokens, then added light/dark theme system.
- `src/lib/theme.ts`: stored theme (`nnb_theme`), `applyTheme`, `setTheme`, `toggleTheme`, `initTheme`, meta theme-color update.
- `src/main.tsx`: calls `initTheme()` before render.
- `src/index.css`: dark/light CSS vars; shadcn-compatible vars (`--background`, `--foreground`, `--muted`, `--primary`, etc.) and Tailwind `@theme inline` mappings; glass surfaces/buttons/inputs.
- `TopographyBackdrop` observes `data-theme`, updates line/overlay vars, remounts canvas by key.

### 3. Google Auth
- `src/components/auth/LoginForm.tsx`: added “Continue with Google” via `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })`; kept magic link.

### 4. Demo Mode / Seeded Profiles & Tasks
- `src/lib/demoData.ts`: `DEMO_PROFILE` (Alex D.) and 4 demo `SafeNeed` items with poster profiles, categories, urgency, distance, own/nearby cases.
- `src/hooks/useAuth.tsx`: demo mode via `localStorage` key `nnb_demo_mode`; exports `isDemoMode/enableDemoMode/disableDemoMode`; context includes `isDemo`; demo session/profile bypass Supabase auth/profile fetch; demo sign-out clears flag.
- `src/pages/Login.tsx`: “Try demo mode” button.
- `src/pages/Home.tsx`: demo mode loads/filters demo needs locally; no Supabase RPC/realtime in demo; badge shows “Demo mode”.

### 5. Expandable Tabs Theme Toggle
- Installed: `usehooks-ts`, `lucide-react`, `framer-motion`.
- Added `src/components/ui/expandable-tabs.tsx` (user-provided component). Adjustments: `import type { LucideIcon }`, `type: "spring" as const`, added optional controlled `selected?: number | null` prop for theme sync, `whitespace-nowrap` on label.
- `src/components/layout/AppShell.tsx`: replaced old theme button with `ExpandableTabs` using lucide `Sun`/`Moon`; selecting sets light/dark theme.

## Important Files
- `neighborhood-needs/src/components/ui/backgrounds-topography.tsx` - topography canvas/WebGL background.
- `neighborhood-needs/src/components/ui/TopographyBackdrop.tsx` - themed fixed backdrop wrapper.
- `neighborhood-needs/src/components/ui/expandable-tabs.tsx` - animated expandable tabs; used for theme toggle.
- `neighborhood-needs/src/lib/theme.ts` - theme persistence/apply.
- `neighborhood-needs/src/lib/demoData.ts` - demo profile/needs seed.
- `neighborhood-needs/src/hooks/useAuth.tsx` - auth + demo mode.
- `neighborhood-needs/src/components/auth/LoginForm.tsx` - Google OAuth + magic link.
- `neighborhood-needs/src/pages/Login.tsx` - landing/login with demo button.
- `neighborhood-needs/src/pages/Home.tsx` - demo data path and filters.
- `neighborhood-needs/src/components/layout/AppShell.tsx` - shell, nav, theme tabs.
- `neighborhood-needs/src/index.css` - theme tokens, component classes, shadcn token mapping.
- `neighborhood-needs/vite.config.ts` - alias `@`, PWA config; uses `import.meta.dirname`.
- `neighborhood-needs/tsconfig.app.json` - `@/*` path alias.

## Commands / Verification
- `npm install motion @animate-ui/react clsx tailwind-merge`
- `npm install usehooks-ts lucide-react framer-motion`
- `npm run build` - passes after changes (PWA generates `dist/sw.js`, `dist/workbox-*.js`; chunk size warning remains).

## Known Issues / Blockers
- Supabase must be properly configured for real auth/data: correct API URL, schema applied, redirect URLs/providers configured.
- User previously asked to ignore sign-in; demo mode allows UI exploration without Supabase auth.
- Google auth requires Supabase Google provider config.
- Large JS chunk warning from Vite build; not blocking.
- Workspace has many unrelated/untracked user files outside project; avoid broad git operations.

## User Requests Captured
- Build Neighborhood Needs Board PWA per spec.
- Don’t worry about signing in for now.
- Remake UI using provided `TopographyBackground`; make landing/all pages use it.
- Fix Vite `__dirname` native config warning.
- Make background dark mode; then sky blue theme.
- Add Google auth.
- Add demo profiles and tasks.
- Add dark mode and light mode toggle using provided `ExpandableTabs` component.
- Create a `.md` with all chat context (this file).
