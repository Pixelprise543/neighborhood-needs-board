# Neighborhood Needs Board — Implementation Spec

## Status
- **Type**: Implementation-ready product/engineering spec
- **Target**: CSC Winter Sparkathon, deploy-ready PWA
- **Date**: 2026-11-26
- **Workspace**: `C:\Users\mvall\OneDrive\Desktop\software\Hackathon\CSC Winter Sparkathon`
- **Delivery mode**: Spec only (no implementation in this interview run)

## 1. Summary

Neighborhood Needs Board is a mobile-first PWA where neighbors post everyday needs and nearby volunteers claim and fulfill them. The product combines a realtime local feed, structured AI-assisted need posting, volunteer matching, claim coordination chat, completion confirmation, and mutual ratings.

This spec preserves the prompt’s intent and core user flow while correcting schema/security/privacy gaps required for a functional, deploy-ready MVP.

### Core demo path
1. User signs in with Supabase magic link.
2. User completes profile setup (display name, location with manual ZIP fallback, volunteer tags).
3. User posts “Need ride to clinic Thursday 10am”.
4. AI extraction structures the need; server-side matching finds nearby relevant volunteers.
5. Matched volunteers receive in-app realtime notifications/inbox entries.
6. A volunteer claims the need; poster sees claimant card; claim detail opens with gated map + realtime chat.
7. Both parties confirm completion; both can rate later; volunteer skill confidence updates from received volunteer ratings.

## 2. Goals / Non-Goals

### Goals
- Deliver a **deploy-ready** MVP with core flow fully functional.
- Keep stack within free tiers: React 18 + Vite + TS + Tailwind, Supabase, Groq, Leaflet/OSM, Vercel.
- Preserve prompt’s visual constraints: utilitarian, light-only, no gradients, no purple.
- Enforce **strict location privacy**: exact coordinates visible only to involved claim participants while claim is active.
- Make AI useful but non-blocking: extraction/matching failures fall back gracefully.
- Handle critical edge cases: empty feed, AI failure, no nearby volunteers, claim race, offline post queue.

### Non-Goals
- Native mobile apps.
- Background Web Push when app closed.
- Full SMS/OTP phone verification (phone captured only, unverified).
- Continuous rematching on profile/location changes.
- Rich chat (attachments, typing indicators, read receipts, edits/deletes).
- Moderation/admin dashboard, reporting/blocking system.
- Automatic need expiry/background cron.
- Automated test suite/CI beyond basic build/typecheck/smoke checklist.

## 3. Key Product Decisions (Interview Resolutions)

