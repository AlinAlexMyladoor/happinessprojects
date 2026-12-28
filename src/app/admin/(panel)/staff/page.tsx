import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { fmtDateTime } from "@/lib/format";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { addStaffAction } from "../account/actions";

export const metadata = { title: "Staff" };

export default async function Staff() {
  const user = await requirePermission("users.manage");
  const staff = await db().adminUser.findMany({
    where: { role: { notIn: ["DRIVER", "OWNER"] }, ...nullOrMissing("deletedAt") },
    select: { id: true, name: true, email: true, role: true, active: true, mfaEnabled: true, lastLoginAt: true },
    orderBy: { name: "asc" },
  });
  return (
    <div className="max-w-5xl space-y-5">
      <header>
        <h1 className="font-display text-4xl">Staff</h1>
        <p className="mt-1 text-sm text-navy/70">Only you can add staff. Reports and sign-in history stay private to your owner account.</p>
      </header>
      <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
        <h2 className="font-display text-2xl">Add a staff member</h2>
        {!user.mfaEnabled ? (
          <p className="mt-2 text-sm">Set up two-factor authentication in <Link className="font-semibold text-emerald underline" href="/admin/account">My account</Link> before adding staff.</p>
        ) : (
          <>
            <p className="mt-2 text-sm text-navy/70">Choose a password with at least 12 characters, uppercase and lowercase letters, and a number. Staff set up their authenticator at first sign-in.</p>
            <OpForm action={addStaffAction} resetOnSuccess submit="Create account" className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm">Full name<input name="name" required maxLength={100} className={fieldCls} /></label>
              <label className="text-sm">Work email<input name="email" type="email" required maxLength={160} autoComplete="off" className={fieldCls} /></label>
              <label className="text-sm">Initial password<input name="password" type="password" required minLength={12} maxLength={200} autoComplete="new-password" className={fieldCls} /></label>
              <label className="text-sm">Role<select name="role" defaultValue="BOOKING_STAFF" className={fieldCls}><option value="BOOKING_STAFF">Booking staff</option><option value="FLEET_MANAGER">Fleet manager</option><option value="EVENT_MANAGER">Event manager</option><option value="MANAGER">Manager</option></select></label>
              <label className="text-sm">Owner password<input name="ownerPassword" type="password" required autoComplete="current-password" className={fieldCls} /></label>
              <label className="text-sm">Owner authenticator code<input name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" className={fieldCls} /></label>
            </OpForm>
          </>
        )}
      </section>
      <section className="overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 p-5">
          <h2 className="font-display text-2xl">Staff accounts ({staff.length})</h2>
          <Link href="/admin/audit?view=signins" className="text-sm font-semibold text-emerald hover:underline">View sign-in history →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr><th>Name and email</th><th>Role</th><th>Access</th><th>Last sign-in (IST)</th></tr></thead>
            <tbody className="divide-y divide-navy/10">
              {staff.map(member => (
                <tr key={member.id}>
                  <td><strong>{member.name}</strong><div className="text-navy/65">{member.email}</div></td>
                  <td className="capitalize">{member.role.replaceAll("_", " ").toLowerCase()}</td>
                  <td>{!member.active ? "Inactive" : member.mfaEnabled ? "Active" : "Setup pending"}</td>
                  <td>{member.lastLoginAt ? fmtDateTime(member.lastLoginAt) : "Never"}</td>
                </tr>
              ))}
              {!staff.length && <tr><td colSpan={4}>Your staff accounts will appear here.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
