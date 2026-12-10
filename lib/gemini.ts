import { GoogleGenAI } from "@google/genai";
import {
  extractionJsonSchema,
  extractionZodSchema,
  type ExtractedReport,
} from "./extraction-schema";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Built per request, not once at startup, so "today" is always right.
function buildPrompt() {
  // en-CA formats as YYYY-MM-DD; the shop runs on Kenyan time.
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Africa/Nairobi",
  });

  return `This image is a handwritten daily sales report from a small shop. Read it carefully and extract:

- The date on the report (if visible). This is a Kenyan shop, so dates are written day first: 5/9/26 means 5 September 2026, not May 9. Today is ${today}. If the day and month are written but the year is not, use the year that gives the most recent date that is not after today. If no date is written, return null — never use today's date as a guess.
- Every item sold with the total money amount it brought in that day (not quantity — this shop's reports only record item name + shilling amount per item)
- The total cash sales and total M-PESA sales for the day (these are usually written separately, near the bottom)
- Opening and closing stock quantity for each item mentioned for stock
- Every expense line item and its amount

Handwriting may be messy or inconsistent. Do your best to read it accurately. If a field genuinely isn't present on the report, use 0 for numbers or omit the item from a list — do not invent data that isn't there.`;
}

export async function extractReport(
  imageBase64: string,
  mimeType: string,
): Promise<ExtractedReport> {
  const interaction = await ai.interactions.create({
    model: "gemini-flash-latest",
    input: [
      { type: "text", text: buildPrompt() },
      { type: "image", data: imageBase64, mime_type: mimeType },
    ],
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: extractionJsonSchema,
    },
  });

  if (!interaction.output_text) {
    throw new Error("Gemini returned no text output.");
  }

  const parsedJson = JSON.parse(interaction.output_text);
  return extractionZodSchema.parse(parsedJson);
}