| Area | Decision | Rationale |
|---|---|---|
| AI key | **Supabase Edge Function proxy**, authed | Do not expose Groq key in browser. |
| Identity | **`profiles.id = auth.uid()`** | Simple ownership/RLS. |
| Notifications | **In-app realtime + persistent inbox** | Realtime while online; inbox catches missed events. |
| Schema fidelity | **Corrected canonical schema** | Prompt schema is draft; deployable correctness wins. |
| Location privacy | **Exact to involved users only** | Distance/approx pre-claim; exact map only active claim participants. |
| Feed proximity | **Saved profile location**, include own needs marker | Stable, simple; no GPS prompt on every feed load. |
| Matching | **Top matches notified, no auto-claim** | Preserves volunteer choice and AI value. |
| Skills model | **One row per skill tag** | Supports per-skill confidence. |
| Claim lifecycle | **Single active claimant** | Claim creates active claim immediately; need becomes claimed. |
| Chat | **Messages table + Realtime** | Persistent, refresh-safe. |
| Completion | **Both confirm, then complete** | Prevents unilateral completion. |
| Ratings | **Both rate after completion, rate later allowed** | Mutual accountability; no forced immediate rating. |
| Location enforcement | **Strict RLS/views/RPC** | App-level hiding insufficient. |
| Phone | **Capture only, no verify** | Scope/cost control. |
| Location fallback | **Manual ZIP fallback** | Geolocation/Nominatim can fail. |
| Notification creation | **Server-side Edge Function** | Prevent spoofing; reliable lifecycle events. |
| Notification events | **Key lifecycle events** | Match, claimed, cancelled, completion requested/completed, rating received. |
| Post-claim access | **Read-only after close** | Chat readable, no new messages; exact map hidden. |
| Race rule | **Partial unique active claim + atomic RPC** | DB-enforced single claimant. |
| Radius | **Default 2km, slider 1-10km, CTA expands 2→5→10** | Matches edge case. |
| Distance compute | **Postgres RPC computes distance** | No raw coord leakage. |
| Need location | **Default profile, editable pin** | Needs may occur away from home. |
| Deploy scope | **Local + deploy-ready** | No assumption of credentials/push access. |
| Supabase workflow | **CLI for functions/secrets, SQL editor for schema** | Matches prompt intent with practical function deploy. |
| Map tiles | **OSM default + attribution** | No key; document fair-use. |
| Safety baseline | **Basic guardrails** | No PII in chat warning, length limits, cancel/report-not-in-MVP documented. |
| Claim permissions | **Strict roles, reversible** | Poster cannot claim own need; volunteer can withdraw; poster can cancel. |
| Inbox UX | **Bell + `/notifications`** | Unread count/read state. |
| AI analyze flow | **Optional, re-check on submit** | Manual fallback always available. |
| Need detail/edit | **`/needs/:id`, limited edit while open** | Volunteers inspect before claim; poster manages open need. |
| Schema additions | **Minimal necessary additions** | messages, notifications, minimal lifecycle/extraction fields. |
| Skill opt-in | **Tags opt-in, retain history** | Removing tag disables matching by active tags; keep confidence row/history. |
| Completion state | **Explicit flags/timestamps on claim** | No inference from ratings. |
| Geocoding path | **Client direct + graceful fallback** | Simple; document Nominatim limits. |
| Verification | **Build + typecheck + smoke** | Deploy-ready confidence without full test suite. |
| Profile visibility | **Minimal public profile** | Display name, tags, reputation aggregate; hide PII/coords. |
| User identity | **First name + last initial** | Human, low PII. |
| Match timing | **Post-time only** | No continuous rematching. |
| Pre-claim location | **Approx area + distance** | Exact only after active claim. |
| Rating deferral | **Rate later from claim detail** | No rating = no skill update. |
| Need expiry | **Manual + informational time window** | No auto-expiry in MVP. |
| Function split | **Two edge functions** | `extract-need` and `create-need-and-match` (or equivalent). |
| Claim transaction | **Atomic RPC** | `claim_need` handles race. |
| Route access | **Participant-gated `/claim/:claimId`** | Uninvolved users redirected/not found. |
| Post+match feedback | **Sync enough for feedback** | Wait for edge function result with loading state. |
| Claim visibility | **Realtime remove + claimant card** | Feed updates immediately. |
| Feed access | **RPC/view only for feed** | No direct open-needs table read exposing coords. |
| Profile fields | **Minimal required fields** | No bio/availability. |
| Inbox read behavior | **Unread until opened/clicked** | Toast on in-app realtime insert. |
| Messages schema | **Simple claim chat** | No edits/deletes/read receipts. |
| Offline queue UX | **Pending local state** | Retry/discard on permanent failure. |
| Extras | **No extras, stick to prompt** | No seed/CI/custom branding beyond basics. |

## 4. Architecture

### 4.1 High-level
```text
React PWA (Vite + Tailwind + React Router)
  ├─ Supabase Auth (magic link)
  ├─ Supabase Postgres (profiles, needs, volunteer_skills, claims, ratings, messages, notifications)
  ├─ Supabase RPC (safe feed, claim/complete/cancel/rate, profile/public aggregates)
  ├─ Supabase Realtime (needs safe feed changes via table or channel strategy, claims, messages, notifications)
  ├─ Supabase Edge Functions (extract-need, create-need-and-match)
  ├─ Groq Llama 3.3 70B (server-side only)
  ├─ Nominatim (client direct geocode/reverse geocode, graceful fallback)
  └─ Leaflet + OSM tiles (claim map, optional need location picker)
```

### 4.2 Security boundaries
- **Browser**: never sees `GROQ_API_KEY`. Uses anon Supabase key only.
- **Supabase Edge Functions**: hold `GROQ_API_KEY`; require authenticated JWT; use service role only where necessary for cross-user notifications.
- **Database**: strict RLS. Raw `profiles.lat/lng/email/phone` and `needs.lat/lng` are not publicly readable. Feed uses safe RPC/view.
- **Realtime**: subscriptions filtered by user/claim and protected by RLS where postgres changes are used.

### 4.3 Key data flows

#### A. Auth + profile setup
1. User enters email on `/login`.
2. Supabase sends magic link.
3. Auth callback/session established.
4. `AuthGate` checks `profiles` row by `auth.uid()`.
5. If missing/incomplete, route to `/profile-setup`.
6. Profile setup attempts browser geolocation; on failure user enters ZIP/manual location and client geocodes via Nominatim.
7. Save upserts profile and upserts selected `volunteer_skills` rows.

