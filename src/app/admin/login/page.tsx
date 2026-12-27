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
    <main className="grid min-h-dvh bg-[#f6f7f3] lg:grid-cols-[minmax(0,1fr)_minmax(27rem,.82fr)]">
      <div className="hidden bg-[#103b2d] bg-[linear-gradient(180deg,rgba(8,40,31,.92),rgba(8,40,31,.35)),url('/journey/contact/backwater.webp')] bg-cover bg-center p-10 lg:flex lg:items-start xl:p-14">
        <Logo variant="mark" tone="light" />
      </div>
      <div className="flex flex-col items-center justify-center gap-4 p-4 sm:p-8">
        <div className="w-full max-w-md">
          <Link href="/" className="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-emerald underline-offset-4 hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Back to website
          </Link>
          <section aria-labelledby="admin-sign-in" className="mt-3 rounded-2xl border border-navy/10 bg-white p-6 shadow-sm sm:p-9">
            <Logo variant="mark" className="mb-6 lg:hidden" />
            <h1 id="admin-sign-in" className="font-display text-4xl text-navy">Staff sign in</h1>
            <p className="mt-1.5 text-sm text-navy/70">Sign in to manage Happiness Projects.</p>
            <LoginForm />
          </section>
        </div>
      </div>
    </main>
  );
}
