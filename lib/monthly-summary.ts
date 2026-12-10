type DailyTotals = {
  report_date: string; // YYYY-MM-DD
  cash_total: number;
  mpesa_total: number;
  revenue_total: number;
  expenses_total: number;
  profit: number;
};

export type MonthlySummary = {
  month: string; // YYYY-MM
  days: number;
  cash: number;
  mpesa: number;
  sales: number;
  expenses: number;
  profit: number;
};

// Adds daily reports up into one row per month, newest month first.
export function summarizeByMonth(reports: DailyTotals[]): MonthlySummary[] {
  const months = new Map<string, MonthlySummary>();

  for (const r of reports) {
    const month = r.report_date.slice(0, 7); // "2026-09-23" -> "2026-09"
    const m = months.get(month) ?? {
      month, days: 0, cash: 0, mpesa: 0, sales: 0, expenses: 0, profit: 0,
    };

    months.set(month, {
      month,
      days: m.days + 1, // the database allows only one report per date
      cash: addMoney(m.cash, r.cash_total),
      mpesa: addMoney(m.mpesa, r.mpesa_total),
      sales: addMoney(m.sales, r.revenue_total),
      expenses: addMoney(m.expenses, r.expenses_total),
      profit: addMoney(m.profit, r.profit),
    });
  }

  return [...months.values()].sort((a, b) => b.month.localeCompare(a.month));
}

// Rounds to cents so decimals can't drift (0.1 + 0.2 = 0.30000000000000004).
function addMoney(a: number, b: number) {
  return Math.round((a + b) * 100) / 100;
}

// "2026-09" -> "September 2026". Fixed to UTC so the server's timezone can't
// shift the first of the month back into the previous one.
export function formatMonth(month: string) {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
