-- Infellas: permission helpers, triggers and callable functions.

-- ---------------------------------------------------------- permission helpers

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()))
$$;

-- Signed in, has a confirmed profile and is not blocked.
create function private.is_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()))
     and not exists (select 1 from public.blocked_members where user_id = (select auth.uid()))
$$;

create function private.is_owner(sid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.startups where id = sid and owner_id = (select auth.uid()))
$$;

create function private.is_team(sid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.startups where id = sid and owner_id = (select auth.uid()))
      or exists (select 1 from public.startup_members where startup_id = sid and user_id = (select auth.uid()))
$$;

create function private.is_party(aid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications a join public.startups s on s.id = a.startup_id
    where a.id = aid and (select auth.uid()) in (a.applicant_id, s.owner_id))
$$;

create function private.can_message(aid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications a join public.startups s on s.id = a.startup_id
    where a.id = aid and a.status <> 'rejected' and (select auth.uid()) in (a.applicant_id, s.owner_id))
$$;

create function private.can_apply(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.roles r join public.startups s on s.id = r.startup_id
    where r.id = rid and r.is_open and s.owner_id <> (select auth.uid())
      and not exists (select 1 from public.startup_members m
                      where m.startup_id = s.id and m.user_id = (select auth.uid())))
$$;

-- GitHub and LinkedIn: both sides of an accepted application, or the founder
-- of a pending application whose applicant chose to share them.
create function private.can_see_links(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications a join public.startups s on s.id = a.startup_id
    where (a.status = 'accepted'
           and ((a.applicant_id = target and s.owner_id = (select auth.uid()))
             or (s.owner_id = target and a.applicant_id = (select auth.uid()))))
       or (a.status = 'pending' and a.share_links
           and a.applicant_id = target and s.owner_id = (select auth.uid())))
$$;

create function private.can_moderate(fid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin()
    or (exists (select 1 from public.forum_moderators m
                where m.user_id = (select auth.uid())
                  and (m.forum_id is null or m.forum_id = fid
                       or m.forum_id = (select parent_id from public.forums where id = fid)))
        and private.is_active())
$$;

create function private.can_post(fid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.forums where id = fid and parent_id is not null
                 and (not staff_only or private.can_moderate(fid)))
$$;

create function private.can_reply(tid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.topics where id = tid and (not locked or private.can_moderate(forum_id)))
$$;

create function private.can_react(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.replies where id = rid and author_id is distinct from (select auth.uid()))
$$;

create function private.can_moderate_topic(tid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.topics where id = tid and private.can_moderate(forum_id))
$$;

-- --------------------------------------------------------------------- limits

create function private.hit(p_bucket text, p_max int, p_window interval default '1 hour', p_user uuid default auth.uid()) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null then return true; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text || p_bucket, 0));
  delete from private.rate_events where user_id = p_user and bucket = p_bucket and at < now() - p_window;
  if (select count(*) from private.rate_events where user_id = p_user and bucket = p_bucket) >= p_max then
    return false;
  end if;
  insert into private.rate_events (user_id, bucket) values (p_user, p_bucket);
  return true;
end $$;

create function private.limit_rate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not private.hit(tg_argv[0], tg_argv[1]::int) then
    raise exception 'rate_limit' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger limit_rate before insert on public.comments for each row execute function private.limit_rate('post', '30');
create trigger limit_rate before insert on public.updates for each row execute function private.limit_rate('post', '30');
create trigger limit_rate before insert on public.topics for each row execute function private.limit_rate('topic', '10');
create trigger limit_rate before insert on public.replies for each row execute function private.limit_rate('reply', '30');
create trigger limit_rate before insert on public.application_messages for each row execute function private.limit_rate('message', '120');
create trigger limit_rate before insert on public.team_messages for each row execute function private.limit_rate('message', '120');
create trigger limit_rate before insert on public.workspace_items for each row execute function private.limit_rate('item', '120');
create trigger limit_rate before insert on public.events for each row execute function private.limit_rate('event', '5');
create trigger limit_rate before insert on public.reports for each row execute function private.limit_rate('report', '20');
create trigger limit_rate before insert on public.opportunity_reports for each row execute function private.limit_rate('report', '20');

create function private.limit_startups() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text || 'startup', 0));
  if (select count(*) from public.startups where owner_id = new.owner_id) >= 10 then
    raise exception 'startup_limit' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger limit_startups before insert on public.startups for each row execute function private.limit_startups();

-- ---------------------------------------------------------------------- slugs

create function private.set_slug() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  base text;
  taken boolean;
