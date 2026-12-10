-- Run this in the Supabase SQL editor, after schema.sql and create_daily_report.sql.
-- Two read views that back the dashboard: a per-day summary (cash/mpesa/
-- expenses/profit) and the latest known stock level per item.

-- security_invoker = true is what makes these views respect each table's RLS
-- policy for whoever is actually querying, instead of running as the view's
-- owner (which would leak every user's rows). Needs Postgres 15+, which
-- Supabase provides.

create view daily_summary
with (security_invoker = true)
as
select
  dr.id as report_id,
  dr.user_id,
  dr.report_date,
  dr.cash_total,
  dr.mpesa_total,
  dr.cash_total + dr.mpesa_total as revenue_total,
  coalesce(e.expenses_total, 0) as expenses_total,
  dr.cash_total + dr.mpesa_total - coalesce(e.expenses_total, 0) as profit
from daily_reports dr
left join (
  select report_id, sum(amount) as expenses_total
  from expenses
  group by report_id
) e on e.report_id = dr.id;

grant select on daily_summary to authenticated;

-- "Current" stock = closing_qty from the most recent report that mentioned
-- each item. distinct on picks one row per (user_id, item_id), and the
-- order by ... desc means it's the newest one.
create view current_stock
with (security_invoker = true)
as
select distinct on (sc.user_id, sc.item_id)
  sc.user_id,
  sc.item_id,
  i.name as item_name,
  sc.closing_qty,
  dr.report_date as as_of_date
from stock_counts sc
join daily_reports dr on dr.id = sc.report_id
join items i on i.id = sc.item_id
order by sc.user_id, sc.item_id, dr.report_date desc;

grant select on current_stock to authenticated;
