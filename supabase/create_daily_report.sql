-- Run this in the Supabase SQL editor, after schema.sql.
-- Saves a reviewed report atomically across all 4 tables: if anything in
-- here fails, the whole function's effects roll back together (a Postgres
-- function body runs in an implicit transaction).

create or replace function create_daily_report(
  p_report_date date,
  p_image_path text,
  p_cash_total numeric,
  p_mpesa_total numeric,
  p_sale_lines jsonb,     -- [{item_name, amount}, ...]
  p_stock_counts jsonb,   -- [{item_name, opening_qty, closing_qty}, ...]
  p_expenses jsonb        -- [{description, amount}, ...]
)
returns uuid
language plpgsql
security invoker
as $$
declare
  v_user_id uuid := auth.uid();
  v_report_id uuid;
  v_item_id uuid;
  v_line jsonb;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  insert into daily_reports (user_id, report_date, image_path, cash_total, mpesa_total)
  values (v_user_id, p_report_date, p_image_path, p_cash_total, p_mpesa_total)
  returning id into v_report_id;

  for v_line in select * from jsonb_array_elements(p_sale_lines)
  loop
    -- "Upsert" the item by name: insert it if new, or fetch its existing id
    -- if we've seen this item name before. The "do update set name =
    -- excluded.name" is a no-op change, purely so ON CONFLICT still lets us
    -- RETURNING the existing row's id (a plain DO NOTHING wouldn't).
    insert into items (user_id, name)
    values (v_user_id, v_line->>'item_name')
    on conflict (user_id, name) do update set name = excluded.name
    returning id into v_item_id;

    insert into sale_lines (user_id, report_id, item_id, amount)
    values (v_user_id, v_report_id, v_item_id, (v_line->>'amount')::numeric);
  end loop;

  for v_line in select * from jsonb_array_elements(p_stock_counts)
  loop
    insert into items (user_id, name)
    values (v_user_id, v_line->>'item_name')
    on conflict (user_id, name) do update set name = excluded.name
    returning id into v_item_id;

    insert into stock_counts (user_id, report_id, item_id, opening_qty, closing_qty)
    values (
      v_user_id, v_report_id, v_item_id,
      (v_line->>'opening_qty')::numeric, (v_line->>'closing_qty')::numeric
    );
  end loop;

  for v_line in select * from jsonb_array_elements(p_expenses)
  loop
    insert into expenses (user_id, report_id, description, amount)
    values (v_user_id, v_report_id, v_line->>'description', (v_line->>'amount')::numeric);
  end loop;

  return v_report_id;
end;
$$;

grant execute on function create_daily_report(date, text, numeric, numeric, jsonb, jsonb, jsonb)
  to authenticated;
