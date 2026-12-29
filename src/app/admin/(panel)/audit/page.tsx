import Link from "next/link";
import { ChevronLeft, ChevronRight, Filter, History, Search } from "lucide-react";
import { WorkspaceHeading, workspaceField } from "@/components/admin/workspace-heading";
import styles from "@/components/admin/workspace.module.css";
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

export default async function Audit({ searchParams }: { searchParams: Promise<{ q?: string; view?: string; page?: string }> }) {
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
  const pageSize = 10;
  const lastPage = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(lastPage, Math.max(1, Number.parseInt(params.page ?? "", 10) || 1));
  const start = (page - 1) * pageSize;
  const visible = rows.slice(start, start + pageSize);
  function href(view: boolean, nextPage = 1) {
    const query = new URLSearchParams();
    if (view) query.set("view", "signins");
    if (q) query.set("q", q);
    if (nextPage > 1) query.set("page", String(nextPage));
    return `/admin/audit${query.size ? `?${query}` : ""}`;
  }

  return (
    <div className={styles.page}>
      <WorkspaceHeading Icon={History} title="Account activity">Review the latest 200 matching events. Times are in IST.</WorkspaceHeading>
      <nav className="flex flex-wrap gap-2" aria-label="Activity views">
        {[false, true].map(view => <Link key={String(view)} href={href(view)} aria-current={view === signins ? "page" : undefined} className={view === signins ? "btn-primary !h-10 text-sm" : styles.linkButton}>{view ? "Sign-in history" : "All activity"}</Link>)}
      </nav>
      <form className={styles.searchBar} role="search" aria-label="Filter account activity">
        {signins && <input type="hidden" name="view" value="signins" />}
        <div className={styles.searchInput}><Search size={18} aria-hidden /><input name="q" defaultValue={q} placeholder="Name, email, action or record ID" aria-label="Search account activity" className={workspaceField} /></div>
        <button className={styles.linkButton}><Filter size={16} aria-hidden /> Filter</button>
      </form>
      <div className={`${styles.card} ${styles.tableCard}`}>
        <div className={`admin-record-region ${styles.tableScroll}`} tabIndex={0} role="region" aria-label="Account activity results">
        <table role="table" className="w-full min-w-[680px] text-left text-sm">
          <thead role="rowgroup"><tr role="row"><th>Time (IST)</th><th>Account</th><th>Activity</th><th>{signins ? "IP address" : "Record"}</th></tr></thead>
          <tbody role="rowgroup" className="divide-y divide-navy/10">
            {visible.map(row => {
              const member = row.actorId ? members.get(row.actorId) : undefined;
              const ip = row.meta && typeof row.meta === "object" && "ip" in row.meta ? row.meta.ip : null;
              return (
                <tr role="row" key={row.id}>
                  <td role="cell" data-field="Time (IST)" data-full className="whitespace-nowrap">{row.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</td>
                  <td role="cell" data-field="Account" data-full>{member ? <><strong>{member.name}</strong><p className="text-navy/65">{member.email}</p><span className={`capitalize ${styles.pill}`}>{member.role.replaceAll("_", " ").toLowerCase()}</span></> : row.actorId ? "Former account" : "System or visitor"}</td>
                  <td role="cell" data-field="Activity"><span className={styles.pill}>{outcomes[row.action] ?? row.action.replace(/[._]/g, " ")}</span></td>
                  <td role="cell" data-field={signins ? "IP address" : "Record"} className="text-navy/70">{signins ? (typeof ip === "string" ? ip : "Unavailable") : `${row.entityType} · ${row.entityId.slice(0, 10)}`}</td>
                </tr>
              );
            })}
            {!rows.length && <tr role="row"><td role="cell" data-full colSpan={4} className="text-center">No activity matches these filters.</td></tr>}
          </tbody>
        </table>
        </div>
        <footer className={styles.tableFooter}>
          <span>{rows.length ? `Showing ${start + 1}–${start + visible.length} of ${rows.length} results` : "0 results"}</span>
          <nav aria-label="Activity pages">
            {page > 1 && <Link href={href(signins, page - 1)} aria-label="Previous page"><ChevronLeft size={16} aria-hidden /></Link>}
            <span aria-current="page" aria-label={`Page ${page}`}>{page}</span>
            {page < lastPage && <Link href={href(signins, page + 1)} aria-label="Next page"><ChevronRight size={16} aria-hidden /></Link>}
          </nav>
        </footer>
      </div>
    </div>
  );
}