begin
  base := btrim(left(regexp_replace(private.fold(to_jsonb(new) ->> tg_argv[0]), '[^a-z0-9]+', '-', 'g'), 60), '-');
  if base = '' then base := left(new.id::text, 8); end if;
  execute format('select exists (select 1 from public.%I where slug = $1)', tg_table_name) into taken using base;
  if taken or base in ('yeni', 'basvurularim', 'gelen-basvurular', 'kisiler', 'basvuru', 'sayfa') then
    base := base || '-' || left(new.id::text, 8);
  end if;
  new.slug := base;
  return new;
end $$;
create trigger set_slug before insert on public.opportunities for each row execute function private.set_slug('name');
create trigger set_slug before insert on public.startups for each row execute function private.set_slug('name');
create trigger set_slug before insert on public.events for each row execute function private.set_slug('name');
create trigger set_slug before insert on public.roles for each row execute function private.set_slug('title');
create trigger set_slug before insert on public.topics for each row execute function private.set_slug('title');

-- ------------------------------------------------------------------ timestamps

create function private.touch() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger touch before update on public.startups for each row execute function private.touch();
create trigger touch before update on public.opportunities for each row execute function private.touch();

create function private.mark_edited() returns trigger
language plpgsql set search_path = '' as $$
begin new.edited_at := now(); return new; end $$;
create trigger mark_edited before update on public.comments for each row
  when (old.body is distinct from new.body) execute function private.mark_edited();
create trigger mark_edited before update on public.updates for each row
  when (old.body is distinct from new.body) execute function private.mark_edited();
create trigger mark_edited before update on public.replies for each row
  when (old.body is distinct from new.body) execute function private.mark_edited();
create trigger mark_edited before update on public.topics for each row
  when ((old.title, old.body, old.kind, old.tags) is distinct from (new.title, new.body, new.kind, new.tags))
  execute function private.mark_edited();

-- -------------------------------------------------------------------- counters

create function private.count_children() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  d int := case tg_op when 'INSERT' then 1 else -1 end;
  r jsonb := to_jsonb(case tg_op when 'INSERT' then new else old end);
begin
  if tg_table_name = 'topic_votes' then
    update public.topics set vote_count = vote_count + d where id = (r ->> 'topic_id')::uuid;
  else
    update public.events set attendee_count = attendee_count + d where id = (r ->> 'event_id')::uuid;
  end if;
  return null;
end $$;
create trigger count_children after insert or delete on public.topic_votes for each row execute function private.count_children();
create trigger count_children after insert or delete on public.event_attendees for each row execute function private.count_children();

-- -------------------------------------------------------------------- accounts

-- The profile is created only once the e-mail address is confirmed.
create function private.create_profile() returns trigger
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
  base := btrim(left(regexp_replace(private.fold(full_name), '[^a-z0-9]+', '-', 'g'), 22), '-');
  if length(base) < 3 then base := 'uye'; end if;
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
create trigger create_profile after insert or update of email_confirmed_at on auth.users
  for each row execute function private.create_profile();

create function public.has_password() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select encrypted_password <> '' from auth.users where id = auth.uid()), false)
$$;

-- Returns 'ok', 'wrong' or 'rate_limit'. Never raises, so attempts are counted.
create function private.check_password(p text) returns text
language plpgsql security definer set search_path = '' as $$
declare ok boolean;
begin
  if not private.hit('password', 10) then return 'rate_limit'; end if;
  select encrypted_password <> '' and encrypted_password = extensions.crypt(coalesce(p, ''), encrypted_password)
    into ok from auth.users where id = auth.uid();
  return case when ok then 'ok' else 'wrong' end;
end $$;

