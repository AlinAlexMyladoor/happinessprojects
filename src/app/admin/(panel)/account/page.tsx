import { LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import { PasswordField } from "@/components/admin/password-field";
import { PanelHeading, WorkspaceHeading } from "@/components/admin/workspace-heading";
import styles from "@/components/admin/workspace.module.css";
import { requireUser } from "@/server/auth/session";
import { redirect } from "next/navigation";
import { MfaSettings } from "@/components/admin/mfa-settings";
import { OpForm } from "@/components/admin/op-form";
import { changePasswordAction } from "./actions";

export const metadata = { title: "My account", robots: { index: false } };

export default async function Account() {
  const user = await requireUser();
  if (user.mfaRequired && !user.mfaEnabled) redirect("/admin/setup");
  return (
    <div className={styles.page}>
      <WorkspaceHeading Icon={UserRound} title="My account">{user.name} · {user.email}</WorkspaceHeading>
      <div className={styles.twoColumns}>
        <MfaSettings userId={user.id} />
        <section className={`${styles.card} ${styles.securityCard}`}>
          <ShieldCheck className={styles.securityArt} aria-hidden />
          <PanelHeading Icon={LockKeyhole} title="Change password" />
          <p className={styles.securityCopy}>Use at least 12 characters, including uppercase and lowercase letters and a number.</p>
          <OpForm resetOnSuccess action={changePasswordAction} submit="Save password" className={styles.securityForm}>
            <PasswordField label="Current password" name="current" autoComplete="current-password" />
            <PasswordField label="New password" name="next" minLength={12} autoComplete="new-password" />
            <PasswordField label="Confirm new password" name="again" minLength={12} autoComplete="new-password" />
          </OpForm>
        </section>
      </div>
    </div>
  );
}
