# Shop Sales System — Build Progress

Living status doc for the shop digitization project. Updated as features land —
read this first after any session refresh instead of re-deriving state from the code.

## What this is

Digitizing the shop's handwritten daily sales report (photo -> AI extraction ->
reviewed -> saved). Single user (just the owner). Full per-item stock tracking,
not just revenue totals. v1 priority: photo upload + AI extraction working end
to end, with a human review/correction step before anything is trusted into the
database (handwriting OCR is not reliable enough to save blindly).

## Status

| Feature | State | Where |
|---|---|---|
| Auth (login/logout, protected routes) | Done | `app/login/`, `app/(protected)/layout.tsx`, `app/(protected)/actions.ts` |
| Page wiring (`/` -> login or dashboard, nav between dashboard and upload) | Done; logged-out redirects checked, logged-in side needs a manual check | `app/page.tsx`, `app/login/page.tsx`, `app/(protected)/layout.tsx` |
| DB schema (items, daily_reports, sale_lines, stock_counts, expenses + RLS) | Written, **needs confirm deployed** | `supabase/schema.sql` |
| `create_daily_report()` atomic save function | Written, **needs confirm deployed** | `supabase/create_daily_report.sql` |
| Photo upload -> storage | Done, confirmed working by user | `app/api/extract/route.ts` |
| Gemini handwriting extraction | Done, confirmed working by user | `lib/gemini.ts`, `lib/extraction-schema.ts` |
| Review/correction form | Done | `app/(protected)/upload/page.tsx` |
| Review-form checks (items vs cash + M-PESA, opening vs last closing stock, closing > opening) | Built; rules tested, **needs a manual check with a real photo** | `lib/report-checks.ts`, `app/api/previous-stock/route.ts`, `app/(protected)/upload/page.tsx` |
| Confirm & Save button | **Done — confirmed working end to end by user** | `app/(protected)/upload/actions.ts` (`saveReport`), wired into `app/(protected)/upload/page.tsx` |
| Dashboard (daily summary, current stock, sales history) | **Done — confirmed working end to end by user** | `supabase/dashboard_views.sql` (`daily_summary`, `current_stock` views), `app/(protected)/dashboard/page.tsx` |
| Monthly totals on dashboard | Built 2026-12-10, calculation tested, **needs user confirm with real data** | `lib/monthly-summary.ts`, `app/(protected)/dashboard/page.tsx` |
| Date display + day-first reading | Built 2026-12-10, **needs user confirm with a real photo**; already-saved wrong dates are not corrected | `lib/format-date.ts`, `lib/gemini.ts` |

## Open questions / not yet confirmed

- **Re-test the full loop after the Supabase outage** — the project was
  unreachable on 2026-12-10 and is back the same day. Auth, all tables, both views
  and `create_daily_report()` respond; logging in and saving a real report still
  needs a manual check. If it happens again, check the dashboard for a paused project.
- Before that outage: schema, RPC, dashboard views, and the full photo -> extract ->
  review -> save -> dashboard loop are all confirmed working (2026-09-23).

## Key decisions (why things are shaped this way) (cont.)

- **Profit = revenue − expenses, not true margin** — the schema doesn't track
  what each item costs to stock (only what it sold for), so "profit" here means
  cash + mpesa minus expenses for the day, not gross margin. User confirmed this
  is fine for now (2026-09-23); revisit if item cost tracking gets added later.
  User restated the formula 2026-12-10: Profit = Total Sales − expenses, where
  Total Sales = cash + mpesa (`revenue_total` in `daily_summary`).
- **`daily_summary` / `current_stock` are Postgres views with `security_invoker = true`**
  — without that flag a view runs as its owner and bypasses the underlying
  tables' RLS, which would leak data across users once there's more than one.

## Next up

v1 scope (photo upload + AI extraction + review + save + dashboard) is complete.
Review-form checks are built on top of it. Suggested next: view/edit/delete saved
reports (each date can only be saved once and mistakes can't be fixed in the app),
then item name matching and recording deliveries.

## Key decisions (why things are shaped this way)

- **Single user** — no multi-user/staff accounts needed, simplifies auth to just the owner.
- **Full stock tracking** — `stock_counts` stores opening/closing qty per item, not
  just a revenue total, because the user asked for real stock tracking.
- **Sale lines have no quantity** — the paper report only records item + shilling
  amount sold, not units, so `sale_lines` mirrors that (see `lib/extraction-schema.ts`).
- **AI extraction is never trusted directly** — Gemini's output is Zod-validated,
  then shown in an editable review form; nothing reaches the database unreviewed.
- **Review-form checks warn, they never block saving** — a mismatch can be real
  (a delivery, missing money), so the owner decides.
- **`create_daily_report()` is a single Postgres function** — inserts across all
  4 tables happen in one transaction, so a partial save on failure can't happen.

---
*Update this file whenever a feature moves between states — that's the point of it.*
