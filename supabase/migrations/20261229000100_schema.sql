-- Infellas: tables, constraints and search helpers.
create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;
alter default privileges in schema private revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

-- ---------------------------------------------------------------- text helpers

create function private.fold(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select lower(translate(coalesce(t, ''),
    'ÇĞİIÖŞÜçğıöşüÂÎÛâîû-_',
    'CGIIOSUcgiosuAIUaiu  '))
$$;

create function private.join_text(a text[]) returns text
language sql immutable parallel safe set search_path = '' as $$
  select coalesce(array_to_string(a, ' '), '')
$$;

-- Every word of q must appear in s, either literally or as a near match.
create function private.matches(s text, q text) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select not exists (
    select 1
    from regexp_split_to_table(btrim(private.fold(left(q, 100))), '\s+') w
    where w <> ''
      and position(w in s) = 0
      and not (length(w) >= 4 and extensions.word_similarity(w, s) >= 0.4)
  )
$$;

create function private.is_link(u text) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select u is null or (length(u) <= 500 and u ~* '^https?://[^\s<>"]+$')
$$;

create function private.short_list(a text[], n int) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select cardinality(a) <= n
     and not exists (select 1 from unnest(a) x where x is null or btrim(x) = '' or length(x) > 40)
$$;

create function private.today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Europe/Istanbul')::date
$$;

-- --------------------------------------------------------------------- members

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])$'),
  full_name text not null check (length(btrim(full_name)) between 1 and 200),
  avatar_path text check (avatar_path is null or (length(avatar_path) <= 200 and avatar_path like id::text || '/%')),
  seeking_team boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.profile_details (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  members_only boolean not null default false,
  title text check (length(title) <= 200),
  bio text check (length(bio) <= 700),
  city text check (length(city) <= 200),
  skills text[] not null default '{}' check (private.short_list(skills, 20)),
  website text check (private.is_link(website))
);

create table public.profile_member_details (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  fields text[] not null default '{}' check (private.short_list(fields, 12)),
  experience text check (length(experience) <= 700),
  weekly_hours smallint check (weekly_hours between 1 and 80)
);

create table public.profile_links (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  github text check (private.is_link(github) and (github is null or github ~* '^https?://(www\.)?github\.com/')),
  linkedin text check (private.is_link(linkedin) and (linkedin is null or linkedin ~* '^https?://([a-z]+\.)?linkedin\.com/'))
);

create table public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  lang text check (lang in ('tr', 'en')),
  muted text[] not null default '{}'
    check (muted <@ array['application','decision','application_message','team_message','comment','update','reply','mention','deadline'])
);

create table public.admins (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.blocked_members (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  blocked_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table private.rate_events (
  user_id uuid not null references auth.users (id) on delete cascade,
  bucket text not null,
  at timestamptz not null default clock_timestamp()
);
create index on private.rate_events (user_id, bucket, at);

-- --------------------------------------------------------------- opportunities

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  slug text not null default '' unique,
  name text not null check (length(btrim(name)) between 1 and 200),
  organization text not null check (length(btrim(organization)) between 1 and 200),
  kind text not null check (kind in ('yarisma', 'hibe', 'kulucka', 'teknopark')),
  summary text check (length(summary) <= 700),
  conditions text check (length(conditions) <= 700),
  support text check (length(support) <= 700),
  key_dates text check (length(key_dates) <= 700),
  summary_en text check (length(summary_en) <= 700),
  conditions_en text check (length(conditions_en) <= 700),
  support_en text check (length(support_en) <= 700),
  key_dates_en text check (length(key_dates_en) <= 700),
  deadline date,
  rolling boolean not null default false,
  stages text[] not null default '{}' check (stages <@ array['fikir', 'prototip', 'mvp', 'yayinda']),
  city text check (length(city) <= 200),
  url text not null check (private.is_link(url)),
  checked_on date,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search text generated always as (
    private.fold(name || ' ' || organization || ' ' || kind || ' ' || coalesce(city, ''))
  ) stored,
  check (not (rolling and deadline is not null))
);
create index on public.opportunities (deadline) where published;

create table public.saved_opportunities (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  reminded_for date,
  created_at timestamptz not null default now(),
  primary key (user_id, opportunity_id)
);
create index on public.saved_opportunities (opportunity_id);

create table public.opportunity_reports (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  reporter_id uuid default auth.uid() references public.profiles (id) on delete set null,
  body text not null check (length(btrim(body)) between 1 and 700),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);
create index on public.opportunity_reports (opportunity_id);
create index on public.opportunity_reports (reporter_id);
create index on public.opportunity_reports (created_at) where status = 'open';

-- ---------------------------------------------------------------------- events

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null default '' unique,
  owner_id uuid default auth.uid() references public.profiles (id) on delete set null,
  name text not null check (length(btrim(name)) between 1 and 200),
  description text not null check (length(btrim(description)) between 1 and 700),
  starts_at timestamptz not null,
  online boolean not null default false,
  place text check (length(place) <= 200),
  url text check (private.is_link(url)),
  attendee_count int not null default 0,
  created_at timestamptz not null default now(),
  search text generated always as (private.fold(name || ' ' || description || ' ' || coalesce(place, ''))) stored,
  check (online or length(btrim(coalesce(place, ''))) > 0)
);
create index on public.events (starts_at);
create index on public.events (owner_id);

