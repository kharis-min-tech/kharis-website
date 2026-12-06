"use client";

import { ArrowRight, MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AuthLayout } from "@/components/studio/auth-layout";
import { TextField } from "@/components/studio/fields";
import { Button } from "@/components/ui/button";
import { resetOutcome, setPasswordUrl, type ResetOutcome } from "@/lib/password-reset";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { cn } from "@/lib/utils";

/**
 * Ask for a reset link yourself.
 *
 * Password resets used to run only through a super admin pressing a button on
 * the Users page, so anyone who forgot theirs was locked out until somebody
 * else was available - and the last super admin standing had no way back in at
 * all. That button still exists; this is the same thing without the wait.
 *
 * It needs no backend: resetPasswordForEmail is safe to call with the
 * publishable key, which the browser already holds.
 */
export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [outcome, setOutcome] = useState<ResetOutcome | null>(null);
  const [pending, setPending] = useState(false);
  const configured = isSupabaseConfigured();

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    const { error } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: setPasswordUrl(window.location.origin),
    });
    setPending(false);
    setOutcome(resetOutcome(error));
  }

  if (outcome?.tone === "sent") {
    return (
      <AuthLayout
        title="Check your email"
        description={outcome.message}
        center
        footer={
          <Link href="/" className="font-semibold text-brand hover:underline">
            Back to sign in
          </Link>
        }
      >
        <div className="flex flex-col items-center gap-5 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-soft text-brand">
            <MailCheck className="h-8 w-8" aria-hidden />
          </span>
          <p className="text-sm text-muted-foreground">
            The link opens a page where you choose a new password. If it does not arrive, check your
            spam folder, or ask a super admin to send one from the Users page.
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="We'll email you a link to choose a new one."
      footer={
        <Link href="/" className="font-semibold text-brand hover:underline">
          Back to sign in
        </Link>
      }
    >
      {configured ? null : (
        <p className="mb-4 rounded-lg border border-gold-line bg-gold-soft px-3 py-2 text-sm text-gold">
          Supabase is not configured, so no email can be sent from here.
        </p>
      )}
      <form className="space-y-4" onSubmit={onSubmit}>
        <TextField
          label="Email address"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="you@kharis.org"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        {outcome ? (
          <p
            className={cn(
              "rounded-lg border px-3 py-2 text-sm",
              outcome.tone === "wait"
                ? "border-gold-line bg-gold-soft text-gold"
                : "border-danger-line bg-danger-soft text-danger",
            )}
          >
            {outcome.message}
          </p>
        ) : null}
        <Button type="submit" className="h-10 w-full" disabled={pending || !configured}>
          {pending ? "Sending…" : "Email me a reset link"}
          {pending ? null : <ArrowRight className="h-4 w-4" />}
        </Button>
      </form>
    </AuthLayout>
  );
}
