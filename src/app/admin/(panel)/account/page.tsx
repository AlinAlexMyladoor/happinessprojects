import { requireUser } from "@/server/auth/session";
import { redirect } from "next/navigation";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { fmtDateTime } from "@/lib/format";
import { MfaSettings } from "@/components/admin/mfa-settings";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { addStaffAction, changePasswordAction } from "./actions";

export const metadata = { title: "My account", robots: { index: false } };

export default async function Account() {
  const user = await requireUser();
  if (user.mfaRequired && !user.mfaEnabled) redirect("/admin/setup");
  const manage = can(user.role, "users.manage");
  const staff = manage ? await db().adminUser.findMany({
    where: { role: { not: "DRIVER" }, ...nullOrMissing("deletedAt") },
    select: { id: true, name: true, email: true, role: true, active: true, mfaEnabled: true, lastLoginAt: true },
    orderBy: { name: "asc" },
  }) : [];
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
          <OpForm action={changePasswordAction} submit="Save password" className="mt-3 grid gap-3">
            <label className="text-sm">Current password<input type="password" name="current" required autoComplete="current-password" className={fieldCls} /></label>
            <label className="text-sm">New password<input type="password" name="next" required minLength={12} autoComplete="new-password" className={fieldCls} /></label>
            <label className="text-sm">Repeat new password<input type="password" name="again" required minLength={12} autoComplete="new-password" className={fieldCls} /></label>
          </OpForm>
        </section>
      </div>
      {manage && (
        <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
          <h2 className="font-display text-2xl">Staff sign-ins</h2>
          <ul className="mt-3 divide-y divide-navy/10">
            {staff.map((member) => (
              <li key={member.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                <div className="min-w-0"><p className="font-semibold">{member.name}</p><p className="break-all text-navy/65">{member.email}</p></div>
                <div className="text-xs text-navy/70"><p className="capitalize">{member.role.replaceAll("_", " ").toLowerCase()} · {member.active ? (member.mfaEnabled ? "MFA on" : "MFA pending") : "Inactive"}</p><p className="mt-0.5">Last sign-in {fmtDateTime(member.lastLoginAt)}</p></div>
              </li>
            ))}
          </ul>
          <h3 className="mt-5 border-t border-navy/10 pt-4 text-base font-semibold">Add staff account</h3>
          {!user.mfaEnabled ? <p className="mt-2 text-sm text-navy/70">Enable your authenticator above to add staff accounts.</p> : (
            <OpForm action={addStaffAction} submit="Create staff sign-in" className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm">Staff name<input name="name" required maxLength={100} className={fieldCls} /></label>
              <label className="text-sm">Staff email<input name="email" type="email" required maxLength={160} autoComplete="off" className={fieldCls} /></label>
              <label className="text-sm">Initial password<input name="password" type="password" required minLength={12} maxLength={200} autoComplete="new-password" className={fieldCls} /></label>
              <label className="text-sm">Role<select name="role" defaultValue="BOOKING_STAFF" className={fieldCls}><option value="BOOKING_STAFF">Booking staff</option><option value="FLEET_MANAGER">Fleet manager</option><option value="EVENT_MANAGER">Event manager</option><option value="MANAGER">Manager</option></select></label>
              <label className="text-sm">Your password<input name="ownerPassword" type="password" required autoComplete="current-password" className={fieldCls} /></label>
              <label className="text-sm">Your authenticator code<input name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" className={fieldCls} /></label>
            </OpForm>
          )}
        </section>
      )}
    </div>
  );
}
