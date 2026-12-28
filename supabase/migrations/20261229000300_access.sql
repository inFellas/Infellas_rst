-- Infellas: row level security, column grants, storage, realtime and schedules.
-- Column grants decide which fields a member may ever write; policies decide which rows.

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
alter table private.rate_events enable row level security;

-- ------------------------------------------------------------------- profiles
grant select on public.profiles, public.profile_details to anon, authenticated;
grant select on public.profile_member_details, public.profile_links, public.user_settings to authenticated;
grant update (username, full_name, avatar_path, seeking_team) on public.profiles to authenticated;
grant update (members_only, title, bio, city, skills, website) on public.profile_details to authenticated;
-- Visitors may run the shared page queries, but with no policy for them these tables return no rows.
grant select on public.profile_member_details, public.profile_links to anon;
grant update (fields, experience, weekly_hours) on public.profile_member_details to authenticated;
grant update (github, linkedin) on public.profile_links to authenticated;
grant update (lang, muted) on public.user_settings to authenticated;

create policy read_all on public.profiles for select to anon, authenticated using (true);
create policy edit_own on public.profiles for update to authenticated
  using (id = (select auth.uid()) and (select private.is_active())) with check (id = (select auth.uid()));

create policy read_public on public.profile_details for select to anon using (not members_only);
create policy read_members on public.profile_details for select to authenticated using (true);
create policy edit_own on public.profile_details for update to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active())) with check (user_id = (select auth.uid()));

create policy read_members on public.profile_member_details for select to authenticated using (true);
create policy edit_own on public.profile_member_details for update to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active())) with check (user_id = (select auth.uid()));

create policy read_matched on public.profile_links for select to authenticated
  using (user_id = (select auth.uid()) or private.can_see_links(user_id));
create policy edit_own on public.profile_links for update to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active())) with check (user_id = (select auth.uid()));

create policy read_own on public.user_settings for select to authenticated using (user_id = (select auth.uid()));
create policy edit_own on public.user_settings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- A member can see whether they themselves are an admin or blocked.
grant select on public.admins, public.blocked_members to authenticated;
create policy read_own on public.admins for select to authenticated using (user_id = (select auth.uid()));
create policy read_own on public.blocked_members for select to authenticated using (user_id = (select auth.uid()));

-- -------------------------------------------------------------- opportunities
grant select on public.opportunities to anon, authenticated;
grant insert (name, organization, kind, summary, conditions, support, key_dates, summary_en, conditions_en, support_en,
  key_dates_en, deadline, rolling, stages, city, url, checked_on, published) on public.opportunities to authenticated;
grant update (name, organization, kind, summary, conditions, support, key_dates, summary_en, conditions_en, support_en,
  key_dates_en, deadline, rolling, stages, city, url, checked_on, published) on public.opportunities to authenticated;
create policy read_published on public.opportunities for select to anon using (published);
create policy read_published_or_admin on public.opportunities for select to authenticated
  using (published or (select private.is_admin()));
create policy admin_add on public.opportunities for insert to authenticated with check ((select private.is_admin()));
create policy admin_edit on public.opportunities for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

grant select, delete on public.saved_opportunities to authenticated;
grant insert (opportunity_id) on public.saved_opportunities to authenticated;
create policy read_own on public.saved_opportunities for select to authenticated using (user_id = (select auth.uid()));
create policy add_own on public.saved_opportunities for insert to authenticated with check (user_id = (select auth.uid()));
create policy remove_own on public.saved_opportunities for delete to authenticated using (user_id = (select auth.uid()));

grant select on public.opportunity_reports to authenticated;
grant insert (opportunity_id, body), update (status) on public.opportunity_reports to authenticated;
create policy admin_read on public.opportunity_reports for select to authenticated using ((select private.is_admin()));
create policy add_own on public.opportunity_reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and (select private.is_active()));
create policy admin_edit on public.opportunity_reports for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- --------------------------------------------------------------------- events
grant select on public.events to anon, authenticated;
grant insert (name, description, starts_at, online, place, url), update (name, description, starts_at, online, place, url), delete
  on public.events to authenticated;
create policy read_all on public.events for select to anon, authenticated using (true);
create policy add_own on public.events for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.is_active()));
create policy edit_own on public.events for update to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_active())) with check (owner_id = (select auth.uid()));
create policy remove_own_or_admin on public.events for delete to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));

grant select, delete on public.event_attendees to authenticated;
grant insert (event_id) on public.event_attendees to authenticated;
create policy read_own on public.event_attendees for select to authenticated using (user_id = (select auth.uid()));
create policy add_own on public.event_attendees for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active())
    and exists (select 1 from public.events e where e.id = event_id
                and (e.starts_at at time zone 'Europe/Istanbul')::date >= private.today()));
