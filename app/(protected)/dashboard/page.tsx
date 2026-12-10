import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format-date";
import { formatMonth, summarizeByMonth } from "@/lib/monthly-summary";
import { signOut } from "../actions";

type DailySummaryRow = {
  report_id: string;
  report_date: string;
  cash_total: number;
  mpesa_total: number;
  revenue_total: number;
  expenses_total: number;
  profit: number;
};

type CurrentStockRow = {
  item_id: string;
  item_name: string;
  closing_qty: number;
  as_of_date: string;
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [summaryResult, stockResult] = await Promise.all([
    supabase
      .from("daily_summary")
      .select("*")
      .order("report_date", { ascending: false })
      .returns<DailySummaryRow[]>(),
    supabase
      .from("current_stock")
      .select("*")
      .order("item_name")
      .returns<CurrentStockRow[]>(),
  ]);

  const history = summaryResult.data ?? [];
  const stock = stockResult.data ?? [];
  const latest = history[0];
  const months = summarizeByMonth(history);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-10 px-6 py-12 text-black dark:text-zinc-50">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Logged in as {user?.email}
        </p>
        <form action={signOut}>
          <button
            type="submit"
            className="rounded-full border border-black/10 px-4 py-2 text-sm dark:border-white/10"
          >
            Sign out
          </button>
        </form>
      </div>

      <section className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">Latest daily summary</h1>
        {latest ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <SummaryTile label={`Cash (${formatDate(latest.report_date)})`} value={latest.cash_total} />
            <SummaryTile label="M-PESA" value={latest.mpesa_total} />
            <SummaryTile label="Total Sales" value={latest.revenue_total} />
            <SummaryTile label="Expenses" value={latest.expenses_total} />
            <SummaryTile
              label="Profit"
              value={latest.profit}
              emphasize={latest.profit < 0 ? "negative" : "positive"}
            />
          </div>
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No reports saved yet — upload one to see your summary here.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Monthly totals</h2>
        {months.length > 0 ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-zinc-600 dark:border-white/10 dark:text-zinc-400">
                <th className="py-2 font-medium">Month</th>
                <th className="py-2 font-medium">Days reported</th>
                <th className="py-2 font-medium">Cash</th>
                <th className="py-2 font-medium">M-PESA</th>
                <th className="py-2 font-medium">Total Sales</th>
                <th className="py-2 font-medium">Expenses</th>
                <th className="py-2 font-medium">Profit</th>
              </tr>
            </thead>
            <tbody>
              {months.map((row) => (
                <tr key={row.month} className="border-b border-black/5 dark:border-white/5">
                  <td className="py-2">{formatMonth(row.month)}</td>
                  <td className="py-2">{row.days}</td>
                  <td className="py-2">{row.cash}</td>
                  <td className="py-2">{row.mpesa}</td>
                  <td className="py-2">{row.sales}</td>
                  <td className="py-2">{row.expenses}</td>
                  <td className={row.profit < 0 ? "py-2 text-red-600 dark:text-red-400" : "py-2"}>
                    {row.profit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No reports saved yet.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Current stock levels</h2>
        {stock.length > 0 ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-zinc-600 dark:border-white/10 dark:text-zinc-400">
                <th className="py-2 font-medium">Item</th>
                <th className="py-2 font-medium">Closing qty</th>
                <th className="py-2 font-medium">As of</th>
              </tr>
            </thead>
            <tbody>
              {stock.map((row) => (
                <tr key={row.item_id} className="border-b border-black/5 dark:border-white/5">
                  <td className="py-2">{row.item_name}</td>
                  <td className="py-2">{row.closing_qty}</td>
                  <td className="py-2 text-zinc-500">{formatDate(row.as_of_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No stock data yet.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Sales history</h2>
        {history.length > 0 ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-zinc-600 dark:border-white/10 dark:text-zinc-400">
                <th className="py-2 font-medium">Date</th>
                <th className="py-2 font-medium">Cash</th>
                <th className="py-2 font-medium">M-PESA</th>
                <th className="py-2 font-medium">Total Sales</th>
                <th className="py-2 font-medium">Expenses</th>
                <th className="py-2 font-medium">Profit</th>
              </tr>
            </thead>
            <tbody>
              {history.map((row) => (
                <tr key={row.report_id} className="border-b border-black/5 dark:border-white/5">
                  <td className="py-2">{formatDate(row.report_date)}</td>
                  <td className="py-2">{row.cash_total}</td>
                  <td className="py-2">{row.mpesa_total}</td>
                  <td className="py-2">{row.revenue_total}</td>
                  <td className="py-2">{row.expenses_total}</td>
                  <td className={row.profit < 0 ? "py-2 text-red-600 dark:text-red-400" : "py-2"}>
                    {row.profit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No reports saved yet.
          </p>
        )}
      </section>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: number;
  emphasize?: "positive" | "negative";
}) {
  const color =
    emphasize === "negative"
      ? "text-red-600 dark:text-red-400"
      : emphasize === "positive"
        ? "text-green-600 dark:text-green-400"
        : "";

  return (
    <div className="rounded-lg border border-black/10 p-4 dark:border-white/10">
      <p className="text-xs text-zinc-600 dark:text-zinc-400">{label}</p>
      <p className={`text-xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}
