-- Infellas: closes the gaps found in the December 2026 review. Changes rules and functions only; no data is altered.

-- -------------------------------------------------------------------- limits

-- Applying, withdrawing and applying again sent the founder a new notification each time.
create trigger limit_rate before insert on public.applications for each row execute function private.limit_rate('application', '20');
create trigger limit_rate before insert on public.roles for each row execute function private.limit_rate('role', '20');
-- Every vote and reaction recounts somebody's standing. No person presses this often.
create trigger limit_rate before insert on public.topic_votes for each row execute function private.limit_rate('toggle', '300');
create trigger limit_rate before insert on public.topic_follows for each row execute function private.limit_rate('toggle', '300');
create trigger limit_rate before insert on public.reply_reactions for each row execute function private.limit_rate('toggle', '300');
create trigger limit_rate before insert on public.follows for each row execute function private.limit_rate('toggle', '300');
create trigger limit_rate before insert on public.event_attendees for each row execute function private.limit_rate('toggle', '300');
create trigger limit_rate before insert on public.saved_opportunities for each row execute function private.limit_rate('toggle', '300');

-- --------------------------------------------------------------------- names

-- Names that would pass for the site itself.
create function private.reserved_username(n text) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select n like '%infellas%'
      or n ~ '^(admin|administrator|yonetici|yonetim|moderator|moderasyon|mod|destek|support|yardim|help|resmi|official|root|system|sistem|guvenlik|security|staff|iletisim|contact)([-0-9].*)?$'
$$;

create function private.guard_name() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or private.is_admin() then return new; end if;
  if new.username <> old.username then
    if private.reserved_username(new.username) then raise exception 'reserved_name' using errcode = 'P0001'; end if;
    if not private.hit('username', 5, interval '1 day') then raise exception 'daily_limit' using errcode = 'P0001'; end if;
  end if;
  if new.full_name <> old.full_name and private.fold(new.full_name) like '%infellas%' then
    raise exception 'reserved_name' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger guard_name before update of username, full_name on public.profiles for each row execute function private.guard_name();

create or replace function private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}');
  full_name text;
  base text;
  candidate text;
begin
  if new.email_confirmed_at is null or exists (select 1 from public.profiles where id = new.id) then
    return new;
  end if;
  full_name := left(btrim(coalesce(
    nullif(btrim(m ->> 'full_name'), ''), nullif(btrim(m ->> 'name'), ''),
    nullif(btrim(m ->> 'user_name'), ''), nullif(btrim(m ->> 'preferred_username'), ''), 'Üye')), 200);
  if private.fold(full_name) like '%infellas%' then full_name := 'Üye'; end if;
  base := btrim(left(regexp_replace(private.fold(full_name), '[^a-z0-9]+', '-', 'g'), 22), '-');
  if length(base) < 3 or private.reserved_username(base) then base := 'uye'; end if;
  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    candidate := base || '-' || lpad((floor(random() * 1000000))::int::text, 6, '0');
  end loop;
  insert into public.profiles (id, username, full_name) values (new.id, candidate, full_name);
  insert into public.profile_details (user_id) values (new.id);
  insert into public.profile_member_details (user_id) values (new.id);
  insert into public.profile_links (user_id) values (new.id);
  insert into public.forum_stats (user_id) values (new.id);
  insert into public.user_settings (user_id, lang)
    values (new.id, case when m ->> 'lang' in ('tr', 'en') then m ->> 'lang' end);
  return new;
end $$;

-- --------------------------------------------------------------------- forum

-- The two-link rule for new members was only checked when a post was first sent.
create function private.guard_new_member_edit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from regexp_matches(new.body, 'https?://', 'gi')) > 2
     and exists (select 1 from public.profiles where id = auth.uid() and created_at > now() - interval '3 days')
     and not private.is_admin() then
    raise exception 'new_member_links' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger guard_new_member_edit before update of body on public.topics for each row
  when (old.body is distinct from new.body) execute function private.guard_new_member_edit();
create trigger guard_new_member_edit before update of body on public.replies for each row
  when (old.body is distinct from new.body) execute function private.guard_new_member_edit();

-- A locked topic stays as it is: its replies already could not be edited, its first post could.
alter policy edit_own on public.topics
  using (author_id = (select auth.uid()) and (select private.is_active()) and (not locked or private.can_moderate(forum_id)));

