import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { currentUser } from "@/server/auth/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await currentUser()) redirect("/admin");
  return (
    <main className="gj-theme flex min-h-dvh flex-col items-center justify-center bg-[#103b2d] bg-[linear-gradient(180deg,rgba(4,47,33,.98)_0%,rgba(4,47,33,.76)_31%,rgba(14,63,43,.26)_65%,rgba(14,63,43,.08)_100%),url('/journey/contact/backwater.webp')] bg-cover bg-center px-4 py-7 sm:py-10">
      <Logo variant="mark" tone="light" className="mb-5 [&>img]:h-14 sm:mb-8 sm:[&>img]:h-16" />
      <div className="w-full max-w-[29rem]">
        <Link href="/" className="mb-3 inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-white underline-offset-4 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to website
        </Link>
        <section aria-labelledby="admin-sign-in" className="overflow-hidden rounded-[1.6rem] border-2 border-white/80 bg-ivory-50/95 bg-[radial-gradient(ellipse_at_top_right,rgba(93,140,105,.20),transparent_50%)] p-6 shadow-[0_20px_60px_#102e2560] backdrop-blur-sm sm:px-8">
          <h1 id="admin-sign-in" className="text-center text-5xl text-[#103b2d] [font-family:var(--gj-script)] sm:text-6xl">Staff sign in</h1>
          <p className="mt-2 text-center text-sm text-navy/70">Sign in to manage Happiness Projects.</p>
          <LoginForm />
        </section>
      </div>
    </main>
  );
}