create policy remove_own on public.event_attendees for delete to authenticated using (user_id = (select auth.uid()));

-- ------------------------------------------------------------------- startups
grant select on public.startups to anon, authenticated;
grant insert (name, tagline, problem, solution, audience, field, stage, city, logo_path, cover_path, demo_url, opportunity_id),
  update (name, tagline, problem, solution, audience, field, stage, city, logo_path, cover_path, demo_url, opportunity_id), delete
  on public.startups to authenticated;
create policy read_all on public.startups for select to anon, authenticated using (true);
create policy add_own on public.startups for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.is_active()));
create policy edit_own on public.startups for update to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_active())) with check (owner_id = (select auth.uid()));
create policy remove_own_or_admin on public.startups for delete to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));

grant select on public.roles to anon, authenticated;
grant insert (startup_id, title, kind, skills, work_mode, description),
  update (title, kind, skills, work_mode, description, is_open) on public.roles to authenticated;
create policy read_all on public.roles for select to anon, authenticated using (true);
create policy owner_add on public.roles for insert to authenticated
  with check (private.is_owner(startup_id) and (select private.is_active()));
create policy owner_edit on public.roles for update to authenticated
  using (private.is_owner(startup_id) and (select private.is_active())) with check (private.is_owner(startup_id));

grant select on public.startup_members to anon, authenticated;
grant update (hidden), delete on public.startup_members to authenticated;
create policy read_visible on public.startup_members for select to anon using (not hidden);
create policy read_visible_or_team on public.startup_members for select to authenticated
  using (not hidden or user_id = (select auth.uid()) or private.is_team(startup_id));
create policy hide_self on public.startup_members for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy leave_or_remove on public.startup_members for delete to authenticated
  using (user_id = (select auth.uid()) or private.is_owner(startup_id));

-- --------------------------------------------------------------- applications
grant select, delete on public.applications to authenticated;
grant insert (role_id, message, share_links) on public.applications to authenticated;
create policy read_party on public.applications for select to authenticated
  using (applicant_id = (select auth.uid()) or private.is_owner(startup_id));
create policy apply on public.applications for insert to authenticated
  with check (applicant_id = (select auth.uid()) and status = 'pending'
    and (select private.is_active()) and private.can_apply(role_id));
create policy withdraw on public.applications for delete to authenticated
  using (applicant_id = (select auth.uid()) and status = 'pending');

grant select on public.application_messages to authenticated;
grant insert (application_id, body) on public.application_messages to authenticated;
create policy read_party on public.application_messages for select to authenticated using (private.is_party(application_id));
create policy write_party on public.application_messages for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_active()) and private.can_message(application_id));

-- -------------------------------------------------- updates, comments, follows
grant select on public.updates, public.comments to anon, authenticated;
grant insert (startup_id, body), update (body), delete on public.updates, public.comments to authenticated;
create policy read_all on public.updates for select to anon, authenticated using (true);
create policy team_add on public.updates for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_active()) and private.is_team(startup_id));
create policy edit_own on public.updates for update to authenticated
  using (author_id = (select auth.uid()) and (select private.is_active())) with check (author_id = (select auth.uid()));
create policy remove on public.updates for delete to authenticated
  using (author_id = (select auth.uid()) or private.is_owner(startup_id) or (select private.is_admin()));

create policy read_all on public.comments for select to anon, authenticated using (true);
create policy add_own on public.comments for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_active()));
create policy edit_own on public.comments for update to authenticated
  using (author_id = (select auth.uid()) and (select private.is_active())) with check (author_id = (select auth.uid()));
create policy remove on public.comments for delete to authenticated
  using (author_id = (select auth.uid()) or private.is_owner(startup_id) or (select private.is_admin()));

grant select, delete on public.follows to authenticated;
grant insert (startup_id) on public.follows to authenticated;
create policy read_own on public.follows for select to authenticated using (user_id = (select auth.uid()));
create policy add_own on public.follows for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active()));
create policy remove_own on public.follows for delete to authenticated using (user_id = (select auth.uid()));

-- ------------------------------------------------------------------ workspace
grant select, delete on public.workspace_items to authenticated;
grant insert (startup_id, kind, title, body, url, due_on), update (done) on public.workspace_items to authenticated;
create policy team_read on public.workspace_items for select to authenticated using (private.is_team(startup_id));
create policy team_add on public.workspace_items for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_active()) and private.is_team(startup_id));
create policy team_check on public.workspace_items for update to authenticated
  using (kind = 'task' and private.is_team(startup_id) and (select private.is_active())) with check (private.is_team(startup_id));