create or replace function public.choose_solution(p_topic uuid, p_reply uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.topics;
begin
  select * into t from public.topics where id = p_topic for update;
  if t.id is null or not private.is_active()
     or not (private.can_moderate(t.forum_id) or (t.author_id = auth.uid() and not t.locked)) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_reply is not null and not exists (select 1 from public.replies where id = p_reply and topic_id = p_topic) then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  update public.topics set solution_id = p_reply, solved = p_reply is not null where id = p_topic;
end $$;

-- The moderator of one board could move a topic into a board that is reserved for staff.
create or replace function public.moderate_topic(p_topic uuid, p_action text, p_forum uuid default null, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.topics;
begin
  select * into t from public.topics where id = p_topic for update;
  if t.id is null or not private.can_moderate(t.forum_id) then raise exception 'not_allowed' using errcode = '42501'; end if;
  case p_action
    when 'pin' then update public.topics set pinned = true where id = p_topic;
    when 'unpin' then update public.topics set pinned = false where id = p_topic;
    when 'lock' then update public.topics set locked = true where id = p_topic;
    when 'unlock' then update public.topics set locked = false where id = p_topic;
    when 'move' then
      if not private.can_post(p_forum) then raise exception 'not_allowed' using errcode = '42501'; end if;
      update public.topics set forum_id = p_forum where id = p_topic;
    when 'delete' then delete from public.topics where id = p_topic;
    else raise exception 'not_found' using errcode = 'P0001';
  end case;
  insert into public.moderation_log (moderator_id, action, topic_title, topic_id, reason)
    values (auth.uid(), p_action, t.title, t.id, nullif(left(btrim(p_reason), 200), ''));
end $$;

-- ------------------------------------------------------------- notifications

-- A withdrawn application or a deleted topic left notifications that opened an empty page.
create index notifications_subject on public.notifications (subject);
create function private.forget_notifications() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notifications where subject = old.id::text and kind = any (tg_argv);
  return null;
end $$;
create trigger forget_notifications after delete on public.applications for each row
  execute function private.forget_notifications('application', 'decision', 'application_message');
create trigger forget_notifications after delete on public.topics for each row
  execute function private.forget_notifications('reply', 'mention');
create trigger forget_notifications after delete on public.startups for each row
  execute function private.forget_notifications('comment', 'update', 'team_message');

-- -------------------------------------------------------------------- images

-- A profile, startups and forum posts can all show pictures. Without a ceiling one account could
-- fill the storage that everyone shares.
create function private.can_upload() returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) < 300 and coalesce(sum((metadata ->> 'size')::bigint), 0) < 60 * 1024 * 1024
  from storage.objects
  where bucket_id = 'images' and name like (select auth.uid())::text || '/%'
$$;
alter policy infellas_add_own on storage.objects
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$'
    and (select private.is_active()) and (select private.can_upload()));

-- Removing a reported startup or post also has to remove its pictures.
create policy infellas_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'images' and (select private.is_admin()));
create policy infellas_admin_remove on storage.objects for delete to authenticated
  using (bucket_id = 'images' and (select private.is_admin()));

-- The member's own pictures that nothing shows any more, such as one picked in a form that was never
-- saved. A week is left for a post that is still being written.
create function public.my_unused_images() returns setof text
language sql stable set search_path = '' as $$
  select o.name from storage.objects o
  where o.bucket_id = 'images' and o.name like (select auth.uid())::text || '/%'
    and o.created_at < now() - interval '7 days'
    and not exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.avatar_path = o.name)
    and not exists (select 1 from public.startups s where s.owner_id = (select auth.uid()) and o.name in (s.logo_path, s.cover_path))
    and not exists (select 1 from public.topics t where t.author_id = (select auth.uid()) and position(o.name in t.body) > 0)
    and not exists (select 1 from public.replies r where r.author_id = (select auth.uid()) and position(o.name in r.body) > 0)
$$;

-- -------------------------------------------------------------------- search

-- As before, but reads at most eight words, so a long query cannot keep the database busy.
create or replace function private.matches(s text, q text) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select not exists (
    select 1
    from (select w from regexp_split_to_table(btrim(private.fold(left(q, 100))), '\s+') w where w <> '' limit 8) words
    where position(w in s) = 0
      and not (length(w) >= 4 and extensions.word_similarity(w, s) >= 0.4)
  )