#### B. Post need + AI extraction + matching
1. User enters title/description.
2. Optional “Analyze with AI” calls `extract-need` Edge Function.
3. User edits/confirms fields.
4. On submit, client creates need record only after validation. Preferred pattern: client inserts minimal need as `open` with safe defaults, then invokes `create-need-and-match` for extraction/match/notifications; or uses a single transactional RPC/edge flow. Spec chooses **two-function split**:
   - `extract-need`: pure extraction, no DB writes.
   - `create-need-and-match`: validates auth, accepts need draft + user-edited fields, performs final extraction if stale/missing, persists AI metadata, computes candidates, calls Groq match/fallback, inserts notifications, returns result.
5. Client waits for response with loading state.
6. UI shows need created and match feedback (`N volunteers notified` / fallback used / no nearby volunteers).

#### C. Feed
1. Feed calls `get_nearby_needs(radius_km, category?, urgency?, limit, cursor?)` RPC.
2. RPC uses requester’s saved profile location, computes distance in SQL, returns safe fields only.
3. Realtime subscription refreshes feed on relevant need changes; claimed needs disappear from open feed.

#### D. Claim
1. Volunteer opens `/needs/:id` safe detail.
2. Clicks Claim -> client calls `claim_need(need_id)` RPC.
3. RPC atomically checks need is open, inserts active claim, updates need to claimed, creates poster notification.
4. Success returns claim id; UI navigates to `/claim/:claimId`.
5. Race loser receives conflict error -> toast “Someone else claimed this”.

#### E. Chat
1. `/claim/:claimId` loads claim participant data via authorized RPC/query.
2. Messages fetched from `messages` table.
3. Realtime postgres changes subscription filtered by `claim_id`.
4. Send inserts message; RLS allows only active/closed involved participants per policy.

#### F. Completion + rating
1. Either participant clicks “Mark Complete”.
2. `confirm_claim_completion(claim_id)` sets requester confirmation timestamp.
3. If both confirmed, RPC sets claim completed, need completed, creates completion notifications/rating prompts.
4. Rating modal opens; user may dismiss.
5. Later, claim detail shows pending rating CTA.
6. `submit_rating(claim_id, score, note)` inserts rating; if recipient is volunteer, updates relevant `volunteer_skills.confidence_score`.

## 5. Corrected Data Model (Canonical)

> The prompt’s SQL is treated as **draft intent**. The schema below is canonical for implementation. Deviations are intentional and documented in §15.

### 5.1 Enums
```sql
create type need_category as enum ('ride','errand','childcare','tech_help','tool_lending','cooking','other');
create type need_urgency as enum ('low','medium','high','emergency');
create type need_status as enum ('open','matched','claimed','completed','cancelled');
create type claim_status as enum ('active','completed','cancelled'); -- pending removed; single active claimant
create type notification_type as enum (
  'need_match','need_claimed','claim_cancelled','completion_requested','need_completed','rating_received'
);
```

### 5.2 Tables

#### `profiles`
```sql
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  phone text unique,
  display_name text not null check (char_length(trim(display_name)) between 2 and 60),
  zip text not null,
  lat double precision not null,
  lng double precision not null,
  location_label text, -- optional coarse label, e.g. ZIP/city
  tags text[] not null default '{}', -- active opt-in tags
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Notes:
- `display_name` uses “First name + last initial” convention in UI validation/copy; DB stores resulting string.
- Exact lat/lng private; never exposed by public feed RPC.
- Email/phone private.

#### `volunteer_skills`
```sql
create table volunteer_skills (
  profile_id uuid not null references profiles(id) on delete cascade,
  skill_tag text not null,
  confidence_score double precision not null default 0.5 check (confidence_score >= 0 and confidence_score <= 1),
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (profile_id, skill_tag)
);
```

Notes:
- One row per skill tag. Removing tag from profile sets `is_active=false` (retain history); re-adding sets active and preserves confidence.

#### `needs`
```sql
create table needs (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 4 and 120),
  description text check (description is null or char_length(description) <= 1000),
  category need_category not null,
  urgency need_urgency not null,
  lat double precision not null,
  lng double precision not null,
  zip text not null,
  location_label text,
  time_window text,
  estimated_duration_minutes int check (estimated_duration_minutes is null or estimated_duration_minutes > 0),
  required_skills text[] not null default '{}',
  required_items text[] not null default '{}',
  ai_extracted boolean not null default false,
  ai_extract_raw jsonb, -- optional minimal debug payload; no PII beyond need content
  match_status text not null default 'pending' check (match_status in ('pending','matched','fallback','no_matches','failed')),
  matched_at timestamptz,
  status need_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Notes:
- Exact location private. Public feed gets distance and coarse area via RPC.
- `status='matched'` may be set when notifications sent but still open; once claimed becomes `claimed`.

