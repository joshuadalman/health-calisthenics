-- ============================================================================
-- Built to Last — Couple Sync Table (100% isolated from Reseller tables)
--
-- NOTE BEFORE PUBLIC PUBLISHING:
-- Run this once in your Supabase SQL Editor to enable Couple Sync between
-- both phones. If Built to Last is ever published publicly, move this table
-- into its own dedicated Supabase project and update couple_sync.js.
-- ============================================================================

create table if not exists public.btl_couple_sync (
  couple_code text not null,
  member_id text not null,
  display_name text not null default '',
  icon text not null default 'his',
  today_date text not null default '',
  today_status text not null default '',
  active_today boolean not null default false,
  vitality_pct integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (couple_code, member_id)
);

alter table public.btl_couple_sync enable row level security;

drop policy if exists "btl_couple_sync_rw" on public.btl_couple_sync;
create policy "btl_couple_sync_rw"
  on public.btl_couple_sync
  for all
  using (true)
  with check (true);
