"use client";

import { useEffect, useState } from "react";
import type { ExtractedReport } from "@/lib/extraction-schema";
import { checkReport, type PreviousStock } from "@/lib/report-checks";
import { saveReport } from "./actions";

type Status = "idle" | "uploading" | "error";

export default function UploadPage() {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [report, setReport] = useState<ExtractedReport | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatus("uploading");
    setErrorMessage(null);
    setReport(null);

    const formData = new FormData();
    formData.append("photo", file);

    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Something went wrong");
      }

      setImagePath(data.imagePath);
      setReport(data.extracted);
      setStatus("idle");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Upload failed");
      setStatus("error");
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-6 px-6 py-12 text-black dark:text-zinc-50">
      <h1 className="text-2xl font-semibold">Upload today&apos;s report</h1>

      <input
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        disabled={status === "uploading"}
        className="text-sm"
      />

      {status === "uploading" && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Reading the photo with AI, this can take a few seconds...
        </p>
      )}

      {errorMessage && (
        <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {errorMessage}
        </p>
      )}

      {report && (
        <ReportReview
          report={report}
          onChange={setReport}
          imagePath={imagePath}
        />
      )}
    </div>
  );
}

type SaveState = "idle" | "saving" | "saved" | "error";

function ReportReview({
  report,
  onChange,
  imagePath,
}: {
  report: ExtractedReport;
  onChange: (r: ExtractedReport) => void;
  imagePath: string | null;
}) {
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const previous = usePreviousStock(report.report_date);

  // Recalculated on every render, so warnings disappear as you fix the numbers.
  const warnings = checkReport(report, previous.stock);

  async function handleSave() {
    if (!imagePath) return;

    setSaveState("saving");
    setSaveError(null);

    const result = await saveReport(imagePath, report);

    if (result.error) {
      setSaveError(result.error);
      setSaveState("error");
      return;
    }

    setSaveState("saved");
  }

  const canSave = Boolean(report.report_date) && saveState !== "saving" && saveState !== "saved";

  return (
    <div className="flex flex-col gap-6 rounded-lg border border-black/10 p-6 dark:border-white/10">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Review what the AI read before saving anything — handwriting extraction
        makes mistakes. Nothing is saved yet.
        {imagePath && ` (stored photo: ${imagePath})`}
      </p>

      <div className="flex flex-wrap gap-4">
        <Field label="Report date">
          <input
            type="date"
            value={report.report_date ?? ""}
            onChange={(e) =>
              onChange({ ...report, report_date: e.target.value })
            }
            className="rounded border border-black/10 px-2 py-1 dark:border-white/10 dark:bg-black"
          />
        </Field>
        <Field label="Cash total">
          <input
            type="number"
            value={report.cash_total}
            onChange={(e) =>
              onChange({ ...report, cash_total: Number(e.target.value) })
            }
            className="w-32 rounded border border-black/10 px-2 py-1 dark:border-white/10 dark:bg-black"
          />
        </Field>
        <Field label="M-PESA total">
          <input
            type="number"
            value={report.mpesa_total}
            onChange={(e) =>
              onChange({ ...report, mpesa_total: Number(e.target.value) })
            }
            className="w-32 rounded border border-black/10 px-2 py-1 dark:border-white/10 dark:bg-black"
          />
        </Field>
      </div>

      <RowList
        title="Items sold"
        rows={report.sale_lines}
        columns={["item_name", "amount"]}
        onChange={(sale_lines) => onChange({ ...report, sale_lines })}
        emptyRow={{ item_name: "", amount: 0 }}
      />

      <RowList
        title="Stock (opening / closing)"
        rows={report.stock_counts}
        columns={["item_name", "opening_qty", "closing_qty"]}
        onChange={(stock_counts) => onChange({ ...report, stock_counts })}
        emptyRow={{ item_name: "", opening_qty: 0, closing_qty: 0 }}
      />

      <RowList
        title="Expenses"
        rows={report.expenses}
        columns={["description", "amount"]}
        onChange={(expenses) => onChange({ ...report, expenses })}
        emptyRow={{ description: "", amount: 0 }}
      />

      {warnings.length > 0 && (
        <div className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          <p className="font-semibold">Check these before saving</p>
          <ul className="list-disc pl-5">
            {warnings.map((warning, i) => (
              <li key={i}>{warning}</li>
            ))}
          </ul>
          <p className="mt-1">If the numbers are right, you can still save.</p>
        </div>
      )}

      {previous.status !== "ready" && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {previous.status === "no-date" &&
            "Set a report date to compare opening stock with the last closing stock."}
          {previous.status === "loading" && "Checking the last closing stock..."}
          {previous.status === "error" &&
            "Couldn't load the last closing stock, so opening stock was not checked."}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={!canSave}
          title={!report.report_date ? "Set a report date before saving" : undefined}
          className="mt-2 self-start rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
        >
          {saveState === "saving"
            ? "Saving..."
            : saveState === "saved"
              ? "Saved ✓"
              : "Confirm & Save"}
        </button>

        {saveState === "error" && saveError && (
          <p className="text-sm text-red-600 dark:text-red-400">{saveError}</p>
        )}
      </div>
    </div>
  );
}

// Loads the last closing stock before `date`, and again whenever the date is
// corrected. Each result remembers which date it was for, so an old answer is
// never used for a new date.
function usePreviousStock(date: string | null): {
  status: "no-date" | "loading" | "ready" | "error";
  stock: PreviousStock[];
} {
  const [result, setResult] = useState<{
    date: string;
    stock: PreviousStock[] | null;
  } | null>(null);

  useEffect(() => {
    if (!date) return;
    const controller = new AbortController();

    fetch(`/api/previous-stock?before=${encodeURIComponent(date)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Request failed");
        const data = await res.json();
        setResult({ date, stock: data.stock });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ date, stock: null });
      });

    return () => controller.abort();
  }, [date]);

  if (!date) return { status: "no-date", stock: [] };
  if (result?.date !== date) return { status: "loading", stock: [] };
  if (!result.stock) return { status: "error", stock: [] };
  return { status: "ready", stock: result.stock };
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm text-zinc-700 dark:text-zinc-300">
      {label}
      {children}
    </label>
  );
}

// Generic editable-table for the three list sections (sale lines, stock
// counts, expenses). They all share the same shape: an array of flat
// objects with string/number fields, editable and add/remove-able.
function RowList<T extends Record<string, string | number>>({
  title,
  rows,
  columns,
  onChange,
  emptyRow,
}: {
  title: string;
  rows: T[];
  columns: (keyof T)[];
  onChange: (rows: T[]) => void;
  emptyRow: T;
}) {
  function updateRow(index: number, key: keyof T, value: string | number) {
    const next = rows.slice();
    next[index] = { ...next[index], [key]: value };
    onChange(next);
  }

  function removeRow(index: number) {
    onChange(rows.filter((_, i) => i !== index));
  }

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          {columns.map((col) => (
            <input
              key={String(col)}
              type={typeof row[col] === "number" ? "number" : "text"}
              value={row[col]}
              onChange={(e) =>
                updateRow(
                  i,
                  col,
                  typeof row[col] === "number"
                    ? Number(e.target.value)
                    : e.target.value,
                )
              }
              className="w-32 rounded border border-black/10 px-2 py-1 text-sm dark:border-white/10 dark:bg-black"
            />
          ))}
          <button
            type="button"
            onClick={() => removeRow(i)}
            className="text-sm text-red-600 dark:text-red-400"
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...rows, emptyRow])}
        className="self-start text-sm text-zinc-600 underline dark:text-zinc-400"
      >
        + Add row
      </button>
    </div>
  );
}