#### `claims`
```sql
create table claims (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references needs(id) on delete cascade,
  volunteer_id uuid not null references profiles(id) on delete cascade,
  status claim_status not null default 'active',
  claimed_at timestamptz not null default now(),
  poster_confirmed_at timestamptz,
  volunteer_confirmed_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancelled_by uuid references profiles(id),
  cancel_reason text check (cancel_reason is null or char_length(cancel_reason) <= 300),
  unique (need_id, volunteer_id)
);

create unique index claims_one_active_per_need_idx
  on claims (need_id)
  where status = 'active';
```

Notes:
- Enforces single active claimant.
- Completion timestamps are explicit.

#### `messages`
```sql
create table messages (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references claims(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index messages_claim_created_idx on messages (claim_id, created_at);
```

#### `notifications`
```sql
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type notification_type not null,
  title text not null,
  body text not null,
  need_id uuid references needs(id) on delete cascade,
  claim_id uuid references claims(id) on delete cascade,
  actor_profile_id uuid references profiles(id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_created_idx on notifications (user_id, created_at desc);
create index notifications_user_unread_idx on notifications (user_id) where read_at is null;
```

#### `ratings`
```sql
create table ratings (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references claims(id) on delete cascade,
  from_profile_id uuid not null references profiles(id) on delete cascade,
  to_profile_id uuid not null references profiles(id) on delete cascade,
  score int not null check (score between 1 and 5),
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (claim_id, from_profile_id),
  check (from_profile_id <> to_profile_id)
);
```

### 5.3 Supporting indexes
```sql
create index needs_status_created_idx on needs (status, created_at desc);
create index needs_poster_idx on needs (poster_id, created_at desc);
create index claims_volunteer_idx on claims (volunteer_id, claimed_at desc);
create index profiles_tags_gin on profiles using gin (tags);
```

## 6. RLS, Privacy, and Authorized Access

### 6.1 Principles
- Default deny. Enable RLS on all tables.
- No public/raw access to exact profile/need coordinates.
- Use RPCs/views for safe feed and participant detail.
- Edge Functions using service role must validate JWT user and enforce business rules.

### 6.2 Table policies (intent)

#### `profiles`
- `select_own`: user can select own full row.
- `insert_own`: `id = auth.uid()`.
- `update_own`: `id = auth.uid()`.
- No public select policy. Public profile info exposed via `get_public_profiles` RPC or `public_profiles` view with safe columns: `id, display_name, tags, avg_rating, rating_count, completed_helps`.

#### `volunteer_skills`
- `select_own` only. Aggregate/public skill display not required; tags on public profile are enough.
- `insert/update/delete_own` where `profile_id = auth.uid()`.

#### `needs`
- `select_owner`: poster can select full own need.
- `select_involved_active_claim`: participants in active claim can select need full row (for claim detail map).
- No broad select for open needs. Feed/detail-before-claim uses safe RPC `get_nearby_needs` / `get_need_safe_detail`.
- `insert_own`: `poster_id = auth.uid()`.
- `update_owner_open_limited`: poster can edit/cancel while open; state transitions constrained by RPC preferred.

#### `claims`
- `select_participant`: `volunteer_id = auth.uid()` or poster of need.
- `insert`/`update` through RPC only preferred; if direct policies used, enforce participant and status transitions carefully.

#### `messages`
- `select_participant`: claim participant can read.
- `insert_participant_active`: only participant, only if claim active; `sender_id = auth.uid()`.
- No update/delete policies.

#### `notifications`
- `select_own`: `user_id = auth.uid()`.
- `update_own_read`: user can set `read_at` on own notifications.
- Insert only by service role/edge/RPC.

#### `ratings`
- `select_participant`: rater or recipient.
- `insert_participant_completed`: only claim participant, claim completed, one per rater, target is other participant.

### 6.3 Safe RPCs / Views

| RPC/View | Auth | Purpose | Returns safe fields |
|---|---|---|---|
| `get_my_profile()` | user | Own profile bootstrap | full own profile |
| `upsert_my_profile(...)` | user | Create/update profile | profile |
| `get_nearby_needs(radius_km, filters...)` | user | Feed | need id/title/desc snippet/category/urgency/status/time/distance_km/zip_or_area_label/created_at/poster public card/claim_count or claimed flag; **no exact lat/lng** |
| `get_need_safe_detail(need_id)` | user | Pre-claim detail | safe need fields + approx area + distance + poster public card + claimability |
| `get_claim_detail(claim_id)` | participant | Claim detail | claim, need, participant cards; exact coords only if claim active |
| `claim_need(need_id)` | user | Atomic claim | claim + need status |
| `cancel_claim(claim_id, reason?)` | participant | Volunteer withdraw/poster cancel as allowed | updated claim/need |
| `confirm_claim_completion(claim_id)` | participant | Set confirmation flags | claim state |
| `submit_rating(claim_id, score, note)` | participant | Insert rating + skill update | rating |
| `mark_notification_read(notification_id)` | user | Read state | notification |

