import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { normalizeItemName, type PreviousStock } from "@/lib/report-checks";

type StockRow = {
  closing_qty: number;
  items: { name: string };
  daily_reports: { report_date: string };
};

// GET /api/previous-stock?before=YYYY-MM-DD
// The last closing count of each item before that date. The current_stock view
// can't answer this: it always uses the newest report, which is the wrong one
// to compare with when uploading an older, missed day.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const before = z.iso.date().safeParse(request.nextUrl.searchParams.get("before"));
  if (!before.success) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("stock_counts")
    .select("closing_qty, items!inner(name), daily_reports!inner(report_date)")
    .lt("daily_reports.report_date", before.data)
    .order("daily_reports(report_date)", { ascending: false })
    .returns<StockRow[]>();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Rows arrive newest first, so the first one seen for an item is its latest.
  const latest = new Map<string, PreviousStock>();
  for (const row of data) {
    const key = normalizeItemName(row.items.name);
    if (!latest.has(key)) {
      latest.set(key, {
        item_name: row.items.name,
        closing_qty: row.closing_qty,
        report_date: row.daily_reports.report_date,
      });
    }
  }

  return NextResponse.json({ stock: [...latest.values()] });
}