create function public.verify_password(p_password text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return 'wrong'; end if;
  return private.check_password(p_password);
end $$;

-- Password users confirm with their password. Others need a sign-in from the last 10 minutes.
create function private.reauthenticated(p_password text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return 'signin'; end if;
  if public.has_password() then return private.check_password(p_password); end if;
  if exists (select 1 from auth.sessions
             where id = nullif(auth.jwt() ->> 'session_id', '')::uuid and user_id = auth.uid()
               and created_at > now() - interval '10 minutes') then
    return 'ok';
  end if;
  return 'signin';
end $$;

create function public.delete_account(p_password text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare r text := private.reauthenticated(p_password);
begin
  if r = 'ok' then delete from auth.users where id = auth.uid(); end if;
  return r;
end $$;

-- Removes a sign-in method ('password', 'google' or 'github') unless it is the last one.
create function public.remove_login(p_method text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  providers text[];
  has_pw boolean := public.has_password();
begin
  if uid is null or p_method not in ('password', 'google', 'github') then return 'invalid'; end if;
  perform 1 from auth.users where id = uid for update;
  select coalesce(array_agg(provider), '{}') into providers from auth.identities where user_id = uid and provider <> 'email';
  if cardinality(providers) + has_pw::int <= 1 then return 'last'; end if;
  if p_method = 'password' then
    update auth.users set encrypted_password = '' where id = uid;
    delete from auth.identities where user_id = uid and provider = 'email';
  else
    delete from auth.identities where user_id = uid and provider = p_method;
    if not exists (select 1 from auth.identities where user_id = uid) then
      insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
      select id::text, id, jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), 'email', now(), now()
      from auth.users where id = uid;
    end if;
  end if;
  update auth.users u set raw_app_meta_data = coalesce(raw_app_meta_data, '{}')
    || (select jsonb_build_object('provider', min(provider), 'providers', jsonb_agg(distinct provider))
        from auth.identities where user_id = uid)
    where id = uid;
  return 'ok';
end $$;

-- --------------------------------------------------------------- notifications

create function private.notify(p_user uuid, p_kind text, p_subject text, p_url text, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null or p_user = auth.uid() then return; end if;
  if exists (select 1 from public.user_settings where user_id = p_user and p_kind = any (muted)) then return; end if;
  insert into public.notifications (user_id, kind, subject, url, data)
    values (p_user, p_kind, p_subject, p_url, p_data)
    on conflict (user_id, kind, subject) where read_at is null do nothing;
end $$;

create function private.my_name() returns text
language sql stable security definer set search_path = '' as $$
  select full_name from public.profiles where id = auth.uid()
$$;

create function private.fill_application() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select startup_id into new.startup_id from public.roles where id = new.role_id;
  return new;
end $$;
create trigger fill_application before insert on public.applications for each row execute function private.fill_application();

create function private.on_application() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s public.startups; role_title text;
begin
  select * into s from public.startups where id = new.startup_id;
  select title into role_title from public.roles where id = new.role_id;
  if tg_op = 'INSERT' then
    perform private.notify(s.owner_id, 'application', new.id::text, '/ekip/basvuru/' || new.id || '/',
      jsonb_build_object('actor', private.my_name(), 'startup', s.name, 'role', role_title));
  elsif new.status <> old.status then
    perform private.notify(new.applicant_id, 'decision', new.id::text, '/ekip/basvuru/' || new.id || '/',
      jsonb_build_object('startup', s.name, 'role', role_title, 'status', new.status));
  end if;
  return null;
end $$;
create trigger on_application after insert or update of status on public.applications for each row execute function private.on_application();

create function private.on_application_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a public.applications; s public.startups;
begin
  select * into a from public.applications where id = new.application_id;
  select * into s from public.startups where id = a.startup_id;
  perform private.notify(case when new.author_id = a.applicant_id then s.owner_id else a.applicant_id end,
    'application_message', a.id::text, '/ekip/basvuru/' || a.id || '/',
    jsonb_build_object('actor', private.my_name(), 'startup', s.name));
  return null;
end $$;
create trigger on_message after insert on public.application_messages for each row execute function private.on_application_message();

create function private.on_startup_post() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s public.startups; actor text := private.my_name();
begin
  select * into s from public.startups where id = new.startup_id;
  if tg_table_name = 'team_messages' then
    perform private.notify(u, 'team_message', s.id::text, '/calisma-alani/' || s.slug || '/mesajlar/',
      jsonb_build_object('actor', actor, 'startup', s.name))
    from (select s.owner_id as u union select user_id from public.startup_members where startup_id = s.id) t;
  elsif tg_table_name = 'comments' then
    perform private.notify(s.owner_id, 'comment', s.id::text, '/startuplar/' || s.slug || '/#yorumlar',
      jsonb_build_object('actor', actor, 'startup', s.name));
  else
    perform private.notify(f.user_id, 'update', s.id::text, '/startuplar/' || s.slug || '/#guncellemeler',
      jsonb_build_object('startup', s.name))
    from public.follows f where f.startup_id = s.id;
  end if;
  return null;
end $$;
create trigger on_post after insert on public.team_messages for each row execute function private.on_startup_post();
create trigger on_post after insert on public.comments for each row execute function private.on_startup_post();
create trigger on_post after insert on public.updates for each row execute function private.on_startup_post();

-- ---------------------------------------------------------------------- forum

-- Members in their first three days get daily caps and at most two links per post.
create function private.guard_new_member() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.profiles where id = auth.uid() and created_at > now() - interval '3 days')
     and not private.is_admin() then
    if not private.hit('new_' || tg_table_name, case tg_table_name when 'topics' then 5 else 25 end, interval '1 day') then
      raise exception 'new_member_limit' using errcode = 'P0001';
    end if;
    if (select count(*) from regexp_matches(new.body, 'https?://', 'gi')) > 2 then
      raise exception 'new_member_links' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
create trigger guard_new_member before insert on public.topics for each row execute function private.guard_new_member();
create trigger guard_new_member before insert on public.replies for each row execute function private.guard_new_member();

create function private.refresh_forum(fid uuid) returns void
language sql security definer set search_path = '' as $$
  update public.forums f set
    topic_count = (select count(*) from public.topics where forum_id = fid),
    post_count = (select count(*) + coalesce(sum(reply_count), 0) from public.topics where forum_id = fid),
    last_topic_id = (select id from public.topics where forum_id = fid order by last_post_at desc limit 1)
  where f.id = fid
$$;

create function private.refresh_stats(uid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare n_topics int; n_replies int; n_solutions int; n_votes int; n_reactions int;
begin
  if uid is null or not exists (select 1 from public.profiles where id = uid) then return; end if;
  select count(*) into n_topics from public.topics where author_id = uid;
  select count(*) into n_replies from public.replies where author_id = uid;
  select count(*) into n_solutions from public.topics t join public.replies r on r.id = t.solution_id
    where r.author_id = uid and t.author_id is distinct from uid;
  select count(*) into n_votes from public.topic_votes v join public.topics t on t.id = v.topic_id
    where t.author_id = uid and v.user_id <> uid;
  select count(*) into n_reactions from public.reply_reactions x join public.replies r on r.id = x.reply_id
    where r.author_id = uid and x.user_id <> uid;
  insert into public.forum_stats (user_id, topics, replies, solutions, reputation)
    values (uid, n_topics, n_replies, n_solutions, n_votes * 2 + n_reactions + n_solutions * 10)
    on conflict (user_id) do update set topics = excluded.topics, replies = excluded.replies,
      solutions = excluded.solutions, reputation = excluded.reputation;
end $$;

create function private.on_topic() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.topic_follows (topic_id, user_id) values (new.id, new.author_id) on conflict do nothing;
    insert into public.topic_reads (topic_id, user_id) values (new.id, new.author_id) on conflict do nothing;
    perform private.notify_mentions(new.body, '/forum/konu/' || new.slug || '/', new.id, new.title);
  end if;
  if tg_op <> 'INSERT' then
    perform private.refresh_forum(old.forum_id);
    if tg_op = 'DELETE' then
      perform private.refresh_stats(old.author_id);
    elsif old.solution_id is distinct from new.solution_id then
      perform private.refresh_stats(r.author_id) from public.replies r where r.id in (old.solution_id, new.solution_id);
    end if;
  end if;
  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and new.forum_id <> old.forum_id) then
    perform private.refresh_forum(new.forum_id);
  end if;
  if tg_op = 'INSERT' then perform private.refresh_stats(new.author_id); end if;
  return null;
end $$;

create function private.mentioned(p_body text) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct p.id from public.profiles p
  where p.username in (
    select m[1] from regexp_matches(p_body, '(?:^|[^a-z0-9@/])@([a-z0-9][a-z0-9-]{1,28}[a-z0-9])', 'g') m limit 10)
$$;

create function private.notify_mentions(p_body text, p_url text, p_topic uuid, p_title text) returns void
language sql security definer set search_path = '' as $$
  select private.notify(u, 'mention', p_topic::text, p_url,
    jsonb_build_object('actor', private.my_name(), 'topic', p_title))
  from private.mentioned(p_body) u
$$;

create trigger on_topic after insert or delete or update of forum_id, reply_count, solution_id on public.topics
  for each row execute function private.on_topic();

create function private.number_reply() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.topics set reply_seq = reply_seq + 1 where id = new.topic_id returning reply_seq into new.no;
  return new;
end $$;
create trigger number_reply before insert on public.replies for each row execute function private.number_reply();

create function private.on_reply() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t public.topics; link text;
begin
  if tg_op = 'INSERT' then
    update public.topics set reply_count = reply_count + 1, last_post_at = new.created_at, last_poster_id = new.author_id
      where id = new.topic_id returning * into t;
    insert into public.topic_reads (topic_id, user_id) values (t.id, new.author_id)
      on conflict (topic_id, user_id) do update set read_at = now();
    link := '/forum/ileti/' || new.id || '/';
    perform private.notify_mentions(new.body, link, t.id, t.title);
    perform private.notify(f.user_id, 'reply', t.id::text, link,
      jsonb_build_object('actor', private.my_name(), 'topic', t.title))
    from public.topic_follows f
    where f.topic_id = t.id and f.user_id not in (select private.mentioned(new.body));
    perform private.refresh_stats(new.author_id);
  else
    update public.topics set
      reply_count = greatest(reply_count - 1, 0),
      last_post_at = coalesce((select max(created_at) from public.replies where topic_id = old.topic_id), created_at),
      last_poster_id = case when exists (select 1 from public.replies where topic_id = old.topic_id)
        then (select author_id from public.replies where topic_id = old.topic_id order by created_at desc limit 1) else author_id end
      where id = old.topic_id;
    perform private.refresh_stats(old.author_id);
  end if;
  return null;
end $$;

create function private.clear_solution() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.topics set solution_id = null, solved = false where solution_id = old.id;
  return old;
end $$;
create trigger clear_solution before delete on public.replies for each row execute function private.clear_solution();
create trigger on_reply after insert or delete on public.replies for each row execute function private.on_reply();

create function private.on_reaction() returns trigger
language plpgsql security definer set search_path = '' as $$
declare rid uuid := case tg_op when 'DELETE' then old.reply_id else new.reply_id end; author uuid;
begin
  update public.replies set reaction_counts = coalesce(
    (select jsonb_object_agg(kind, n) from (select kind, count(*) n from public.reply_reactions where reply_id = rid group by kind) x), '{}')
    where id = rid returning author_id into author;
  perform private.refresh_stats(author);
  return null;
end $$;
create trigger on_reaction after insert or delete or update on public.reply_reactions for each row execute function private.on_reaction();

create function private.on_vote() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.refresh_stats(author_id) from public.topics
    where id = case tg_op when 'DELETE' then old.topic_id else new.topic_id end;
  return null;
end $$;
create trigger on_vote after insert or delete on public.topic_votes for each row execute function private.on_vote();

-- Counts a view and, for a member, marks the topic as read.
create function public.view_topic(p_id uuid, p_count boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_count then update public.topics set view_count = view_count + 1 where id = p_id; end if;
  if exists (select 1 from public.profiles where id = auth.uid()) and exists (select 1 from public.topics where id = p_id) then
    insert into public.topic_reads (topic_id, user_id) values (p_id, auth.uid())
      on conflict (topic_id, user_id) do update set read_at = now();
  end if;
end $$;

-- The author or a moderator picks (or clears) the answer that solved the topic.
create function public.choose_solution(p_topic uuid, p_reply uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.topics;
begin
  select * into t from public.topics where id = p_topic for update;
  if t.id is null or not private.is_active() or not (t.author_id = auth.uid() or private.can_moderate(t.forum_id)) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_reply is not null and not exists (select 1 from public.replies where id = p_reply and topic_id = p_topic) then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  update public.topics set solution_id = p_reply, solved = p_reply is not null where id = p_topic;
end $$;

create function public.moderate_topic(p_topic uuid, p_action text, p_forum uuid default null, p_reason text default null) returns void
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
      if not exists (select 1 from public.forums where id = p_forum and parent_id is not null) then
        raise exception 'not_found' using errcode = 'P0001';
      end if;
      update public.topics set forum_id = p_forum where id = p_topic;
    when 'delete' then delete from public.topics where id = p_topic;
    else raise exception 'not_found' using errcode = 'P0001';
  end case;
  insert into public.moderation_log (moderator_id, action, topic_title, topic_id, reason)
    values (auth.uid(), p_action, t.title, t.id, nullif(left(btrim(p_reason), 200), ''));
end $$;

create function public.moderate_reply(p_reply uuid, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.topics;
begin
  select tp.* into t from public.topics tp join public.replies r on r.topic_id = tp.id where r.id = p_reply;
  if t.id is null or not private.can_moderate(t.forum_id) then raise exception 'not_allowed' using errcode = '42501'; end if;
  delete from public.replies where id = p_reply;
  insert into public.moderation_log (moderator_id, action, topic_title, topic_id, reason)
    values (auth.uid(), 'delete_reply', t.title, t.id, nullif(left(btrim(p_reason), 200), ''));
end $$;

create function public.set_moderator(p_user uuid, p_forum uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_on then
    insert into public.forum_moderators (user_id, forum_id) values (p_user, p_forum) on conflict do nothing;
  else
    delete from public.forum_moderators where user_id = p_user and forum_id is not distinct from p_forum;
  end if;
end $$;

create function public.can_moderate_forum(p_forum uuid) returns boolean
language sql stable security definer set search_path = '' as $$ select private.can_moderate(p_forum) $$;

-- Runs daily. Reminds once per saved opportunity, and again if its deadline moves.
create function private.remind_deadlines() returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in
    update public.saved_opportunities s set reminded_for = o.deadline
    from public.opportunities o
    where o.id = s.opportunity_id and o.published
      and o.deadline between private.today() and private.today() + 7
      and s.reminded_for is distinct from o.deadline
    returning s.user_id, o.id, o.slug, o.name, o.deadline, o.checked_on
  loop
    perform private.notify(r.user_id, 'deadline', r.id::text, '/firsatlar/' || r.slug || '/',
      jsonb_build_object('opportunity', r.name, 'deadline', r.deadline, 'checked', r.checked_on is not null));
  end loop;
end $$;

-- ----------------------------------------------------------------------- team

create function public.decide_application(p_id uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.applications;
begin
  select * into a from public.applications where id = p_id for update;
  if a.id is null or not private.is_owner(a.startup_id) or not private.is_active() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if a.status <> 'pending' then raise exception 'already_decided' using errcode = 'P0001'; end if;
  update public.applications
    set status = case when p_accept then 'accepted' else 'rejected' end, decided_at = now()
    where id = p_id;
  if p_accept then
    insert into public.startup_members (startup_id, user_id, role_title)
      select a.startup_id, a.applicant_id, title from public.roles where id = a.role_id
      on conflict do nothing;
  end if;
end $$;

-- Leaving a team ends its accepted applications, so the person may apply again later.
create function private.on_member_left() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.applications set ended_at = now()
    where startup_id = old.startup_id and applicant_id = old.user_id and status = 'accepted' and ended_at is null;
  delete from public.notifications
    where user_id = old.user_id and kind = 'team_message' and subject = old.startup_id::text;
  return null;
end $$;
create trigger on_member_left after delete on public.startup_members for each row execute function private.on_member_left();

-- -------------------------------------------------------------------- reports

create function private.fill_report() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t uuid := new.target_id;
begin
  if new.target_type = 'startup' then
    select owner_id, name || E'\n' || tagline || E'\n' || problem || E'\n' || solution, '/startuplar/' || slug || '/'
      into new.author_id, new.snapshot, new.url from public.startups where id = t;
  elsif new.target_type = 'comment' then
    select c.author_id, c.body, '/startuplar/' || s.slug || '/#yorumlar' into new.author_id, new.snapshot, new.url
      from public.comments c join public.startups s on s.id = c.startup_id where c.id = t;
  elsif new.target_type = 'update' then
    select u.author_id, u.body, '/startuplar/' || s.slug || '/#guncellemeler' into new.author_id, new.snapshot, new.url
      from public.updates u join public.startups s on s.id = u.startup_id where u.id = t;
  elsif new.target_type = 'topic' then
    select author_id, title || E'\n' || body, '/forum/konu/' || slug || '/' into new.author_id, new.snapshot, new.url
      from public.topics where id = t;
  elsif new.target_type = 'reply' then
    select r.author_id, r.body, '/forum/ileti/' || r.id || '/' into new.author_id, new.snapshot, new.url
      from public.replies r join public.topics p on p.id = r.topic_id where r.id = t;
  elsif new.target_type = 'event' then
    select owner_id, name || E'\n' || description, '/etkinlikler/' || slug || '/' into new.author_id, new.snapshot, new.url
      from public.events where id = t;
  elsif new.target_type = 'profile' then
    select id, full_name, '/uye/' || username || '/' into new.author_id, new.snapshot, new.url
      from public.profiles where id = t;
  elsif new.target_type = 'application_message' then
    select author_id, body into new.author_id, new.snapshot
      from public.application_messages where id = t and private.is_party(application_id);
  elsif new.target_type = 'team_message' then
    select author_id, body into new.author_id, new.snapshot
      from public.team_messages where id = t and private.is_team(startup_id);
  end if;
  if new.snapshot is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger fill_report before insert on public.reports for each row execute function private.fill_report();

create function public.resolve_report(p_id uuid, p_remove boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.reports;
begin
  if not private.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into r from public.reports where id = p_id for update;
  if r.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if p_remove then
    case r.target_type
      when 'startup' then delete from public.startups where id = r.target_id;
      when 'comment' then delete from public.comments where id = r.target_id;
      when 'update' then delete from public.updates where id = r.target_id;
      when 'topic' then delete from public.topics where id = r.target_id;
      when 'reply' then delete from public.replies where id = r.target_id;
      when 'event' then delete from public.events where id = r.target_id;
      when 'application_message' then delete from public.application_messages where id = r.target_id;
      when 'team_message' then delete from public.team_messages where id = r.target_id;
      else raise exception 'not_allowed' using errcode = '42501';
    end case;
  end if;
  -- A private message's text is kept only while its report is open.
  update public.reports
    set status = case when p_remove then 'removed' else 'closed' end, resolved_at = now(),
        snapshot = case when target_type in ('application_message', 'team_message') then null else snapshot end
    where status = 'open' and (id = p_id or (p_remove and target_type = r.target_type and target_id = r.target_id));
end $$;

-- ---------------------------------------------------------------------- admin

create function public.set_blocked(p_user uuid, p_blocked boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() or exists (select 1 from public.admins where user_id = p_user) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_blocked then
    insert into public.blocked_members (user_id, blocked_by) values (p_user, auth.uid()) on conflict do nothing;
  else
    delete from public.blocked_members where user_id = p_user;
  end if;
end $$;

create function public.admin_members(p_q text default '', p_limit int default 25, p_offset int default 0)
returns table (id uuid, username text, full_name text, email text, created_at timestamptz,
               startup_count bigint, is_admin boolean, is_blocked boolean, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  return query
    select p.id, p.username, p.full_name, u.email::text, p.created_at,
      (select count(*) from public.startups s where s.owner_id = p.id),
      exists (select 1 from public.admins a where a.user_id = p.id),
      exists (select 1 from public.blocked_members b where b.user_id = p.id),
      count(*) over ()
    from public.profiles p join auth.users u on u.id = p.id
    where private.matches(private.fold(p.full_name || ' ' || p.username || ' ' || u.email), p_q)
    order by position(private.fold(p_q) in private.fold(p.full_name || ' ' || p.username || ' ' || u.email)) > 0 desc,
      p.created_at desc limit least(p_limit, 100) offset p_offset;
end $$;

-- Deliberately leaves out the application text and messages.
create function public.admin_applications(p_limit int default 25, p_offset int default 0)
returns table (id uuid, applicant text, username text, startup text, startup_slug text, role text,
               status text, created_at timestamptz, decided_at timestamptz, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  return query
    select a.id, p.full_name, p.username, s.name, s.slug, r.title, a.status, a.created_at, a.decided_at, count(*) over ()
    from public.applications a
    join public.profiles p on p.id = a.applicant_id
    join public.startups s on s.id = a.startup_id
    join public.roles r on r.id = a.role_id
    order by a.created_at desc limit least(p_limit, 100) offset p_offset;
end $$;

create function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if not private.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  with rows as (
    select 'members' k, created_at c from public.profiles
    union all select 'startups', created_at from public.startups
    union all select 'applications', created_at from public.applications
    union all select 'comments', created_at from public.comments
    union all select 'topics', created_at from public.topics
    union all select 'replies', created_at from public.replies
    union all select 'events', created_at from public.events
  ), kinds as (
    select unnest(array['members','startups','applications','comments','topics','replies','events']) k
  ), per as (
    select kinds.k, jsonb_build_object(
      'total', count(c),
      'd7', count(c) filter (where c > now() - interval '7 days'),
      'd7p', count(c) filter (where c <= now() - interval '7 days' and c > now() - interval '14 days'),
      'd30', count(c) filter (where c > now() - interval '30 days'),
      'd30p', count(c) filter (where c <= now() - interval '30 days' and c > now() - interval '60 days'),
      'w12', count(c) filter (where c > now() - interval '84 days'),
      'w12p', count(c) filter (where c <= now() - interval '84 days' and c > now() - interval '168 days')) v
    from kinds left join rows on rows.k = kinds.k group by kinds.k
  )
  select jsonb_build_object(
    'counts', (select jsonb_object_agg(k, v) from per),
    'fields', (select coalesce(jsonb_object_agg(field, n), '{}') from (select field, count(*) n from public.startups group by field) x),
    'stages', (select coalesce(jsonb_object_agg(stage, n), '{}') from (select stage, count(*) n from public.startups group by stage) x),
    'outcomes', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from public.applications group by status) x),
    'open_reports', (select count(*) from public.reports where status = 'open'),
    'open_opportunity_reports', (select count(*) from public.opportunity_reports where status = 'open')
  ) into result;
  return result;
end $$;

-- --------------------------------------------------------------------- search

create function public.search_opportunities(q text default '') returns setof public.opportunities
language sql stable set search_path = '' as $$
  select * from public.opportunities o where private.matches(o.search, q)
$$;

create function public.search_events(q text default '') returns setof public.events
language sql stable set search_path = '' as $$
  select * from public.events e where private.matches(e.search, q)
$$;

create function public.search_startups(q text default '', only_hiring boolean default false) returns setof public.startups
language sql stable set search_path = '' as $$
  select * from public.startups s
  where private.matches(s.search || ' ' || coalesce(
    (select string_agg(r.search, ' ') from public.roles r where r.startup_id = s.id and r.is_open), ''), q)
    and (not only_hiring or exists (select 1 from public.roles r where r.startup_id = s.id and r.is_open))
$$;

create function public.search_roles(q text default '', only_mine boolean default false, p_city text default '', p_opportunity uuid default null)
returns setof public.roles
language sql stable set search_path = '' as $$
  select r.* from public.roles r join public.startups s on s.id = r.startup_id
  where r.is_open
    and private.matches(r.search || ' ' || private.fold(s.name), q)
    and (p_city = '' or s.city = p_city)
    and (p_opportunity is null or s.opportunity_id = p_opportunity)
    and (not only_mine or exists (
      select 1 from public.profile_details d, unnest(d.skills) mine, unnest(r.skills) wanted
      where d.user_id = (select auth.uid()) and private.fold(mine) = private.fold(wanted)))
$$;

create function public.search_people(q text default '', p_city text default '', p_hours int default null)
returns setof public.profiles
language sql stable set search_path = '' as $$
  select p.* from public.profiles p
  left join public.profile_details d on d.user_id = p.id
  left join public.profile_member_details m on m.user_id = p.id
  where p.seeking_team
    and private.matches(private.fold(p.full_name || ' ' || coalesce(d.title, '') || ' ' || private.join_text(d.skills)), q)
    and private.matches(private.fold(d.city), p_city)
    and (p_hours is null or m.weekly_hours >= p_hours)
$$;

create function public.search_topics(q text default '', only_unread boolean default false, only_followed boolean default false)
returns setof public.topics
language sql stable set search_path = '' as $$
  select * from public.topics t
  where private.matches(t.search, q)
    and (not only_unread or not exists (
      select 1 from public.topic_reads r where r.topic_id = t.id and r.user_id = (select auth.uid()) and r.read_at >= t.last_post_at))
    and (not only_followed or exists (
      select 1 from public.topic_follows f where f.topic_id = t.id and f.user_id = (select auth.uid())))
$$;

-- ----------------------------------------------------------------- data export

create function public.export_my_data() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'exported_at', now(),
    'profile', (select to_jsonb(p) || to_jsonb(d) || to_jsonb(m) || to_jsonb(l) - 'user_id'
      from public.profiles p join public.profile_details d on d.user_id = p.id
      join public.profile_member_details m on m.user_id = p.id join public.profile_links l on l.user_id = p.id
      where p.id = auth.uid()),
    'settings', (select to_jsonb(s) from public.user_settings s where user_id = auth.uid()),
    'startups', (select coalesce(jsonb_agg(to_jsonb(s) - 'search'), '[]') from public.startups s where owner_id = auth.uid()),
    'roles', (select coalesce(jsonb_agg(to_jsonb(r) - 'search'), '[]') from public.roles r join public.startups s on s.id = r.startup_id where s.owner_id = auth.uid()),
    'teams', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.startup_members t where user_id = auth.uid()),
    'applications', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.applications a where applicant_id = auth.uid()),
    'application_messages', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.application_messages a where author_id = auth.uid()),
    'team_messages', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.team_messages a where author_id = auth.uid()),
    'workspace_items', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.workspace_items a where author_id = auth.uid()),
    'updates', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.updates a where author_id = auth.uid()),
    'comments', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.comments a where author_id = auth.uid()),
    'topics', (select coalesce(jsonb_agg(to_jsonb(a) - 'search'), '[]') from public.topics a where author_id = auth.uid()),
    'replies', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.replies a where author_id = auth.uid()),
    'votes', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.topic_votes a where user_id = auth.uid()),
    'reactions', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.reply_reactions a where user_id = auth.uid()),
    'topic_follows', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.topic_follows a where user_id = auth.uid()),
    'topic_reads', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.topic_reads a where user_id = auth.uid()),
    'events', (select coalesce(jsonb_agg(to_jsonb(a) - 'search'), '[]') from public.events a where owner_id = auth.uid()),
    'event_attendance', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.event_attendees a where user_id = auth.uid()),
    'saved_opportunities', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.saved_opportunities a where user_id = auth.uid()),
    'follows', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.follows a where user_id = auth.uid()),
    'notifications', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from public.notifications a where user_id = auth.uid())
  )
$$;

-- ------------------------------------------------------------------ execution

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.search_opportunities, public.search_events, public.search_startups,
  public.search_roles, public.search_people, public.search_topics, public.view_topic to anon, authenticated;
grant execute on function public.has_password, public.verify_password, public.delete_account, public.remove_login,
  public.decide_application, public.resolve_report, public.set_blocked, public.admin_members,
  public.admin_applications, public.admin_stats, public.export_my_data,
  public.choose_solution, public.moderate_topic, public.moderate_reply, public.set_moderator, public.can_moderate_forum
  to authenticated;

-- Only the helpers used inside policies, checks and search stay callable.
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.fold, private.join_text, private.matches, private.is_link, private.short_list,
  private.today, private.is_admin, private.is_active, private.is_owner, private.is_team, private.is_party,
  private.can_message, private.can_apply, private.can_see_links, private.can_moderate, private.can_post,
  private.can_reply, private.can_react, private.can_moderate_topic, private.touch, private.mark_edited
  to anon, authenticated;
