-- ============================================================
-- Trading accounts + idea-linked trades
-- Run once in Supabase: SQL Editor > New Query. Safe to run again.
-- Existing trades are kept; they show as "Older trades".
-- ============================================================
create table if not exists public.trading_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('funded', 'personal')),
  name text not null,
  size numeric(12,2) not null check (size > 0),
  created_at timestamptz not null default now(),
  constraint personal_size_limit check (type <> 'personal' or size <= 1000)
);

alter table public.trading_accounts enable row level security;

drop policy if exists "accounts_own" on public.trading_accounts;
create policy "accounts_own" on public.trading_accounts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

do $$
declare t text;
begin
  foreach t in array array['funded_trades', 'personal_trades'] loop
    execute format('alter table public.%I
      add column if not exists account_id uuid references public.trading_accounts(id) on delete restrict,
      add column if not exists idea_id text,
      add column if not exists entry_no int not null default 1,
      add column if not exists status text check (status in (''open'', ''closed'')),
      add column if not exists entry_price numeric,
      add column if not exists stop_loss numeric,
      add column if not exists take_profit numeric,
      add column if not exists exit_price numeric,
      add column if not exists pnl_usd numeric,
      add column if not exists notes text', t);
    -- cents matter on small accounts
    execute format('alter table public.%I
      alter column risk_usd type numeric,
      alter column gain_usd type numeric', t);
    -- never more than one "entry 1" and one "entry 2" per idea and account
    execute format('create unique index if not exists %I on public.%I (account_id, idea_id, entry_no)
      where idea_id is not null', t || '_idea_entry_idx', t);
  end loop;
end $$;
