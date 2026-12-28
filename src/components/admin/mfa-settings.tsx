import QRCode from "qrcode";
import { ShieldCheck, Smartphone } from "lucide-react";
import { PanelHeading, workspaceField as fieldCls } from "./workspace-heading";
import styles from "./workspace.module.css";
import { db } from "@/server/db";
import { openSecret } from "@/server/auth/secret-box";
import { mfaUri } from "@/server/auth/core";
import { OpForm } from "./op-form";
import { disableMfaAction, enableMfaAction, startMfaAction } from "@/app/admin/(panel)/account/actions";

export async function MfaSettings({ userId }: { userId: string }) {
  const row = await db().adminUser.findUniqueOrThrow({ where: { id: userId } });
  const secret = !row.mfaEnabled && row.mfaSecret ? openSecret(row.mfaSecret) : null;
  const qr = secret ? await QRCode.toString(mfaUri(secret, row.email), { type: "svg", margin: 1, width: 200 }) : null;
  return (
    <section className={`${styles.card} ${styles.securityCard}`}>
      <Smartphone className={styles.securityArt} aria-hidden />
      <PanelHeading Icon={ShieldCheck} title="Two-factor authentication" />
      <p className={styles.securityCopy}>{row.mfaEnabled ? "Enabled. Use your password and an authenticator code to sign in." : "Scan a QR code with an authenticator app, then enter the six-digit code to finish setup."}</p>
      {!row.mfaEnabled && !secret && <OpForm action={startMfaAction} submit="Set up authenticator" className="mt-4" />}
      {qr && (
        <div className="mt-4">
          <div role="img" aria-label="Authenticator setup QR code" className="inline-block rounded-xl border border-navy/10 bg-white p-2" dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="mt-2 break-all text-xs text-navy/70">Manual setup key <code className="font-semibold">{secret}</code></p>
          <OpForm action={enableMfaAction} submit="Verify and enable" className="mt-3 flex flex-wrap items-end gap-2">
            <label className="text-sm">Authenticator code<input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required autoComplete="one-time-code" className={`${fieldCls} !w-36`} /></label>
          </OpForm>
        </div>
      )}
      {row.mfaEnabled && !row.mfaRequired && (
        <OpForm action={disableMfaAction} submit="Turn off" tone="ghost" className="mt-4 grid gap-3 sm:grid-cols-3 items-end">
          <label className="text-sm">Current password<input type="password" name="password" required autoComplete="current-password" className={fieldCls} /></label>
          <label className="text-sm">Current code<input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required className={fieldCls} /></label>
        </OpForm>
      )}
    </section>
  );
}
