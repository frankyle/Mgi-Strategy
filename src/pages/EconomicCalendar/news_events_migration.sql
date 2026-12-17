-- ============================================================================
--  MGI Strategy — NEWS WARNING setup  (run ONCE in Supabase > SQL Editor)
--  Safe to run again at any time: it only creates what is missing and
--  re-applies the permissions. Run the whole file, then read the 3 result
--  tables at the bottom: if they show data, the database side is ready.
--
--  Times are stored in YOUR local time (Tanzania, EAT):
--    event_date = the day you trade, event_time = 'HH:mm' ('' = all day).
-- ============================================================================

-- 1) The red-folder news you keep ------------------------------------------------
create table if not exists public.news_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_date  date not null,
  event_time  text not null default '',
  currency    text not null,
  title       text not null,
  impact      text not null default 'high',
  forecast    text,
  previous    text,
  actual      text,
  source      text not null default 'forexfactory',   -- 'forexfactory' | 'screenshot'
  created_at  timestamptz not null default now(),
  constraint news_events_unique unique (user_id, event_date, event_time, currency, title)
);

create index if not exists news_events_user_date_idx
  on public.news_events (user_id, event_date);

-- 2) Which days have been fully checked ---------------------------------------
--    "SAFE TO TRADE" is only ever shown for a day listed here. A day with no
--    saved news and no check is shown as "NO NEWS DATA", never as safe.
create table if not exists public.news_days_checked (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day         date not null,
  source      text not null default 'forexfactory',
  checked_at  timestamptz not null default now(),
  primary key (user_id, day)
);

-- 3) Row Level Security: each user only sees / writes their own rows ------------
alter table public.news_events       enable row level security;
alter table public.news_days_checked enable row level security;

drop policy if exists "news_events select own" on public.news_events;
drop policy if exists "news_events insert own" on public.news_events;
drop policy if exists "news_events update own" on public.news_events;
drop policy if exists "news_events delete own" on public.news_events;

create policy "news_events select own" on public.news_events
  for select to authenticated using (auth.uid() = user_id);
create policy "news_events insert own" on public.news_events
  for insert to authenticated with check (auth.uid() = user_id);
create policy "news_events update own" on public.news_events
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "news_events delete own" on public.news_events
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "news_days_checked select own" on public.news_days_checked;
drop policy if exists "news_days_checked insert own" on public.news_days_checked;
drop policy if exists "news_days_checked update own" on public.news_days_checked;
drop policy if exists "news_days_checked delete own" on public.news_days_checked;

create policy "news_days_checked select own" on public.news_days_checked
  for select to authenticated using (auth.uid() = user_id);
create policy "news_days_checked insert own" on public.news_days_checked
  for insert to authenticated with check (auth.uid() = user_id);
create policy "news_days_checked update own" on public.news_days_checked
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "news_days_checked delete own" on public.news_days_checked
  for delete to authenticated using (auth.uid() = user_id);

-- 4) Table permissions for the logged-in app user -----------------------------
grant select, insert, update, delete on public.news_events       to authenticated;
grant select, insert, update, delete on public.news_days_checked to authenticated;

-- 5) Make the API see the new tables immediately -------------------------------
notify pgrst, 'reload schema';

-- ============================================================================
--  CHECKS — you should see rows in the first two results
-- ============================================================================
-- (a) columns of news_events
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'news_events'
order by ordinal_position;

-- (b) security policies (expect 4 for each table)
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public' and tablename in ('news_events', 'news_days_checked')
order by tablename, cmd;

-- (c) how many red folders are saved so far (0 is fine on the first run)
select count(*) as saved_red_folders from public.news_events;
