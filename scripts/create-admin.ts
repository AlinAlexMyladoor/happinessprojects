import { ensureOwnerIndex } from "./owner-index";
import { hash } from "@node-rs/argon2";
import { PrismaClient } from "../src/generated/prisma/client";

const { ADMIN_EMAIL: email, ADMIN_NAME: name, ADMIN_PASSWORD: pw, ADMIN_ROLE: role = "OWNER", DATABASE_URL } = process.env;
if (!email || !name || !pw || !DATABASE_URL) throw new Error("ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD and DATABASE_URL are required");
if (pw.length < 12 || pw.length > 200 || !/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw)) throw new Error("Password needs 12+ chars with upper, lower and a number");
const prisma = new PrismaClient({ datasourceUrl: DATABASE_URL });
(async () => {
  if (role !== "OWNER") throw new Error("Create staff accounts from Admin → Staff.");
  await ensureOwnerIndex(prisma);
  if (await prisma.adminUser.findFirst({ where: { role: "OWNER" } })) {
    throw new Error("An owner already exists. Sign in to manage staff.");
  }
  const passwordHash = await hash(pw, { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 });
  const u = await prisma.adminUser.create({
    data: { email: email.trim().toLowerCase(), name, passwordHash, role: "OWNER" },
  });
  console.log(`ok: ${u.email} (${u.role})`);
  await prisma.$disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
