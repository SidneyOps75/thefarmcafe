import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <nav className="border-b border-black/10 text-black dark:border-white/10 dark:text-zinc-50">
        <div className="mx-auto flex w-full max-w-4xl gap-6 px-6 py-4 text-sm font-medium">
          <Link href="/dashboard" className="hover:underline">
            Dashboard
          </Link>
          <Link href="/upload" className="hover:underline">
            Upload report
          </Link>
        </div>
      </nav>
      {children}
    </>
  );
}
