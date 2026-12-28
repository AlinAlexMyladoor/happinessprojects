import type { PrismaClient } from "../src/generated/prisma/client";

// A partial index lets many staff share a role while serialising concurrent owner creation.
export async function ensureOwnerIndex(prisma: PrismaClient) {
  await prisma.$runCommandRaw({
    createIndexes: "admin_users",
    indexes: [{
      name: "single_owner",
      key: { role: 1 },
      unique: true,
      partialFilterExpression: { role: "OWNER" },
    }],
  });
}
