"use server";

import { createClient } from "@/lib/supabase/server";
import { extractionZodSchema, type ExtractedReport } from "@/lib/extraction-schema";

// Re-validate on the server even though the client already built this from a
// Zod-parsed extraction — the client is not trusted, only the extraction
// pipeline's shape guarantees are (and those don't survive the network hop).
export async function saveReport(imagePath: string, report: ExtractedReport) {
  const parsed = extractionZodSchema.safeParse(report);
  if (!parsed.success) {
    return { error: "Report data is invalid — check the fields and try again." };
  }

  const data = parsed.data;
  if (!data.report_date) {
    return { error: "Set a report date before saving." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated." };
  }

  const { data: reportId, error } = await supabase.rpc("create_daily_report", {
    p_report_date: data.report_date,
    p_image_path: imagePath,
    p_cash_total: data.cash_total,
    p_mpesa_total: data.mpesa_total,
    p_sale_lines: data.sale_lines,
    p_stock_counts: data.stock_counts,
    p_expenses: data.expenses,
  });

  if (error) {
    return { error: error.message };
  }

  return { reportId: reportId as string };
}
