import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { extractReport } from "@/lib/gemini";

// Route Handlers are NOT covered by the (protected) layout's auth check —
// that check only runs for page renders. Any API route is a public HTTP
// endpoint on its own, so we check auth again here explicitly.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("photo");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No photo provided" }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const imagePath = `${user.id}/${Date.now()}-${file.name}`;

  const { error: uploadError } = await supabase.storage
    .from("report-photos")
    .upload(imagePath, bytes, { contentType: file.type });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const base64 = Buffer.from(bytes).toString("base64");

  try {
    const extracted = await extractReport(base64, file.type);
    return NextResponse.json({ imagePath, extracted });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Extraction failed" },
      { status: 500 },
    );
  }
}
