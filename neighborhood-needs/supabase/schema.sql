-- Neighborhood Needs Board canonical schema (corrected from prompt draft)
-- Run in Supabase SQL Editor. Review before applying to production.

create extension if not exists pgcrypto;

-- Enums
do $$ begin
  create type need_category as enum ('ride','errand','childcare','tech_help','tool_lending','cooking','other');
exception when duplicate_object then null; end $$;
do $$ begin
  create type need_urgency as enum ('low','medium','high','emergency');
exception when duplicate_object then null; end $$;
do $$ begin
  create type need_status as enum ('open','matched','claimed','completed','cancelled');
exception when duplicate_object then null; end $$;
do $$ begin
  create type claim_status as enum ('active','completed','cancelled');
exception when duplicate_object then null; end $$;
do $$ begin
  create type notification_type as enum ('need_match','need_claimed','claim_cancelled','completion_requested','need_completed','rating_received');
exception when duplicate_object then null; end $$;

-- Profiles: id == auth.users.id
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  phone text unique,
  display_name text not null check (char_length(trim(display_name)) between 2 and 60),
  zip text not null,
  lat double precision not null,
  lng double precision not null,
  location_label text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.volunteer_skills (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  skill_tag text not null,
  confidence_score double precision not null default 0.5 check (confidence_score >= 0 and confidence_score <= 1),
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (profile_id, skill_tag)
);

create table if not exists public.needs (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references public.profiles(id) on delete cascade,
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
  ai_extract_raw jsonb,
  match_status text not null default 'pending' check (match_status in ('pending','matched','fallback','no_matches','failed')),
  matched_at timestamptz,
  status need_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id) on delete cascade,
  volunteer_id uuid not null references public.profiles(id) on delete cascade,
  status claim_status not null default 'active',
  claimed_at timestamptz not null default now(),
  poster_confirmed_at timestamptz,
  volunteer_confirmed_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles(id),
  cancel_reason text check (cancel_reason is null or char_length(cancel_reason) <= 300),
  unique (need_id, volunteer_id)
);
create unique index if not exists claims_one_active_per_need_idx on public.claims (need_id) where status = 'active';

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.claims(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists messages_claim_created_idx on public.messages (claim_id, created_at);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type notification_type not null,
  title text not null,
  body text not null,
  need_id uuid references public.needs(id) on delete cascade,
  claim_id uuid references public.claims(id) on delete cascade,
  actor_profile_id uuid references public.profiles(id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index if not exists notifications_user_unread_idx on public.notifications (user_id) where read_at is null;

create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.claims(id) on delete cascade,
  from_profile_id uuid not null references public.profiles(id) on delete cascade,
  to_profile_id uuid not null references public.profiles(id) on delete cascade,
  score int not null check (score between 1 and 5),
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (claim_id, from_profile_id),
  check (from_profile_id <> to_profile_id)
);

create index if not exists needs_status_created_idx on public.needs (status, created_at desc);
create index if not exists needs_poster_idx on public.needs (poster_id, created_at desc);
create index if not exists claims_volunteer_idx on public.claims (volunteer_id, claimed_at desc);
create index if not exists profiles_tags_gin on public.profiles using gin (tags);

-- Updated-at helper
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists needs_set_updated_at on public.needs;
create trigger needs_set_updated_at before update on public.needs for each row execute function public.set_updated_at();
drop trigger if exists skills_set_updated_at on public.volunteer_skills;
create trigger skills_set_updated_at before update on public.volunteer_skills for each row execute function public.set_updated_at();

-- RLS
alter table public.profiles enable row level security;
alter table public.volunteer_skills enable row level security;
alter table public.needs enable row level security;
alter table public.claims enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.ratings enable row level security;

-- Profiles: own only (no public raw select)
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles for select using (id = auth.uid());
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert with check (id = auth.uid());
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Volunteer skills: own only
drop policy if exists skills_select_own on public.volunteer_skills;
create policy skills_select_own on public.volunteer_skills for select using (profile_id = auth.uid());
drop policy if exists skills_insert_own on public.volunteer_skills;
create policy skills_insert_own on public.volunteer_skills for insert with check (profile_id = auth.uid());
drop policy if exists skills_update_own on public.volunteer_skills;
create policy skills_update_own on public.volunteer_skills for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());
drop policy if exists skills_delete_own on public.volunteer_skills;
create policy skills_delete_own on public.volunteer_skills for delete using (profile_id = auth.uid());

