"use client";
import { useActionState } from "react";
import { ChevronRight, Loader2, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { loginAction, type LoginState } from "../actions";

const input = "mt-1.5 h-11 w-full min-w-0 rounded-full border border-emerald/20 bg-white/80 px-3.5 text-base text-navy outline-none focus:border-emerald focus:ring-2 focus:ring-emerald/20 sm:h-12";
export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="mt-4 space-y-3 sm:mt-6 sm:space-y-4">
      <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70"><span className="inline-flex items-center gap-2"><Mail className="h-4 w-4 text-emerald" aria-hidden />Email</span><input name="email" type="email" required defaultValue={state.email} autoComplete="username" className={input} /></label>
      <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70"><span className="inline-flex items-center gap-2"><LockKeyhole className="h-4 w-4 text-emerald" aria-hidden />Password</span><input name="password" type="password" required autoComplete="current-password" className={input} /></label>
      <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70"><span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald" aria-hidden />Authenticator code</span> <span className="normal-case tracking-normal text-navy/50">(if enabled)</span>
        <input name="totp" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" autoFocus={state.needCode} className={input} /></label>
      {state.error && <p role="alert" className="rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-600">{state.error}</p>}
      <button disabled={pending} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0d392c] px-4 text-sm font-semibold text-white hover:bg-emerald focus-visible:outline-emerald disabled:opacity-60">{pending && <Loader2 className="h-4 w-4 animate-spin" />}{pending ? "Signing in…" : "Sign in"}{!pending && <ChevronRight className="h-4 w-4" aria-hidden />}</button>
    </form>
  );
}