create policy team_remove on public.workspace_items for delete to authenticated
  using (private.is_team(startup_id) and ((select private.is_active()) or author_id = (select auth.uid())));

grant select, delete on public.team_messages to authenticated;
grant insert (startup_id, body) on public.team_messages to authenticated;
create policy team_read on public.team_messages for select to authenticated using (private.is_team(startup_id));
create policy team_add on public.team_messages for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_active()) and private.is_team(startup_id));
create policy remove_own on public.team_messages for delete to authenticated
  using (author_id = (select auth.uid()) and private.is_team(startup_id));

-- ---------------------------------------------------------------------- forum
grant select on public.forums, public.forum_moderators, public.forum_stats, public.topics, public.replies to anon, authenticated;
create policy read_all on public.forums for select to anon, authenticated using (true);
create policy read_all on public.forum_moderators for select to anon, authenticated using (true);
create policy read_all on public.forum_stats for select to anon, authenticated using (true);

grant insert (forum_id, title, body, kind, tags), update (title, body, kind, tags, solved), delete on public.topics to authenticated;
create policy read_all on public.topics for select to anon, authenticated using (true);
create policy add_own on public.topics for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_active()) and private.can_post(forum_id));
create policy edit_own on public.topics for update to authenticated
  using (author_id = (select auth.uid()) and (select private.is_active())) with check (author_id = (select auth.uid()));
create policy remove_own_or_admin on public.topics for delete to authenticated
  using (author_id = (select auth.uid()) or (select private.is_admin()));

grant insert (topic_id, body), update (body), delete on public.replies to authenticated;
create policy read_all on public.replies for select to anon, authenticated using (true);
create policy add_own on public.replies for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_active()) and private.can_reply(topic_id));
create policy edit_own on public.replies for update to authenticated
  using (author_id = (select auth.uid()) and (select private.is_active()) and private.can_reply(topic_id))
  with check (author_id = (select auth.uid()));
create policy remove_own_or_admin on public.replies for delete to authenticated
  using (author_id = (select auth.uid()) or (select private.is_admin()));

grant select, delete on public.topic_votes, public.topic_follows, public.reply_reactions to authenticated;
grant insert (topic_id) on public.topic_votes, public.topic_follows to authenticated;
grant insert (reply_id, kind), update (kind) on public.reply_reactions to authenticated;
create policy read_own on public.topic_votes for select to authenticated using (user_id = (select auth.uid()));
create policy add_own on public.topic_votes for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active()));
create policy remove_own on public.topic_votes for delete to authenticated using (user_id = (select auth.uid()));
create policy read_own on public.topic_follows for select to authenticated using (user_id = (select auth.uid()));
create policy add_own on public.topic_follows for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active()));
create policy remove_own on public.topic_follows for delete to authenticated using (user_id = (select auth.uid()));
create policy read_own on public.reply_reactions for select to authenticated using (user_id = (select auth.uid()));
create policy add_own on public.reply_reactions for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active()) and private.can_react(reply_id));
create policy edit_own on public.reply_reactions for update to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active())) with check (user_id = (select auth.uid()));
create policy remove_own on public.reply_reactions for delete to authenticated using (user_id = (select auth.uid()));

grant select on public.topic_reads, public.moderation_log to authenticated;
grant select on public.topic_reads, public.topic_follows to anon; -- no policy for visitors: always empty
create policy read_own on public.topic_reads for select to authenticated using (user_id = (select auth.uid()));
create policy admin_read on public.moderation_log for select to authenticated using ((select private.is_admin()));

-- ----------------------------------------------------- notifications, reports
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy read_own on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy edit_own on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select on public.reports to authenticated;
grant insert (target_type, target_id, reason) on public.reports to authenticated;
create policy admin_read on public.reports for select to authenticated using ((select private.is_admin()));
create policy add_own on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and (select private.is_active()));

-- ------------------------------------------------------------------- storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy infellas_read_own on storage.objects for select to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy infellas_add_own on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.is_active()));
create policy infellas_remove_own on storage.objects for delete to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ------------------------------------------------------------------ realtime
alter publication supabase_realtime add table public.notifications, public.application_messages, public.team_messages;

-- ------------------------------------------------------------------ schedules
create extension if not exists pg_cron;
select cron.schedule('infellas-deadlines', '0 6 * * *', 'select private.remind_deadlines()');
select cron.schedule('infellas-rate-cleanup', '30 3 * * *', $$delete from private.rate_events where at < now() - interval '1 day'$$);
