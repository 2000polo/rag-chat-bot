
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowRight, Loader2, Mail, Lock, User, BrainCircuit } from "lucide-react";

type AuthMode = "login" | "signup";

export default function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isSignup = mode === "signup";

  function getSafeRedirect() {
    const next = searchParams.get("next");

    // Only allow relative paths to prevent open redirects.
    return next?.startsWith("/") && !next.startsWith("//")
      ? next
      : "/";
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name.trim(),
            },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
          },
        });

        if (error) throw error;

        if (data.session) {
          router.replace(getSafeRedirect());
          router.refresh();
        } else {
          setSuccess(
            "Your account has been created. Please check your email to verify your account before signing in."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        router.replace(getSafeRedirect());
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <Link href="/" className="mb-10 flex items-center justify-center gap-3">
        <div className="rounded-xl bg-violet-500/15 p-2.5 text-violet-400">
          <BrainCircuit size={25} />
        </div>
        <span className="font-[var(--font-unbounded)] text-xl font-semibold">
          DocTalk<span className="text-violet-400"> AI</span>
        </span>
      </Link>

      <div className="rounded-2xl border border-white/10 bg-[#111113]/90 p-7 shadow-2xl shadow-black/20 sm:p-9">
        <div className="mb-8">
          <p className="mb-2 text-sm font-medium text-violet-400">
            {isSignup ? "GET STARTED" : "WELCOME BACK"}
          </p>

          <h1 className="text-2xl font-semibold tracking-tight">
            {isSignup ? "Create your account" : "Sign in to DocTalk"}
          </h1>

          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {isSignup
              ? "Create an account to start chatting with your documents."
              : "Continue where you left off with your documents."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {isSignup && (
            <div>
              <label className="mb-2 block text-sm text-zinc-300">
                Full name
              </label>
              <div className="relative">
                <User
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                />
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-11 pr-4 text-sm outline-none transition placeholder:text-zinc-600 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm text-zinc-300">
              Email address
            </label>
            <div className="relative">
              <Mail
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-11 pr-4 text-sm outline-none transition placeholder:text-zinc-600 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-zinc-300">
              Password
            </label>
            <div className="relative">
              <Lock
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={isSignup ? "new-password" : "current-password"}
                className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-11 pr-4 text-sm outline-none transition placeholder:text-zinc-600 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/10"
              />
            </div>
            {isSignup && (
              <p className="mt-2 text-xs text-zinc-500">
                Use at least 6 characters.
              </p>
            )}
          </div>

          {!isSignup && (
            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-xs text-violet-400 transition hover:text-violet-300"
              >
                Forgot password?
              </Link>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
            >
              {error}
            </p>
          )}

          {success && (
            <p
              role="status"
              className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm leading-6 text-emerald-400"
            >
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Please wait...
              </>
            ) : (
              <>
                {isSignup ? "Create account" : "Sign in"}
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        <div className="mt-7 border-t border-white/10 pt-6 text-center">
          <p className="text-sm text-zinc-400">
            {isSignup
              ? "Already have an account?"
              : "Don't have an account?"}{" "}
            <Link
              href={isSignup ? "/login" : "/signup"}
              className="font-medium text-violet-400 transition hover:text-violet-300"
            >
              {isSignup ? "Sign in" : "Create account"}
            </Link>
          </p>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-zinc-600">
        Secure authentication powered by Supabase
      </p>
    </div>
  );
}