Implementation note: SECURITY DEFINER RPCs must set `search_path` and verify `auth.uid()`.

## 7. Edge Functions (Supabase)

### 7.1 `extract-need`
- **Auth**: required JWT.
- **Input**: `{ title: string, description?: string }`.
- **Behavior**: call Groq with `EXTRACT_PROMPT`; validate JSON shape with Zod; clamp/normalize enums.
- **Output**: `{ ok: true, extracted: ExtractedNeed, source: 'ai' }` or `{ ok: false, fallback: true, error: '...' }`.
- **No DB writes**.
- **Rate guard**: basic per-user in-memory/window best-effort; return 429 with friendly message.

### 7.2 `create-need-and-match`
- **Auth**: required JWT.
- **Input**:
```ts
{
  title: string;
  description?: string;
  category: NeedCategory;
  urgency: NeedUrgency;
  time_window?: string;
  estimated_duration_minutes?: number | null;
  required_skills?: string[];
  required_items?: string[];
  lat: number; lng: number; zip: string; location_label?: string;
  ai_extracted?: boolean;
  ai_extract_raw?: unknown;
  force_reextract?: boolean;
}
```
- **Behavior**:
  1. Validate user profile exists and is complete.
  2. Validate need fields.
  3. If `force_reextract` or stale extraction, call Groq extract; on failure keep user-provided/manual fields and mark `ai_extracted=false`.
  4. Insert need as `open` (`match_status='pending'`).
  5. Query candidate volunteers: active tags overlap category/skills, within requester-selected/default radius? Use need location/profile distance; exclude poster; exclude users without active tags. Limit candidate count (e.g. 25).
  6. Call Groq `MATCH_PROMPT`; on failure/invalid output run deterministic fallback ranking: score = tag overlap + distance decay + confidence + rating/completions.
  7. Insert notifications for top N (max 5) unique volunteers, type `need_match`.
  8. Update need `match_status`, `matched_at`, `status` remains `open` or becomes `matched` (spec: keep `status='open'` for feed simplicity; use `match_status/matched_at` for metadata). Prefer **keep `status='open`**.
  9. Return created need + match summary.
- **Output**:
```ts
{ need: Need; match: { notified: number; source: 'ai'|'fallback'|'none'; volunteer_ids?: string[] } }
```

### 7.3 Secrets / config
- Supabase function secrets: `GROQ_API_KEY`.
- Optional: `GROQ_MODEL=llama-3.3-70b-versatile`.
- Never expose service role key to client.

## 8. Routes and UI

### 8.1 Routes
| Route | Access | Purpose |
|---|---|---|
| `/login` | public | Magic link sign-in |
| `/auth/callback` | public | Supabase auth callback handler |
| `/profile-setup` | authed, incomplete profile allowed | Create/update profile |
| `/` | authed + profile complete | Home feed, filters, inbox bell, FAB |
| `/post-need` | authed + profile complete | Create need with AI assist |
| `/needs/:id` | authed + profile complete | Safe need detail, claim CTA, poster edit/cancel if open |
| `/claim/:claimId` | authed + participant only | Claim detail/chat/completion/rating |
| `/notifications` | authed + profile complete | Persistent inbox |

### 8.2 Global UI constraints
- Light mode only.
- Primary `green-600`; backgrounds white/gray-100; text gray-900/600/400; borders gray-200/300.
- Urgency only: red-600 emergency, orange-500 high, amber-500 medium, green-600 low.
- `shadow-sm`/`shadow`, `rounded-lg`, `rounded-full` for pills/badges.
- System font stack. No gradients, no purple.
- Mobile-first, responsive desktop.
- Basic a11y: labels, focus visible, keyboard reachable controls, semantic landmarks/headings, contrast, aria-live for toasts/realtime updates.

### 8.3 Key screens

#### Login
- Email input, submit button.
- Success state: “Check your email for a magic link.”
- Errors: invalid email, Supabase error, rate limit.

#### Profile Setup
- Display name (first name + last initial helper text).
- Location: “Use my location” button + manual ZIP/city fallback input + “Lookup ZIP”.
- Show resolved ZIP/location label; do not show raw lat/lng.
- Tag checkboxes: Car/Driver, Tools, Childcare, Tech Help, Cooking, Errands.
- Optional phone (unverified, helper “optional, not shared publicly”).
- Save upserts profile and active skill rows.

#### Home Feed
- Top bar: app name, bell with unread count, profile/menu.
- Filters: category chips, urgency chips, radius slider 1–10km default 2km.
- Sections/tabs: Nearby Open Needs; My Needs; My Claims. (Satisfies “open + own/claimed status”.)
- Need card: urgency badge, category, title, short description, approx area/ZIP label, distance, time window, status/claim state, poster public card.
- Empty state: “No needs nearby. Be the first to post one!” + FAB.
- No-nearby CTA expands radius 2→5→10.
- FAB “Post Need”.