create table public.event_attendees (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create index on public.event_attendees (user_id);

-- -------------------------------------------------------------------- startups

create table public.startups (
  id uuid primary key default gen_random_uuid(),
  slug text not null default '' unique,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 200),
  tagline text not null check (length(btrim(tagline)) between 1 and 200),
  problem text not null check (length(btrim(problem)) between 1 and 700),
  solution text not null check (length(btrim(solution)) between 1 and 700),
  audience text not null check (length(btrim(audience)) between 1 and 700),
  field text not null check (field in ('tarim', 'egitim', 'saglik', 'enerji', 'is-dunyasi', 'turizm', 'finans', 'e-ticaret', 'yapay-zeka', 'oyun', 'cevre', 'diger')),
  stage text not null check (stage in ('fikir', 'prototip', 'mvp', 'yayinda')),
  city text check (length(city) <= 200),
  logo_path text check (logo_path is null or (length(logo_path) <= 200 and logo_path like owner_id::text || '/%')),
  cover_path text check (cover_path is null or (length(cover_path) <= 200 and cover_path like owner_id::text || '/%')),
  demo_url text check (private.is_link(demo_url)),
  opportunity_id uuid references public.opportunities (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search text generated always as (
    private.fold(name || ' ' || tagline || ' ' || problem || ' ' || solution || ' ' || audience || ' ' || field || ' ' || coalesce(city, ''))
  ) stored
);
create index on public.startups (owner_id);
create index on public.startups (created_at desc);
create index on public.startups (opportunity_id);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  slug text not null default '' unique,
  startup_id uuid not null references public.startups (id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 200),
  kind text not null check (kind in ('kurucu-ortak', 'ekip-uyesi')),
  skills text[] not null default '{}' check (private.short_list(skills, 20)),
  work_mode text not null check (work_mode in ('uzaktan', 'hibrit', 'ofiste')),
  description text not null check (length(btrim(description)) between 1 and 700),
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  search text generated always as (private.fold(title || ' ' || private.join_text(skills))) stored
);
create index on public.roles (startup_id);
create index on public.roles (created_at desc) where is_open;

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  role_id uuid not null references public.roles (id) on delete cascade,
  startup_id uuid not null references public.startups (id) on delete cascade,
  applicant_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  message text not null check (length(btrim(message)) between 1 and 700),
  share_links boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  ended_at timestamptz
);
create unique index applications_one_live on public.applications (role_id, applicant_id) where ended_at is null;
create index on public.applications (startup_id, created_at desc);
create index on public.applications (applicant_id, created_at desc);

create table public.startup_members (
  startup_id uuid not null references public.startups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role_title text not null,
  hidden boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (startup_id, user_id)
);
create index on public.startup_members (user_id);

create table public.application_messages (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 700),
  created_at timestamptz not null default now()
);
create index on public.application_messages (application_id, created_at);
create index on public.application_messages (author_id);

