import type { ExtractedReport } from "./extraction-schema";
import { formatDate } from "./format-date";

export type PreviousStock = {
  item_name: string;
  closing_qty: number;
  report_date: string;
};

// "Sugar 1kg" and " sugar  1KG" should compare as the same item.
export function normalizeItemName(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

// Decimals like 0.1 + 0.2 aren't exact in JavaScript, so compare to the cent
// (the database stores 2 decimal places anyway).
function sameAmount(a: number, b: number) {
  return Math.abs(a - b) < 0.005;
}

function formatNumber(value: number) {
  return value.toLocaleString("en-KE", { maximumFractionDigits: 2 });
}

// Returns plain-language warnings, not errors: a mismatch can be real (a
// delivery, missing money), so the owner decides whether to correct it or
// save as is.
export function checkReport(
  report: ExtractedReport,
  previousStock: PreviousStock[],
): string[] {
  const warnings: string[] = [];

  const itemsTotal = report.sale_lines.reduce((sum, line) => sum + line.amount, 0);
  const paidTotal = report.cash_total + report.mpesa_total;

  if (!sameAmount(itemsTotal, paidTotal)) {
    const direction = paidTotal < itemsTotal ? "less" : "more";
    warnings.push(
      `Cash + M-PESA is KSh ${formatNumber(paidTotal)}, which is KSh ${formatNumber(
        Math.abs(paidTotal - itemsTotal),
      )} ${direction} than the items sold (KSh ${formatNumber(itemsTotal)}).`,
    );
  }

  const previousByName = new Map(
    previousStock.map((row) => [normalizeItemName(row.item_name), row]),
  );

  for (const row of report.stock_counts) {
    const name = row.item_name.trim() || "Unnamed item";

    if (row.closing_qty > row.opening_qty) {
      warnings.push(
        `${name}: closing stock (${formatNumber(row.closing_qty)}) is higher than opening stock (${formatNumber(row.opening_qty)}). Was there a delivery?`,
      );
    }

    const previous = previousByName.get(normalizeItemName(row.item_name));
    if (previous && !sameAmount(previous.closing_qty, row.opening_qty)) {
      warnings.push(
        `${name}: opening stock is ${formatNumber(row.opening_qty)}, but it closed at ${formatNumber(previous.closing_qty)} on ${formatDate(previous.report_date)}.`,
      );
    }
  }

  return warnings;
}
