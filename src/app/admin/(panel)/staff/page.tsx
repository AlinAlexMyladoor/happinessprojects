import Link from "next/link";
import { ArrowRight, Plus, ShieldCheck, Users } from "lucide-react";
import { PanelHeading, WorkspaceHeading, workspaceField as fieldCls } from "@/components/admin/workspace-heading";
import styles from "@/components/admin/workspace.module.css";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { fmtDateTime } from "@/lib/format";
import { OpForm } from "@/components/admin/op-form";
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
    <div className={styles.page}>
      <WorkspaceHeading Icon={Users} title="Staff">Create staff accounts and review access and sign-in history.</WorkspaceHeading>
      <section className={styles.card}>
        <PanelHeading Icon={Plus} title="Add a staff member" />
        {!user.mfaEnabled ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-navy/70">Set up two-factor authentication before adding staff.</p><Link className={styles.linkButton} href="/admin/account"><ShieldCheck size={16} aria-hidden /> Open My account</Link></div>
        ) : (
          <>
            <p className="mt-2 text-sm text-navy/70">Choose a password with at least 12 characters, uppercase and lowercase letters, and a number. Staff set up their authenticator at first sign-in.</p>
            <OpForm action={addStaffAction} resetOnSuccess submit="Add staff" className={`mt-3 ${styles.formGrid} ${styles.staffForm}`}>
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
      <section className={`${styles.card} ${styles.tableCard}`}>
        <div className={`${styles.panelTop} p-4`}>
          <PanelHeading Icon={Users} title={`Staff accounts (${staff.length})`} />
          <Link href="/admin/audit?view=signins" className={styles.linkButton}>View sign-in history <ArrowRight size={16} aria-hidden /></Link>
        </div>
        <div className={styles.tableScroll}>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr><th>Name and email</th><th>Role</th><th>Access</th><th>Last sign-in (IST)</th></tr></thead>
            <tbody className="divide-y divide-navy/10">
              {staff.map(member => (
                <tr key={member.id}>
                  <td><strong>{member.name}</strong><div className="text-navy/65">{member.email}</div></td>
                  <td className="capitalize">{member.role.replaceAll("_", " ").toLowerCase()}</td>
                  <td><span className={styles.pill}>{!member.active ? "Inactive" : member.mfaEnabled ? "Active" : "Setup pending"}</span></td>
                  <td>{member.lastLoginAt ? fmtDateTime(member.lastLoginAt) : "Never"}</td>
                </tr>
              ))}
              {!staff.length && <tr><td colSpan={4}><div className={styles.empty}><Users size={66} aria-hidden />Your staff accounts will appear here.</div></td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