$$;

-- Topics are the one list that grows into the thousands. Look the words up in an index, and
-- compare spelling with the titles only when no topic holds the words as they were typed.
create index topics_search on public.topics using gin (search extensions.gin_trgm_ops);
create function private.find_topics(q text) returns setof uuid
language plpgsql stable set search_path = '' as $$
declare exact text; near text;
begin
  select string_agg(format('search like %L', '%' || replace(replace(w, '\', '\\'), '%', '\%') || '%'), ' and '),
         string_agg(format('(search like %L or extensions.word_similarity(%L, private.fold(title)) >= 0.4)',
           '%' || replace(replace(w, '\', '\\'), '%', '\%') || '%', w), ' and ')
    into exact, near
    from (select w from regexp_split_to_table(btrim(private.fold(left(q, 100))), '\s+') w where w <> '' limit 8) words;
  if exact is null then return query select id from public.topics; return; end if;
  return query execute 'select id from public.topics where ' || exact;
  if not found then return query execute 'select id from public.topics where ' || near; end if;
end $$;

create or replace function public.search_topics(q text default '', only_unread boolean default false, only_followed boolean default false)
returns setof public.topics
language plpgsql stable set search_path = '' as $$
begin
  return query select t.* from public.topics t
  where (btrim(q) = '' or t.id = any (array(select private.find_topics(q))))
    and (not only_unread or not exists (
      select 1 from public.topic_reads r where r.topic_id = t.id and r.user_id = (select auth.uid()) and r.read_at >= t.last_post_at))
    and (not only_followed or exists (
      select 1 from public.topic_follows f where f.topic_id = t.id and f.user_id = (select auth.uid())));
end $$;

-- As before, without comparing words when nothing was typed.
create or replace function public.search_opportunities(q text default '') returns setof public.opportunities
language sql stable set search_path = '' as $$
  select * from public.opportunities o where q = '' or private.matches(o.search, q)
$$;

create or replace function public.search_events(q text default '') returns setof public.events
language sql stable set search_path = '' as $$
  select * from public.events e where q = '' or private.matches(e.search, q)
$$;

create or replace function public.search_startups(q text default '', only_hiring boolean default false) returns setof public.startups
language sql stable set search_path = '' as $$
  select * from public.startups s
  where (q = '' or private.matches(s.search || ' ' || coalesce(
      (select string_agg(r.search, ' ') from public.roles r where r.startup_id = s.id and r.is_open), ''), q))
    and (not only_hiring or exists (select 1 from public.roles r where r.startup_id = s.id and r.is_open))
$$;

create or replace function public.search_roles(q text default '', only_mine boolean default false, p_city text default '', p_opportunity uuid default null)
returns setof public.roles
language sql stable set search_path = '' as $$
  select r.* from public.roles r join public.startups s on s.id = r.startup_id
  where r.is_open
    and (q = '' or private.matches(r.search || ' ' || private.fold(s.name), q))
    and (p_city = '' or s.city = p_city)
    and (p_opportunity is null or s.opportunity_id = p_opportunity)
    and (not only_mine or exists (
      select 1 from public.profile_details d, unnest(d.skills) mine, unnest(r.skills) wanted
      where d.user_id = (select auth.uid()) and private.fold(mine) = private.fold(wanted)))
$$;

create or replace function public.search_people(q text default '', p_city text default '', p_hours int default null)
returns setof public.profiles
language sql stable set search_path = '' as $$
  select p.* from public.profiles p
  left join public.profile_details d on d.user_id = p.id
  left join public.profile_member_details m on m.user_id = p.id
  where p.seeking_team
    and (q = '' or private.matches(private.fold(p.full_name || ' ' || coalesce(d.title, '') || ' ' || private.join_text(d.skills)), q))
    and (p_city = '' or private.matches(private.fold(d.city), p_city))
    and (p_hours is null or m.weekly_hours >= p_hours)
$$;
create index profiles_seeking on public.profiles (created_at desc) where seeking_team;

-- ----------------------------------------------------------------- execution
revoke execute on function private.reserved_username, private.guard_name, private.guard_new_member_edit,
  private.forget_notifications, private.can_upload, private.find_topics, public.my_unused_images from public, anon, authenticated;
grant execute on function private.find_topics to anon, authenticated;
grant execute on function private.can_upload, public.my_unused_images to authenticated;
