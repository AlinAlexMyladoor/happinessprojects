import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db } from "@/server/db";

export const metadata = { title: "Account activity", robots: { index: false } };

const outcomes: Record<string, string> = {
  "auth.login": "Signed in",
  "auth.login_failed": "Incorrect password",
  "auth.login_blocked_locked": "Blocked while locked",
  "auth.login_disabled": "Inactive account",
  "auth.locked": "Account locked",
  "auth.mfa_failed": "Incorrect authenticator code",
  "auth.forbidden": "Access denied",
  "user.create": "Account created",
};

export default async function Audit({ searchParams }: { searchParams: Promise<{ q?: string; view?: string }> }) {
  await requirePermission("audit.read");
  const params = await searchParams;
  const signins = params.view === "signins";
  const q = (params.q ?? "").trim().slice(0, 60);
  const match = { contains: q, mode: "insensitive" as const };
  const users = await db().adminUser.findMany({ select: { id: true, name: true, email: true, role: true } });
  const members = new Map(users.map(u => [u.id, u]));
  const matches = users.filter(u => `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()));
  const rows = await db().auditLog.findMany({
    where: {
      ...(signins ? { action: { in: Object.keys(outcomes).filter(key => key.startsWith("auth.") && key !== "auth.forbidden") } } : {}),
      ...(q ? { OR: [{ actorId: { in: matches.map(u => u.id) } }, { action: match }, { entityType: match }, { entityId: q }] } : {}),
    },
    orderBy: { createdAt: "desc" }, take: 200,
  });
  return (
    <div>
      <h1 className="font-display text-4xl">Account activity</h1>
      <p className="mt-1 text-sm text-navy/70">Review the latest 200 matching events. Times are shown in India Standard Time.</p>
      <div className="mt-5 flex gap-2 text-sm font-semibold">
        {[["All activity", "/admin/audit"], ["Sign-in history", "/admin/audit?view=signins"]].map(([label, href], index) => {
          const active = index === Number(signins);
          return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`rounded-full px-4 py-2 ${active ? "bg-emerald text-white" : "bg-white text-emerald"}`}>{label}</Link>;
        })}
      </div>
      <form className="mt-4 flex gap-2" role="search">
        {signins && <input type="hidden" name="view" value="signins" />}
        <input name="q" defaultValue={q} placeholder="Name, email, action or record ID" aria-label="Filter account activity" className="h-10 min-w-0 flex-1 rounded-lg border border-navy/15 bg-white px-3 text-sm" />
        <button className="btn-primary !h-10 !px-4 text-sm">Filter</button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-navy/10 bg-white">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead><tr><th>Time (IST)</th><th>Account</th><th>Activity</th><th>{signins ? "IP address" : "Record"}</th></tr></thead>
          <tbody className="divide-y divide-navy/10">
            {rows.map(row => {
              const member = row.actorId ? members.get(row.actorId) : undefined;
              const ip = row.meta && typeof row.meta === "object" && "ip" in row.meta ? row.meta.ip : null;
              return (
                <tr key={row.id}>
                  <td className="whitespace-nowrap">{row.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</td>
                  <td>{member ? <><strong>{member.name}</strong><p className="text-navy/65">{member.email}</p><span className="text-xs capitalize">{member.role.replaceAll("_", " ").toLowerCase()}</span></> : row.actorId ? "Former account" : "System or visitor"}</td>
                  <td className="font-semibold">{outcomes[row.action] ?? row.action.replace(/[._]/g, " ")}</td>
                  <td className="text-navy/70">{signins ? (typeof ip === "string" ? ip : "Unavailable") : `${row.entityType} · ${row.entityId.slice(0, 10)}`}</td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={4} className="text-center">No activity matches these filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
