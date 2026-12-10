# The Farm Cafe

Turns photos of a shop's handwritten daily sales reports into digital records,
with daily and monthly sales, expenses, profit and stock tracking.

## How it works

1. **Upload** a photo of the day's handwritten report.
2. **AI reads it:** Gemini picks out the date, items sold, cash and M-PESA
   totals, opening and closing stock, and expenses.
3. **Review and correct:** the app warns you if the totals don't add up or the
   opening stock doesn't match the last closing count. No figures reach your
   records until you confirm them.
4. **Dashboard:** see the latest day, monthly totals, current stock and full
   sales history.

Total Sales = cash + M-PESA. Profit = Total Sales − the expenses on the reports.

## Built with

Next.js, TypeScript, Tailwind CSS, Supabase (database, login and photo storage)
and Google Gemini.

## Setup

You need Node.js 20.9 or newer, [pnpm](https://pnpm.io/installation), a
[Supabase](https://supabase.com) project and a
[Gemini API key](https://aistudio.google.com/apikey).

1. Install the packages and create your settings file:

   ```bash
   pnpm install
   cp .env.example .env.local
   ```

2. Fill in `.env.local` with your Supabase URL, Supabase publishable key and
   Gemini key. Never commit this file.

3. In the Supabase SQL Editor, run these files once, in this order:
   1. `supabase/schema.sql`
   2. `supabase/create_daily_report.sql`
   3. `supabase/dashboard_views.sql`

4. In Supabase, go to **Authentication → Users → Add user** and create your
   login. The app has no sign-up page.

5. Start the app and open http://localhost:3000:

   ```bash
   pnpm dev
   ```

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Run the app for development |
| `pnpm build` | Make a production build |
| `pnpm start` | Run the production build |
| `pnpm lint` | Check the code for problems |

## Good to know

- Free Supabase projects pause when unused. If login suddenly stops working,
  check the Supabase dashboard and resume the project.
- Gemini's free tier limits how many photos can be read each day.
- Only one report can be saved per date.

Build status and design decisions are in [PROGRESS.md](PROGRESS.md).
