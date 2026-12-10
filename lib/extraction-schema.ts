import { z } from "zod";

// What we ask Gemini to return. Gemini needs this as a plain JSON-Schema-ish
// object (not a Zod instance) via response_format.schema.
export const extractionJsonSchema = {
  type: "object",
  properties: {
    report_date: {
      type: ["string", "null"],
      description:
        "The date written on the report, formatted YYYY-MM-DD. Null if no date is visible.",
    },
    cash_total: {
      type: "number",
      description: "Total cash sales for the day.",
    },
    mpesa_total: {
      type: "number",
      description: "Total M-PESA sales for the day.",
    },
    sale_lines: {
      type: "array",
      description: "Each item sold and the total money it brought in that day (no quantity).",
      items: {
        type: "object",
        properties: {
          item_name: { type: "string" },
          amount: { type: "number" },
        },
        required: ["item_name", "amount"],
      },
    },
    stock_counts: {
      type: "array",
      description: "Opening and closing stock quantity for each item mentioned.",
      items: {
        type: "object",
        properties: {
          item_name: { type: "string" },
          opening_qty: { type: "number" },
          closing_qty: { type: "number" },
        },
        required: ["item_name", "opening_qty", "closing_qty"],
      },
    },
    expenses: {
      type: "array",
      description: "Each daily expense line: what it was for, and how much.",
      items: {
        type: "object",
        properties: {
          description: { type: "string" },
          amount: { type: "number" },
        },
        required: ["description", "amount"],
      },
    },
  },
  required: [
    "report_date",
    "cash_total",
    "mpesa_total",
    "sale_lines",
    "stock_counts",
    "expenses",
  ],
};

// What we actually trust: Gemini's output gets parsed and checked against
// this before it's ever shown to the user or saved. An instructed schema is
// not a guarantee — this is the real gate.
export const extractionZodSchema = z.object({
  report_date: z.string().nullable(),
  cash_total: z.number(),
  mpesa_total: z.number(),
  sale_lines: z.array(
    z.object({
      item_name: z.string(),
      amount: z.number(),
    }),
  ),
  stock_counts: z.array(
    z.object({
      item_name: z.string(),
      opening_qty: z.number(),
      closing_qty: z.number(),
    }),
  ),
  expenses: z.array(
    z.object({
      description: z.string(),
      amount: z.number(),
    }),
  ),
});

export type ExtractedReport = z.infer<typeof extractionZodSchema>;
