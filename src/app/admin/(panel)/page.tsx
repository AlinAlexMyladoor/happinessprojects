import Link from "next/link";
import { ArrowRight, CalendarClock, Car, ClipboardList, Inbox, ListChecks, MailPlus } from "lucide-react";
import { fmtDateTime } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";

export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function Dashboard() {
  const user = await requirePermission("dashboard.view");
  const d = db();
  const canReadEnquiries = can(user.role, "enquiries.read");
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const [newEnq, openEnq, todayEnq, vehicles, active, recent, overdue] = await Promise.all([
    d.enquiry.count({ where: { status: "NEW" } }),
    d.enquiry.count({ where: { status: { in: ["NEW", "CONTACTED", "INTERESTED"] } } }),
    d.enquiry.count({ where: { createdAt: { gte: startOfDay } } }),
    d.vehicle.count(),
    d.vehicleAssignment.count({ where: { ...nullOrMissing("releasedAt"), endAt: { gte: new Date() } } }),
    canReadEnquiries ? d.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { customer: { select: { name: true } } } }) : Promise.resolve([]),
    can(user.role, "tasks.write") ? d.followUpTask.count({ where: { ...nullOrMissing("doneAt"), dueOn: { lte: new Date() } } }) : Promise.resolve(null),
  ]);
  const tiles = [
    { label: "New enquiries", value: newEnq, Icon: MailPlus },
    { label: "Open enquiries", value: openEnq, Icon: Inbox },
    { label: "Received today", value: todayEnq, Icon: ClipboardList },
    { label: "Vehicles in fleet", value: vehicles, Icon: Car },
    { label: "Active and upcoming assignments", value: active, Icon: CalendarClock },
    ...(overdue != null ? [{ label: "Follow-ups due", value: overdue, Icon: ListChecks }] : []),
  ];
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[#164638] bg-[#103b2d] px-5 py-6 text-white shadow-sm sm:px-7">
        <div>
          <p className="text-sm font-semibold text-gold">Dashboard</p>
          <h1 className="mt-1 break-words font-display text-4xl sm:text-5xl">Welcome, {user.name.split(" ")[0]}</h1>
        </div>
        {canReadEnquiries && <Link href="/admin/enquiries" className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-navy shadow-sm hover:bg-ivory">Open enquiry inbox <ArrowRight className="h-4 w-4" aria-hidden /></Link>}
      </header>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:gap-4">
        {tiles.map(({ label, value, Icon }) => (
          <div key={label} className="relative rounded-xl border border-navy/10 bg-white p-3.5 shadow-sm sm:p-5">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-[#eaf2ec] text-emerald"><Icon className="h-4 w-4" aria-hidden /></div>
            <dt className="mt-3 text-sm leading-snug text-navy/75">{label}</dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums text-emerald">{value}</dd>
          </div>
        ))}
      </dl>
      {canReadEnquiries && (
        <section aria-labelledby="latest-enquiries" className="overflow-hidden rounded-xl border border-navy/10 bg-white shadow-sm">
          <h2 id="latest-enquiries" className="border-b border-navy/10 px-4 py-3 font-display text-2xl sm:px-5">Latest enquiries</h2>
          {recent.length === 0 ? <p className="p-5 text-sm text-navy/70">No enquiries yet.</p> : (
            <ul className="divide-y divide-navy/10">
              {recent.map((entry) => (
                <li key={entry.id}>
                  <Link href={`/admin/enquiries/${entry.id}`} className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-[#f5f8f5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald sm:px-5">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{entry.customer.name}</span>
                      <span className="mt-0.5 block break-words text-xs text-navy/70">{entry.ref} · <span className="capitalize">{entry.kind.toLowerCase()}</span> · {fmtDateTime(entry.createdAt)}</span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${entry.status === "NEW" ? "bg-[#f9edcf] text-[#705018]" : "bg-[#eaf2ec] text-emerald"}`}>{entry.status.toLowerCase()}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
