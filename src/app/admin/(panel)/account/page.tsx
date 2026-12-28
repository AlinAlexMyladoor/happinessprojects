import { requireUser } from "@/server/auth/session";
import { redirect } from "next/navigation";
import { MfaSettings } from "@/components/admin/mfa-settings";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { changePasswordAction } from "./actions";

export const metadata = { title: "My account", robots: { index: false } };

export default async function Account() {
  const user = await requireUser();
  if (user.mfaRequired && !user.mfaEnabled) redirect("/admin/setup");
  return (
    <div className="max-w-5xl space-y-5">
      <header>
        <h1 className="font-display text-4xl">My account</h1>
        <p className="mt-1 text-sm text-navy/70">{user.name} · {user.email}</p>
      </header>
      <div className="grid gap-4 xl:grid-cols-2">
        <MfaSettings userId={user.id} />
        <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
          <h2 className="font-display text-2xl">Change password</h2>
          <p className="mt-1 text-sm text-navy/70">Use at least 12 characters, including uppercase and lowercase letters and a number.</p>
          <OpForm resetOnSuccess action={changePasswordAction} submit="Save password" className="mt-3 grid gap-3">
            <label className="text-sm">Current password<input type="password" name="current" required autoComplete="current-password" className={fieldCls} /></label>
            <label className="text-sm">New password<input type="password" name="next" required minLength={12} autoComplete="new-password" className={fieldCls} /></label>
            <label className="text-sm">Confirm new password<input type="password" name="again" required minLength={12} autoComplete="new-password" className={fieldCls} /></label>
          </OpForm>
        </section>
      </div>
    </div>
  );
}