-- Needs: owner can read full own need; participants can read active-claim need via RPC; no broad public read.
drop policy if exists needs_select_owner on public.needs;
create policy needs_select_owner on public.needs for select using (poster_id = auth.uid());
drop policy if exists needs_insert_own on public.needs;
create policy needs_insert_own on public.needs for insert with check (poster_id = auth.uid());
drop policy if exists needs_update_owner on public.needs;
create policy needs_update_owner on public.needs for update using (poster_id = auth.uid()) with check (poster_id = auth.uid());

-- Claims: participants can read
drop policy if exists claims_select_participant on public.claims;
create policy claims_select_participant on public.claims for select using (
  volunteer_id = auth.uid() or exists (select 1 from public.needs n where n.id = claims.need_id and n.poster_id = auth.uid())
);
-- writes through RPC preferred; no direct insert/update policy for clients.

-- Messages: participants can read; active claim participants can insert own
drop policy if exists messages_select_participant on public.messages;
create policy messages_select_participant on public.messages for select using (
  exists (
    select 1 from public.claims c join public.needs n on n.id = c.need_id
    where c.id = messages.claim_id and (c.volunteer_id = auth.uid() or n.poster_id = auth.uid())
  )
);
drop policy if exists messages_insert_participant_active on public.messages;
create policy messages_insert_participant_active on public.messages for insert with check (
  sender_id = auth.uid() and exists (
    select 1 from public.claims c join public.needs n on n.id = c.need_id
    where c.id = messages.claim_id and c.status = 'active' and (c.volunteer_id = auth.uid() or n.poster_id = auth.uid())
  )
);

-- Notifications: own read/update read_at
drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications for select using (user_id = auth.uid());
drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
-- inserts by service role / RPC.

-- Ratings: participants read, insert through RPC or strict policy
drop policy if exists ratings_select_participant on public.ratings;
create policy ratings_select_participant on public.ratings for select using (from_profile_id = auth.uid() or to_profile_id = auth.uid());

-- Helper functions
create or replace function public.haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable as $$
  select 2 * 6371 * asin(sqrt(
    power(sin(radians(lat2-lat1)/2),2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2-lng1)/2),2)
  ));
$$;

create or replace function public.public_profile_card(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id,
    'display_name', p.display_name,
    'tags', p.tags,
    'avg_rating', (select avg(r.score)::double precision from ratings r where r.to_profile_id = p.id),
    'rating_count', (select count(*)::int from ratings r where r.to_profile_id = p.id),
    'completed_helps', (select count(*)::int from claims c where c.volunteer_id = p.id and c.status = 'completed')
  )
  from profiles p where p.id = p_id;
$$;

-- Safe nearby feed RPC (no exact coords)
create or replace function public.get_nearby_needs(p_radius_km double precision default 2, p_category need_category default null, p_urgency need_urgency default null)
returns table (
  id uuid, poster_id uuid, title text, description text, category need_category, urgency need_urgency,
  zip text, location_label text, time_window text, estimated_duration_minutes int, status need_status,
  created_at timestamptz, distance_km double precision, is_own boolean, poster jsonb, active_claim_id uuid
) language sql stable security definer set search_path = public as $$
  with me as (select * from profiles where profiles.id = auth.uid())
  select n.id, n.poster_id, n.title, n.description, n.category, n.urgency, n.zip, n.location_label, n.time_window,
         n.estimated_duration_minutes, n.status, n.created_at,
         public.haversine_km(me.lat, me.lng, n.lat, n.lng) as distance_km,
         (n.poster_id = auth.uid()) as is_own,
         public.public_profile_card(n.poster_id) as poster,
         (select c.id from claims c where c.need_id = n.id and c.status = 'active' limit 1) as active_claim_id
  from needs n, me
  where n.status in ('open','matched')
    and (p_category is null or n.category = p_category)
    and (p_urgency is null or n.urgency = p_urgency)
    and public.haversine_km(me.lat, me.lng, n.lat, n.lng) <= greatest(1, least(p_radius_km, 10))
  order by n.created_at desc;
