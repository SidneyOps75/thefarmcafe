-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Tables match the daily handwritten report: items sold (name + amount),
-- cash/mpesa totals, opening/closing stock per item, and expenses.

create table items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  unique (user_id, name)
);

create table daily_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  report_date date not null,
  image_path text not null,
  cash_total numeric(10,2) not null,
  mpesa_total numeric(10,2) not null,
  created_at timestamptz not null default now(),
  unique (user_id, report_date)
);

create table sale_lines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  report_id uuid not null references daily_reports on delete cascade,
  item_id uuid not null references items,
  amount numeric(10,2) not null
);

create table stock_counts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  report_id uuid not null references daily_reports on delete cascade,
  item_id uuid not null references items,
  opening_qty numeric(10,2) not null,
  closing_qty numeric(10,2) not null,
  unique (report_id, item_id)
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  report_id uuid not null references daily_reports on delete cascade,
  description text not null,
  amount numeric(10,2) not null
);

-- Let logged-in users reach these tables through the Supabase API. Since 2026
-- Supabase no longer grants this automatically on new tables. Grants decide
-- which tables a role can touch at all; the RLS policies below decide which rows.
grant select, insert, update, delete
  on items, daily_reports, sale_lines, stock_counts, expenses
  to authenticated;

-- Row Level Security: every table only exposes rows where user_id matches
-- the logged-in user. Same pattern repeated 5 times on purpose (see chat
-- explanation for why it's not worth abstracting).
alter table items enable row level security;
create policy "own rows" on items for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table daily_reports enable row level security;
create policy "own rows" on daily_reports for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table sale_lines enable row level security;
create policy "own rows" on sale_lines for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table stock_counts enable row level security;
create policy "own rows" on stock_counts for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table expenses enable row level security;
create policy "own rows" on expenses for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Storage: private bucket for report photos, one folder per user
-- (path convention: {user_id}/{report_date}.jpg)
insert into storage.buckets (id, name, public)
values ('report-photos', 'report-photos', false);

create policy "own report photos"
on storage.objects for all
using (bucket_id = 'report-photos' and auth.uid()::text = (storage.foldername(name))[1])
with check (bucket_id = 'report-photos' and auth.uid()::text = (storage.foldername(name))[1]);