#### Need Detail (`/needs/:id`)
- Safe pre-claim view: full description, required skills/items, time window, duration, approx area map/circle (no exact pin), distance.
- Poster actions while open: Edit, Cancel.
- Volunteer action: Claim (disabled if own need/claimed/not eligible).
- If claimed by current user, link to claim detail.

#### Post Need
- Title + description.
- “Analyze with AI” optional.
- AI suggestion panel: category, urgency, time window, estimated duration, required skills/items; editable.
- Location picker: default profile location, editable pin/map or ZIP lookup.
- Submit: waits for create+match response; shows loading/progress.
- On AI failure: manual category/urgency selects visible; post still possible.

#### Claim Detail (`/claim/:claimId`)
- Participant-gated. States:
  - **active**: exact map showing need location + volunteer profile location; realtime chat; Mark Complete; Cancel/Withdraw.
  - **completion_pending**: shows who has confirmed; waiting indicator; allow other party to confirm.
  - **completed_readonly**: no exact map, read-only chat history, rating CTA if pending.
  - **cancelled_readonly**: no exact map, read-only chat history, cancellation info.
- No email/phone shown.
- Chat composer disabled/read-only after close with explanation.

#### Notifications
- List newest first, unread styling, timestamp, icon/type.
- Click marks read and deep-links to `/needs/:id` or `/claim/:claimId`.
- “Mark all read” optional small action if easy; not required.

#### Rating Modal
- 1–5 stars, optional note, submit/dismiss.
- Accessible from completion flow and pending rating CTA.

## 9. Component/Module Plan

```text
src/
  main.tsx
  App.tsx
  index.css
  lib/
    supabase.ts
    database.types.ts
    env.ts
    geo.ts            # haversine fallback client-side only for UI hints if needed; authoritative distance from RPC
    geocode.ts        # Nominatim direct + fallback
    ai.ts             # edge function invoke wrappers (not direct Groq)
    offlineQueue.ts   # IndexedDB pending posts
    realtime.ts
    format.ts
  hooks/
    useAuth.ts
    useProfile.ts
    useNeedsFeed.ts
    useNeedDetail.ts
    useCreateNeed.ts
    useClaim.ts
    useClaimChat.ts
    useNotifications.ts
    useRatings.ts
    useOfflineSync.ts
  components/
    layout/AppShell.tsx
    layout/AuthGate.tsx
    auth/LoginForm.tsx
    profile/ProfileSetupForm.tsx
    needs/NeedCard.tsx
    needs/NeedFilter.tsx
    needs/NeedDetail.tsx
    needs/PostNeedForm.tsx
    needs/LocationPicker.tsx
    claims/ClaimStatusPanel.tsx
    claims/ClaimChat.tsx
    claims/ClaimMap.tsx
    ratings/RatingModal.tsx
    notifications/NotificationBell.tsx
    notifications/NotificationList.tsx
    common/ToastProvider.tsx
    common/OfflineBanner.tsx
    common/EmptyState.tsx
    common/Badge.tsx
  pages/
    Login.tsx
    ProfileSetup.tsx
    Home.tsx
    PostNeed.tsx
    NeedDetailPage.tsx
    ClaimDetail.tsx
    Notifications.tsx
  types/
    domain.ts
supabase/
  schema.sql              # canonical corrected schema
  functions/
    extract-need/index.ts
    create-need-and-match/index.ts
```

## 10. State Machines

### Need
```text
open -> claimed      (atomic claim RPC)
open -> cancelled    (poster cancel)
claimed -> completed (both confirmations)
claimed -> open      (volunteer withdraw / poster cancels active claim? see below)
claimed -> cancelled (poster cancels need)
```

Rule: if volunteer withdraws from active claim, claim becomes `cancelled`, need returns to `open` unless poster also cancelled need. If poster cancels need, need becomes `cancelled` and active claim becomes `cancelled`.

### Claim
```text
active -> completed    (poster_confirmed_at && volunteer_confirmed_at)
active -> cancelled    (volunteer withdraw OR poster cancel)
```

No `pending` state in MVP.

### Rating
```text
not_submitted -> submitted (one-time per rater per claim)
```

### Offline post
```text
draft_local -> queued_local -> syncing -> synced | failed_permanent
```

## 11. AI Design

### 11.1 Extraction
- Use exact prompt shape intent from user prompt, but execute server-side.
- Validate output with Zod:
  - category/urgency enums
  - required_skills/items string arrays max reasonable length
  - time_window string
  - estimated_duration_minutes positive int or null