$$;

create or replace function public.get_my_needs()
returns table (
  id uuid, poster_id uuid, title text, description text, category need_category, urgency need_urgency,
  zip text, location_label text, time_window text, estimated_duration_minutes int, status need_status,
  created_at timestamptz, distance_km double precision, is_own boolean, poster jsonb, active_claim_id uuid
) language sql stable security definer set search_path = public as $$
  with me as (select * from profiles where profiles.id = auth.uid())
  select n.id, n.poster_id, n.title, n.description, n.category, n.urgency, n.zip, n.location_label, n.time_window,
         n.estimated_duration_minutes, n.status, n.created_at,
         public.haversine_km(me.lat, me.lng, n.lat, n.lng) as distance_km,
         true as is_own,
         public.public_profile_card(n.poster_id) as poster,
         (select c.id from claims c where c.need_id = n.id and c.status = 'active' limit 1) as active_claim_id
  from needs n, me
  where n.poster_id = auth.uid()
  order by n.created_at desc;
$$;

create or replace function public.get_my_claims_feed()
returns table (
  id uuid, poster_id uuid, title text, description text, category need_category, urgency need_urgency,
  zip text, location_label text, time_window text, estimated_duration_minutes int, status need_status,
  created_at timestamptz, distance_km double precision, is_own boolean, poster jsonb, active_claim_id uuid
) language sql stable security definer set search_path = public as $$
  with me as (select * from profiles where profiles.id = auth.uid())
  select n.id, n.poster_id, n.title, n.description, n.category, n.urgency, n.zip, n.location_label, n.time_window,
         n.estimated_duration_minutes, n.status, n.created_at,
         public.haversine_km(me.lat, me.lng, n.lat, n.lng) as distance_km,
         (n.poster_id = auth.uid()) as is_own,
         public.public_profile_card(n.poster_id) as poster,
         c.id as active_claim_id
  from claims c join needs n on n.id = c.need_id, me
  where c.volunteer_id = auth.uid()
  order by c.claimed_at desc;
$$;

