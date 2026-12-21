
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type LogoutButtonProps = {
  compact?: boolean;
};

export default function LogoutButton({
  compact = false,
}: LogoutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout failed:", error.message);
      setLoading(false);
      return;
    }

    router.replace("/login");
    router.refresh();
    setLoading(false);
  }

  const Icon = loading ? Loader2 : LogOut;

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      title="Sign out"
      aria-label="Sign out"
      className={
        compact
          ? "flex h-11 w-11 items-center justify-center rounded-xl text-zinc-500 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
          : "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-zinc-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
      }
    >
      <Icon
        size={compact ? 20 : 18}
        className={loading ? "animate-spin" : ""}
      />
      {!compact && (
        <span>{loading ? "Signing out..." : "Sign out"}</span>
      )}
    </button>
  );
}