- On invalid AI output: return fallback error; UI enables manual category/urgency selection.

### 11.2 Matching
- Candidate query inputs: need lat/lng/category/required_skills, requester radius/default 5km for candidate search.
- Candidate compact payload to Groq:
```ts
{
  need: { category, urgency, required_skills, required_items, time_window, estimated_duration_minutes, lat, lng },
  volunteers: [{ id, tags, distance_km, completed_claims, avg_rating, confidence_for_category }]
}
```
- No emails, names, phone numbers, or exact addresses sent to Groq.
- Output validated as array of `{ volunteer_id, match_score, reason }`.
- Filter to known candidate IDs only; dedupe; sort by score; take top 5.
- Fallback deterministic score if Groq fails:
  - +3 tag overlap with category/required skills
  - +2 distance under 1km, +1 under 2km, +0.5 under 5km
  - +confidence_for_category (0-1)
  - +min(avg_rating/5,1)*0.5
  - +min(completed_claims,10)*0.05

### 11.3 AI metadata storage
- Store on `needs`: `category, urgency, required_skills, required_items, time_window, estimated_duration_minutes, ai_extracted, ai_extract_raw?, match_status, matched_at`.
- No separate match table in MVP.

## 12. Realtime, Notifications, and Inbox

### 12.1 Realtime publication
Add:
```sql
alter publication supabase_realtime add table needs;
alter publication supabase_realtime add table claims;
alter publication supabase_realtime add table messages;
alter publication supabase_realtime add table notifications;
```

### 12.2 Subscriptions
- **Feed**: subscribe to `needs` changes relevant to nearby/open or own needs; simplest MVP is refetch RPC on change with debounce.
- **Claim detail**: subscribe to `claims` by `id` and `messages` by `claim_id`.
- **Notifications**: subscribe to `notifications` filtered by `user_id=auth.uid()`.

### 12.3 Notification creation
Server-side only (Edge Function/RPC using service role). Events:
- `need_match`: to matched volunteers after post.
- `need_claimed`: to poster when claimed.
- `claim_cancelled`: to other participant.
- `completion_requested`: to other participant when one confirms.
- `need_completed`: to both participants when both confirmed.
- `rating_received`: to rated user after rating submitted.

Chat messages do **not** create inbox notifications in MVP; claim detail shows unread/chat state by simple last-open logic only if cheap, otherwise omit.

### 12.4 Toast behavior
- In-app realtime notification insert shows toast: “New match nearby…” / “Your need was claimed…”.
- Clicking toast or inbox row marks read and navigates.

## 13. Offline / PWA

### 13.1 PWA
- `vite-plugin-pwa`, `registerType: 'autoUpdate'`.
- Manifest as prompt, theme `#16a34a`, standalone.
- Icons: include placeholder `icon-192.png`, `icon-512.png` in `public/`.

### 13.2 Offline scope
- Cache app shell/static assets.
- Queue **need creation** only in IndexedDB.
- Claims/chat/ratings/completion/cancel require online; disable actions with clear message when offline.

### 13.3 Queue behavior
- If offline on Post Need submit, save validated draft + location + user-edit fields to IndexedDB.
- Show pending item in My Needs/local pending UI with “Pending sync” badge.
- On reconnect / app regain online: replay queue FIFO.
- Sync success: remove pending item, refetch My Needs, toast “Synced!”.
- Permanent failure (auth expired/validation/RLS): mark failed, keep payload, show “Sync failed” with Retry/Discard.

### 13.4 Service worker caching
- App shell: Workbox precache.
- Groq/Supabase: `NetworkOnly`.
- Nominatim: `StaleWhileRevalidate` with short cache; accept stale risk.
- OSM tiles: browser cache acceptable; optionally runtime cache with conservative expiration.

## 14. Critical Edge Cases

1. **Empty feed**: no open needs in radius -> empty state + FAB + expand-radius CTA.
2. **AI extraction fails**: Analyze shows error; manual category/urgency selects enabled; submit allowed.
3. **No volunteers in radius**: post succeeds; matching returns none; UI suggests expanding radius / no volunteers nearby message.
4. **Claim race**: atomic RPC + partial unique index; loser gets toast “Someone else claimed this”; feed refresh.
5. **Offline post**: IndexedDB queue, pending UI, replay on reconnect, “Synced!” toast.
6. **Geolocation denied/unavailable**: manual ZIP/city lookup fallback; block completion until location resolved.
7. **Nominatim rate limit/failure**: show retry + manual ZIP entry; do not crash.
8. **Stale AI after edits**: if title/description changed after analysis, submit path re-runs extract server-side or requires confirm; spec chooses server-side re-extract on submit when stale/missing.
9. **Duplicate rating**: unique `(claim_id, from_profile_id)`; UI shows already rated.
10. **Completion disagreement**: no auto-timeout; claim remains active/completion pending until both confirm or cancelled.
11. **Unauthorized claim detail access**: redirect home/not found.
12. **Realtime missed while offline**: persistent inbox and message fetch on load recover state.