create or replace function public.get_need_safe_detail(p_need_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  me profiles%rowtype;
  n needs%rowtype;
  active_claim claims%rowtype;
begin
  select * into me from profiles where id = auth.uid();
  if not found then raise exception 'Profile required'; end if;
  select * into n from needs where id = p_need_id;
  if not found then raise exception 'Need not found'; end if;
  select * into active_claim from claims where need_id = n.id and status = 'active' limit 1;
  return jsonb_build_object(
    'id', n.id, 'poster_id', n.poster_id, 'title', n.title, 'description', n.description, 'category', n.category, 'urgency', n.urgency,
    'zip', n.zip, 'location_label', n.location_label, 'time_window', n.time_window, 'estimated_duration_minutes', n.estimated_duration_minutes,
    'required_skills', n.required_skills, 'required_items', n.required_items, 'status', n.status, 'created_at', n.created_at,
    'distance_km', public.haversine_km(me.lat, me.lng, n.lat, n.lng),
    'is_own', n.poster_id = auth.uid(),
    'poster', public.public_profile_card(n.poster_id),
    'active_claim_id', case when active_claim.id is not null and (n.poster_id = auth.uid() or active_claim.volunteer_id = auth.uid()) then active_claim.id else null end
  );
end; $$;

-- Atomic claim
create or replace function public.claim_need(p_need_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  n needs%rowtype;
  c claims%rowtype;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  select * into n from needs where id = p_need_id for update;
  if not found then raise exception 'Need not found'; end if;
  if n.poster_id = auth.uid() then raise exception 'Cannot claim your own need'; end if;
  if n.status <> 'open' then raise exception 'Someone else claimed this'; end if;

  insert into claims (need_id, volunteer_id, status)
  values (p_need_id, auth.uid(), 'active')
  returning * into c;

  update needs set status = 'claimed', updated_at = now() where id = p_need_id;

  insert into notifications (user_id, type, title, body, need_id, claim_id, actor_profile_id)
  values (n.poster_id, 'need_claimed', 'Your need was claimed', 'A nearby volunteer claimed your need.', n.id, c.id, auth.uid());

  return to_jsonb(c);
exception when unique_violation then
  raise exception 'Someone else claimed this';
end; $$;

create or replace function public.cancel_need(p_need_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare n needs%rowtype; c claims%rowtype;
begin
  select * into n from needs where id = p_need_id for update;
  if not found then raise exception 'Need not found'; end if;
  if n.poster_id <> auth.uid() then raise exception 'Not allowed'; end if;
  if n.status in ('completed','cancelled') then return; end if;
  select * into c from claims where need_id = n.id and status = 'active' limit 1;
  if found then
    update claims set status='cancelled', cancelled_at=now(), cancelled_by=auth.uid() where id=c.id;
    insert into notifications (user_id,type,title,body,need_id,claim_id,actor_profile_id)
    values (c.volunteer_id,'claim_cancelled','Need cancelled','The poster cancelled this need.',n.id,c.id,auth.uid());
  end if;
  update needs set status='cancelled', updated_at=now() where id=n.id;
end; $$;

create or replace function public.cancel_claim(p_claim_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare c claims%rowtype; n needs%rowtype; other uuid;
begin
  select * into c from claims where id = p_claim_id for update;
  if not found then raise exception 'Claim not found'; end if;
  select * into n from needs where id = c.need_id for update;
  if auth.uid() <> c.volunteer_id and auth.uid() <> n.poster_id then raise exception 'Not allowed'; end if;
  if c.status <> 'active' then return; end if;
  update claims set status='cancelled', cancelled_at=now(), cancelled_by=auth.uid() where id=c.id;
  update needs set status='open', updated_at=now() where id=n.id and status='claimed';
  other := case when auth.uid() = c.volunteer_id then n.poster_id else c.volunteer_id end;
  insert into notifications (user_id,type,title,body,need_id,claim_id,actor_profile_id)
  values (other,'claim_cancelled','Claim cancelled','The claim was cancelled.',n.id,c.id,auth.uid());
end; $$;

create or replace function public.confirm_claim_completion(p_claim_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c claims%rowtype; n needs%rowtype; other uuid; is_poster boolean; completed_now boolean := false;
begin
  select * into c from claims where id=p_claim_id for update;
  if not found then raise exception 'Claim not found'; end if;
  select * into n from needs where id=c.need_id for update;
  is_poster := auth.uid() = n.poster_id;
  if not is_poster and auth.uid() <> c.volunteer_id then raise exception 'Not allowed'; end if;
  if c.status <> 'active' then return jsonb_build_object('completed', c.status='completed'); end if;
  if is_poster then
    update claims set poster_confirmed_at = coalesce(poster_confirmed_at, now()) where id=c.id;
  else
    update claims set volunteer_confirmed_at = coalesce(volunteer_confirmed_at, now()) where id=c.id;
  end if;
  select * into c from claims where id=p_claim_id;
  other := case when is_poster then c.volunteer_id else n.poster_id end;
  if c.poster_confirmed_at is not null and c.volunteer_confirmed_at is not null then
    update claims set status='completed', completed_at=now() where id=c.id;
    update needs set status='completed', updated_at=now() where id=n.id;
    insert into notifications (user_id,type,title,body,need_id,claim_id,actor_profile_id) values
      (n.poster_id,'need_completed','Need completed','Both parties confirmed completion.',n.id,c.id,auth.uid()),
      (c.volunteer_id,'need_completed','Need completed','Both parties confirmed completion.',n.id,c.id,auth.uid());
    completed_now := true;
  else
    insert into notifications (user_id,type,title,body,need_id,claim_id,actor_profile_id)
    values (other,'completion_requested','Completion confirmation requested','The other participant marked this need complete.',n.id,c.id,auth.uid());
  end if;
  return jsonb_build_object('completed', completed_now);
end; $$;

create or replace function public.get_claim_detail(p_claim_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c claims%rowtype; n needs%rowtype; me uuid := auth.uid(); is_poster boolean; is_vol boolean;
begin
  select * into c from claims where id=p_claim_id;
  if not found then raise exception 'Claim not found'; end if;
  select * into n from needs where id=c.need_id;
  is_poster := me = n.poster_id; is_vol := me = c.volunteer_id;
  if not is_poster and not is_vol then raise exception 'Not allowed'; end if;
  return jsonb_build_object(
    'claim', jsonb_build_object('id',c.id,'need_id',c.need_id,'volunteer_id',c.volunteer_id,'status',c.status,'poster_confirmed_at',c.poster_confirmed_at,'volunteer_confirmed_at',c.volunteer_confirmed_at,'completed_at',c.completed_at,'cancelled_at',c.cancelled_at),
    'need', case when c.status='active' then
      jsonb_build_object('id',n.id,'poster_id',n.poster_id,'title',n.title,'description',n.description,'category',n.category,'urgency',n.urgency,'zip',n.zip,'location_label',n.location_label,'lat',n.lat,'lng',n.lng,'status',n.status)
    else
      jsonb_build_object('id',n.id,'poster_id',n.poster_id,'title',n.title,'description',n.description,'category',n.category,'urgency',n.urgency,'zip',n.zip,'location_label',n.location_label,'status',n.status)
    end,
    'poster', jsonb_build_object('id',n.poster_id,'display_name',(select display_name from profiles where id=n.poster_id)),
    'volunteer', jsonb_build_object('id',c.volunteer_id,'display_name',(select display_name from profiles where id=c.volunteer_id)),
    'my_role', case when is_poster then 'poster' else 'volunteer' end,
    'can_rate', c.status='completed' and not exists (select 1 from ratings r where r.claim_id=c.id and r.from_profile_id=me)
  );
end; $$;

create or replace function public.submit_rating(p_claim_id uuid, p_score int, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c claims%rowtype; n needs%rowtype; me uuid := auth.uid(); target uuid; r ratings%rowtype;
begin
  select * into c from claims where id=p_claim_id;
  if not found then raise exception 'Claim not found'; end if;
  select * into n from needs where id=c.need_id;
  if me <> n.poster_id and me <> c.volunteer_id then raise exception 'Not allowed'; end if;
  if c.status <> 'completed' then raise exception 'Claim not completed'; end if;
  target := case when me = n.poster_id then c.volunteer_id else n.poster_id end;
  insert into ratings (claim_id, from_profile_id, to_profile_id, score, note)
  values (p_claim_id, me, target, p_score, p_note)
  returning * into r;

  if target = c.volunteer_id then
    -- update relevant skill confidence for need category, clamp 0..1
    insert into volunteer_skills (profile_id, skill_tag, confidence_score, is_active)
    values (c.volunteer_id, n.category::text, 0.5, true)
    on conflict (profile_id, skill_tag) do nothing;
    update volunteer_skills
      set confidence_score = greatest(0, least(1, confidence_score + case when p_score = 5 then 0.1 when p_score = 1 then -0.1 else 0 end)),
          updated_at = now()
      where profile_id = c.volunteer_id and skill_tag = n.category::text;
  end if;

  insert into notifications (user_id,type,title,body,need_id,claim_id,actor_profile_id)
  values (target,'rating_received','You received a rating','Someone rated your completed need.',n.id,c.id,me);
  return to_jsonb(r);
end; $$;

-- Realtime
alter publication supabase_realtime add table public.needs;
alter publication supabase_realtime add table public.claims;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.notifications;
