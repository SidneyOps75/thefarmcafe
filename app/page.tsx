import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// "/" has no content of its own: it sends you to the right starting page
// depending on whether you're logged in.
export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  redirect(user ? "/dashboard" : "/login");
}