## 15. Deviations from Prompt (Intentional)

| Prompt item | Deviation | Reason |
|---|---|---|
| `VITE_GROQ_API_KEY` + browser Groq calls | Groq behind Supabase Edge Functions | Secret exposure. |
| `profiles.id default gen_random_uuid()` | `profiles.id references auth.users(id)` | RLS/ownership correctness. |
| Exact SQL as-is | Canonical corrected schema | Fix constraints, privacy, lifecycle, chat/notifications. |
| `volunteer_skills.profile_id` PK | composite PK `(profile_id, skill_tag)` | Multiple skills per volunteer. |
| `claims.status` includes pending | active/completed/cancelled only | Single active claimant decision. |
| No messages table | add `messages` | Persistent chat requirement. |
| No notifications table | add `notifications` | Persistent inbox decision. |
| `needs_read_open` exposes open rows | safe RPC/view, no raw coords | Strict location privacy. |
| `profiles_read_all` | no public raw profile select; safe public profile RPC/view | PII/coords privacy. |
| Race constraint text | partial unique index on active claims | Valid SQL and enforceable. |
| Nominatim client-only assumption | client direct acceptable with fallback; documented limitation | Simplicity; proxy optional future improvement. |
| “Realtime notifications” | in-app realtime + inbox rows | Supabase Realtime is not push delivery. |

## 16. Verification / Done Criteria

### Required before “ready to deploy”
- `npm run build` passes.
- `npm run lint` passes if lint configured; if not configured, document absence.
- TypeScript check passes (`tsc --noEmit` or build typecheck).
- Manual smoke test on mobile viewport and desktop:
  1. Magic link login.
  2. First-time profile setup with manual ZIP fallback.
  3. Post need with AI analyze success.
  4. Post need with AI failure -> manual fields -> success.
  5. Matched volunteer sees inbox/toast.
  6. Volunteer claims; second volunteer gets race toast.
  7. Claim detail map visible only to participants while active.
  8. Realtime chat both ways.
  9. Both confirm completion; claim becomes read-only; map hidden.
  10. Both can rate later; duplicate rating blocked.
  11. Offline post queued and syncs on reconnect.
  12. Uninvolved user cannot access `/claim/:id`.

### Smoke test matrix
- Browsers: Chrome + Edge latest; mobile emulation.
- Network: online/offline toggle for post flow.
- Auth: fresh user, returning user, incomplete profile.

## 17. Deploy / Setup Runbook

### Local
1. `npm i`
2. Create `.env.local` with `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
3. Run Supabase SQL schema in SQL Editor.
4. Deploy Edge Functions with Supabase CLI and set `GROQ_API_KEY` secret.
5. `npm run dev`.

### Supabase
- Run canonical `supabase/schema.sql` in SQL Editor.
- Enable Realtime for `needs, claims, messages, notifications`.
- Auth: enable Email magic link; configure redirect URLs for local and Vercel.
- Edge Functions:
  - `supabase functions deploy extract-need`
  - `supabase functions deploy create-need-and-match`
  - `supabase secrets set GROQ_API_KEY=...`

### Vercel
- Import repo.
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- Build command `npm run build`, output `dist`.
- Add SPA rewrite/`vercel.json` as needed.

## 18. Risks / Future Improvements

- **Nominatim rate limits / browser header constraints**: direct client geocoding is simple but fragile at scale; future proxy/cache via Edge Function.
- **Realtime RLS complexity**: postgres_changes with strict RLS needs careful testing; fallback to refetch/poll if needed.
- **No Web Push**: matched volunteers only notified in-app/inbox.
- **No abuse reporting/blocking**: basic guardrails only.
- **No auto-expiry**: stale needs can accumulate.
- **Profile location is static**: feed relevance depends on saved profile location, not live movement.
- **Free-tier limits**: Groq/Supabase/Vercel quotas may affect demo; include graceful error states.

## 19. Implementation Notes for Builder Agent

- Do **not** expose Groq key in frontend env.
- Prefer RPCs for all sensitive state transitions: claim, cancel, confirm completion, submit rating, mark notification read.
- Keep direct table selects minimal and safe; never select raw `lat/lng` for feed/pre-claim.
- Validate all AI outputs with Zod before use.
- Ensure every state-changing UI has loading, success, error, and disabled/offline states.
- Use accessible buttons/inputs; no div-only click targets.
- Keep UI utilitarian and within color constraints.