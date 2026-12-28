import { beforeEach, describe, expect, it, vi } from "vitest";
import { Secret, TOTP } from "otpauth";
import { verify } from "@node-rs/argon2";
import { hashPassword } from "@/server/auth/core";
import { addStaffAction } from "@/app/admin/(panel)/account/actions";

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  owner: vi.fn(),
  create: vi.fn(),
  audit: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/session", () => ({ authorize: mocks.authorize }));
vi.mock("@/server/db", () => ({
  db: () => ({
    adminUser: { findUniqueOrThrow: mocks.owner },
    $transaction: (write: (tx: unknown) => unknown) => write({
      adminUser: { create: mocks.create },
      auditLog: { create: mocks.audit },
    }),
  }),
}));

describe("staff creation", () => {
  const secret = new Secret();
  const ownerPassword = "SampleOwnerPassword1";
  const password = "SampleStaffPassword2";
  function form(role = "BOOKING_STAFF") {
    const fd = new FormData();
    const code = new TOTP({ secret }).generate();
    for (const [key, value] of Object.entries({ role, password, ownerPassword, code, name: "Sample Staff", email: "Staff@Example.com" })) fd.set(key, value);
    return fd;
  }
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.authorize.mockResolvedValue({ id: "owner", mfaEnabled: true });
  });

  it("checks owner access before reading credentials", async () => {
    mocks.authorize.mockRejectedValueOnce(new Error("Not signed in"));
    expect((await addStaffAction({}, form())).error).toBeTruthy();
    expect(mocks.authorize).toHaveBeenCalledWith("users.manage");
    expect(mocks.owner).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("rejects an owner role even when submitted by the owner", async () => {
    expect((await addStaffAction({}, form("OWNER"))).error).toBeTruthy();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("requires owner MFA", async () => {
    mocks.authorize.mockResolvedValueOnce({ id: "owner", mfaEnabled: false });
    expect((await addStaffAction({}, form())).error).toMatch(/two-factor/);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("creates a staff account with a hashed password, mandatory MFA and an audit entry", async () => {
    mocks.owner.mockResolvedValue({
      email: "owner@example.com", passwordHash: await hashPassword(ownerPassword),
      mfaEnabled: true, mfaSecret: secret.base32,
    });
    mocks.create.mockResolvedValue({ id: "staff", role: "BOOKING_STAFF" });
    expect((await addStaffAction({}, form())).ok).toBeTruthy();
    const { data } = mocks.create.mock.calls[0][0];
    expect(data).toMatchObject({ email: "staff@example.com", mfaRequired: true, role: "BOOKING_STAFF" });
    expect(await verify(data.passwordHash, password)).toBe(true);
    expect(mocks.audit).toHaveBeenCalledWith({ data: expect.objectContaining({ actorId: "owner", entityId: "staff", action: "user.create" }) });
    expect(JSON.stringify(mocks.audit.mock.calls)).not.toContain(password);
  });
});
