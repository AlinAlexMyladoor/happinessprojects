"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/server/db";
import { authorize, COOKIE, currentUser } from "@/server/auth/session";
import { hashPassword, newMfaSecret, passwordProblem, sha256, verifyTotp } from "@/server/auth/core";
import { verify } from "@node-rs/argon2";
import { openSecret, sealSecret } from "@/server/auth/secret-box";
import { rateLimit } from "@/server/rate-limit";
import type { OpState } from "../ops-actions";

/** Any signed-in staff member may manage their own account; nothing here touches anyone else. */
async function me() { const s = await currentUser(); if (!s) throw new Error("Not signed in"); return s.user; }
const wrap = async (fn: () => Promise<OpState>): Promise<OpState> => { try { return await fn(); } catch (e) { if (e instanceof Error && /signed in/i.test(e.message)) return { error: e.message };
  if (e instanceof Error && /MFA_ENCRYPTION_KEY/.test(e.message)) return { error: "Two-factor can't be turned on yet: the site administrator must set MFA_ENCRYPTION_KEY on the server (see docs/GO-LIVE.md)." }; if (e instanceof z.ZodError) return { error: "Please check the form." }; console.error("account action failed", e); return { error: "Something went wrong. Nothing was changed." }; } };
const stepUp = async (userId: string, password: string) => { // re-check the password for sensitive changes, rate-limited
  if (!rateLimit(`stepup:${userId}`, 8, 10 * 60_000).ok) return "Too many attempts. Wait a few minutes.";
  const u = await db().adminUser.findUniqueOrThrow({ where: { id: userId } });
  return (await verify(u.passwordHash, password).catch(() => false)) ? null : "Current password is incorrect.";
};

export const startMfaAction = async (): Promise<OpState> => wrap(async () => { const u = await me();
  if (u.mfaEnabled) return { error: "Two-factor authentication is already on." };
  await db().adminUser.update({ where: { id: u.id }, data: { mfaSecret: sealSecret(newMfaSecret()), mfaEnabled: false } });
  revalidatePath("/admin/account"); revalidatePath("/admin/setup");
  return { ok: "Scan the code below, then enter the 6-digit code to finish." }; });

export const enableMfaAction = async (_: OpState, fd: FormData): Promise<OpState> => wrap(async () => { const u = await me();
  const { code } = z.object({ code: z.string().regex(/^\d{6}$/) }).parse(Object.fromEntries(fd));
  if (!rateLimit(`enable-mfa:${u.id}`, 8, 10 * 60_000).ok) return { error: "Too many attempts. Wait a few minutes." };
  const row = await db().adminUser.findUniqueOrThrow({ where: { id: u.id } });
  if (!row.mfaSecret || row.mfaEnabled) return { error: "Start setup first." };
  if (!verifyTotp(openSecret(row.mfaSecret), code, row.email)) return { error: "That code didn't match. Check your phone's clock and try again." };
  const keep = sha256((await cookies()).get(COOKIE)?.value ?? "");
  await db().$transaction(async (tx) => {
    const enabled = await tx.adminUser.updateMany({
      where: { id: u.id, mfaEnabled: false, mfaSecret: row.mfaSecret },
      data: { mfaEnabled: true },
    });
    if (!enabled.count) throw new Error("Authenticator setup changed");
    await tx.adminSession.deleteMany({ where: { userId: u.id, tokenHash: { not: keep } } });
    await tx.auditLog.create({ data: { actorId: u.id, action: "auth.mfa.enable", entityType: "AdminUser", entityId: u.id } });
  });
  revalidatePath("/admin/account"); revalidatePath("/admin/setup"); return { ok: "Two-factor authentication is on." }; });

export const disableMfaAction = async (_: OpState, fd: FormData): Promise<OpState> => wrap(async () => { const u = await me();
  if (u.mfaRequired) return { error: "Two-factor authentication is required for your staff account." };
  const p = z.object({ password: z.string().min(1).max(200), code: z.string().regex(/^\d{6}$/) }).parse(Object.fromEntries(fd));
  const bad = await stepUp(u.id, p.password); if (bad) return { error: bad };
  const row = await db().adminUser.findUniqueOrThrow({ where: { id: u.id } });
  if (!row.mfaSecret || !verifyTotp(openSecret(row.mfaSecret), p.code, row.email)) return { error: "That code didn't match." };
  await db().adminUser.update({ where: { id: u.id }, data: { mfaEnabled: false, mfaSecret: null } });
  await db().auditLog.create({ data: { actorId: u.id, action: "auth.mfa.disable", entityType: "AdminUser", entityId: u.id } }); revalidatePath("/admin/account"); return { ok: "Two-factor authentication is off." }; });

export const changePasswordAction = async (_: OpState, fd: FormData): Promise<OpState> => wrap(async () => { const u = await me();
  const p = z.object({ current: z.string().min(1).max(200), next: z.string().max(200), again: z.string().max(200) }).parse(Object.fromEntries(fd));
  if (p.next !== p.again) return { error: "The new passwords don't match." };
  const weak = passwordProblem(p.next); if (weak) return { error: weak };
  if (p.next === p.current) return { error: "Choose a password you haven't used just now." };
  const bad = await stepUp(u.id, p.current); if (bad) return { error: bad };
  const keep = sha256((await cookies()).get(COOKIE)?.value ?? "");
  await db().$transaction([
    db().adminUser.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(p.next) } }),
    db().adminSession.deleteMany({ where: { userId: u.id, tokenHash: { not: keep } } }), // sign out every other device
    db().auditLog.create({ data: { actorId: u.id, action: "auth.password.change", entityType: "AdminUser", entityId: u.id } }),
  ]);
  return { ok: "Password changed. Other devices were signed out." }; });

export const addStaffAction = async (_: OpState, fd: FormData): Promise<OpState> => wrap(async () => {
  const owner = await authorize("users.manage");
  const input = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(160).toLowerCase(),
    password: z.string().max(200),
    ownerPassword: z.string().min(1).max(200),
    code: z.string().regex(/^\d{6}$/),
    role: z.enum(["MANAGER", "BOOKING_STAFF", "FLEET_MANAGER", "EVENT_MANAGER"]),
  }).parse(Object.fromEntries(fd));
  if (!owner.mfaEnabled) return { error: "Set up your two-factor authentication before adding staff." };
  const bad = await stepUp(owner.id, input.ownerPassword);
  if (bad) return { error: bad };
  const dbOwner = await db().adminUser.findUniqueOrThrow({ where: { id: owner.id } });
  if (!dbOwner.mfaEnabled || !dbOwner.mfaSecret || !verifyTotp(openSecret(dbOwner.mfaSecret), input.code, dbOwner.email)) {
    return { error: "That authenticator code did not match." };
  }
  const weak = passwordProblem(input.password);
  if (weak) return { error: weak };
  const passwordHash = await hashPassword(input.password);
  try {
    await db().$transaction(async (tx) => {
      const staff = await tx.adminUser.create({ data: { name: input.name, email: input.email, passwordHash, role: input.role, mfaRequired: true } });
      await tx.auditLog.create({ data: { actorId: owner.id, action: "user.create", entityType: "AdminUser", entityId: staff.id, meta: { role: staff.role } } });
    });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002") return { error: "That email already has an account." };
    throw error;
  }
  revalidatePath("/admin/account");
  return { ok: "Staff account created. Share the email and initial password privately. The staff member must set up an authenticator at first sign-in." };
});