create table public.updates (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  body text not null check (length(btrim(body)) between 1 and 700),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index on public.updates (startup_id, created_at desc);
create index on public.updates (author_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  body text not null check (length(btrim(body)) between 1 and 700),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index on public.comments (startup_id, created_at desc);
create index on public.comments (author_id);

create table public.follows (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  startup_id uuid not null references public.startups (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, startup_id)
);
create index on public.follows (startup_id);

-- ------------------------------------------------------------------- workspace

create table public.workspace_items (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  kind text not null check (kind in ('task', 'note', 'date', 'file')),
  title text check (length(title) <= 200),
  body text check (length(body) <= 700),
  url text check (private.is_link(url)),
  due_on date,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  check (case kind
    when 'note' then length(btrim(coalesce(body, ''))) > 0
    when 'date' then length(btrim(coalesce(title, ''))) > 0 and due_on is not null
    when 'file' then length(btrim(coalesce(title, ''))) > 0 and url is not null
    else length(btrim(coalesce(title, ''))) > 0 end)
);
create index on public.workspace_items (startup_id, kind, created_at desc);
create index on public.workspace_items (author_id);

create table public.team_messages (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  body text not null check (length(btrim(body)) between 1 and 700),
  created_at timestamptz not null default now()
);
create index on public.team_messages (startup_id, created_at desc);
create index on public.team_messages (author_id);

-- ----------------------------------------------------------------------- forum

-- Two levels: a section (parent_id is null) holds boards; topics live in boards.
create table public.forums (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.forums (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name_tr text not null check (length(name_tr) between 1 and 200),
  name_en text not null check (length(name_en) between 1 and 200),
  about_tr text not null default '' check (length(about_tr) <= 200),
  about_en text not null default '' check (length(about_en) <= 200),
  staff_only boolean not null default false,
  sort int not null default 0,
  topic_count int not null default 0,
  post_count int not null default 0,
  last_topic_id uuid
);
create index on public.forums (parent_id, sort);

create table public.forum_moderators (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  forum_id uuid references public.forums (id) on delete cascade, -- null: every board
  created_at timestamptz not null default now(),
  unique nulls not distinct (user_id, forum_id)
);
create index on public.forum_moderators (forum_id);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  slug text not null default '' unique,
  forum_id uuid not null references public.forums (id) on delete restrict,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  title text not null check (length(btrim(title)) between 1 and 200),
  body text not null check (length(btrim(body)) between 1 and 5000),
  kind text not null check (kind in ('soru', 'tartisma')),
  tags text[] not null default '{}' check (private.short_list(tags, 5)),
  solved boolean not null default false,
  solution_id uuid,
  pinned boolean not null default false,
  locked boolean not null default false,
  vote_count int not null default 0,
  reply_count int not null default 0,
  reply_seq int not null default 0,
  view_count int not null default 0,
  last_post_at timestamptz not null default now(),
  last_poster_id uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  search text generated always as (private.fold(title || ' ' || body || ' ' || private.join_text(tags))) stored
);
create index on public.topics (forum_id, pinned desc, last_post_at desc);
create index on public.topics (last_post_at desc);
create index on public.topics (created_at desc);
create index on public.topics (vote_count desc, created_at desc);
create index on public.topics (author_id);
create index on public.topics (last_poster_id);
create index on public.topics using gin (tags);
alter table public.forums add foreign key (last_topic_id) references public.topics (id) on delete set null;
create index on public.forums (last_topic_id);

create table public.replies (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics (id) on delete cascade,
  no int not null default 0, -- position in the topic, never reused
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  body text not null check (length(btrim(body)) between 1 and 5000),
  reaction_counts jsonb not null default '{}',
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  unique (topic_id, no)
);
create index on public.replies (author_id);
create index on public.replies (created_at desc);
alter table public.topics add foreign key (solution_id) references public.replies (id) on delete set null;
create index on public.topics (solution_id);

create table public.topic_votes (
  topic_id uuid not null references public.topics (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (topic_id, user_id)
);
create index on public.topic_votes (user_id);

create table public.reply_reactions (
  reply_id uuid not null references public.replies (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('yararli', 'katiliyorum', 'tesekkur', 'dusundurucu')),
  created_at timestamptz not null default now(),
  primary key (reply_id, user_id)
);
create index on public.reply_reactions (user_id);

create table public.topic_follows (
  topic_id uuid not null references public.topics (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (topic_id, user_id)
);
create index on public.topic_follows (user_id);

create table public.topic_reads (
  topic_id uuid not null references public.topics (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (topic_id, user_id)
);
create index on public.topic_reads (user_id);

-- Public standing of a member in the forum. Kept up to date by triggers.
create table public.forum_stats (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  topics int not null default 0,
  replies int not null default 0,
  solutions int not null default 0,
  reputation int not null default 0
);
create index on public.forum_stats (reputation desc);

create table public.moderation_log (
  id uuid primary key default gen_random_uuid(),
  moderator_id uuid references public.profiles (id) on delete set null,
  action text not null,
  topic_title text not null,
  topic_id uuid,
  reason text check (length(reason) <= 200),
  created_at timestamptz not null default now()
);
create index on public.moderation_log (created_at desc);
create index on public.moderation_log (moderator_id);

-- ------------------------------------------------------ notifications, reports

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('application','decision','application_message','team_message','comment','update','reply','mention','deadline')),
  subject text not null,
  url text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create unique index notifications_one_unread on public.notifications (user_id, kind, subject) where read_at is null;
create index on public.notifications (user_id, created_at desc);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid default auth.uid() references public.profiles (id) on delete set null,
  target_type text not null check (target_type in ('startup','comment','update','topic','reply','event','profile','application_message','team_message')),
  target_id uuid not null,
  reason text not null check (length(btrim(reason)) between 1 and 700),
  author_id uuid references public.profiles (id) on delete set null,
  snapshot text,
  url text,
  status text not null default 'open' check (status in ('open', 'removed', 'closed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create unique index reports_one_open on public.reports (reporter_id, target_type, target_id) where status = 'open';
create index on public.reports (created_at desc) where status = 'open';
create index on public.reports (author_id);
