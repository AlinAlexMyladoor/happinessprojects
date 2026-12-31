import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { MfaSettings } from "@/components/admin/mfa-settings";
import { logoutAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Set up staff sign-in", robots: { index: false } };

export default async function StaffSetup() {
  const user = await requireUser();
  if (!user.mfaRequired || user.mfaEnabled) redirect("/admin");
  return (
    <main className="mx-auto max-w-xl space-y-4 p-4 sm:p-8">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-balance font-display text-[clamp(1.6rem,6vw,1.875rem)] leading-tight">Finish staff setup</h1>
        <form action={logoutAction} className="shrink-0"><button className="min-h-11 whitespace-nowrap px-2 text-sm font-semibold text-emerald hover:underline">Sign out</button></form>
      </header>
      <p className="break-all text-sm text-navy/70">{user.email}</p>
      <MfaSettings userId={user.id} />
    </main>
  );
}
