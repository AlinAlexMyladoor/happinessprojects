import Link from "next/link";
import { ArrowRight, CalendarClock, Car, ClipboardList, Inbox, MailPlus, UserRound } from "lucide-react";
import { fmtDateTime, istDay } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";

export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function Dashboard() {
  const user = await requirePermission("dashboard.view");
  const d = db();
  const canReadEnquiries = can(user.role, "enquiries.read");
  const startOfDay = new Date(`${istDay(new Date())}T00:00:00+05:30`);
  const live = nullOrMissing("deletedAt");
  const [newEnq, openEnq, todayEnq, vehicles, active, recent, incomingBookings] = await Promise.all([
    d.enquiry.count({ where: { ...live, status: "NEW" } }),
    d.enquiry.count({ where: { ...live, status: { in: ["NEW", "CONTACTED", "INTERESTED"] } } }),
    d.enquiry.count({ where: { ...live, createdAt: { gte: startOfDay } } }),
    d.vehicle.count({ where: live }),
    d.vehicleAssignment.count({ where: { ...nullOrMissing("releasedAt"), endAt: { gte: new Date() } } }),
    canReadEnquiries ? d.enquiry.findMany({ where: live, orderBy: { createdAt: "desc" }, take: 8, include: { customer: { select: { name: true } } } }) : Promise.resolve([]),
    can(user.role, "bookings.read") ? d.booking.count({ where: { status: "NEW_ENQUIRY", enquiry: { source: "booking" } } }) : Promise.resolve(null),
  ]);
  const tiles = [
    { label: "New enquiries", value: newEnq, Icon: MailPlus },
    { label: "Open enquiries", value: openEnq, Icon: Inbox },
    { label: "Received today", value: todayEnq, Icon: ClipboardList },
    { label: "Vehicles in fleet", value: vehicles, Icon: Car },
    { label: "Active and upcoming assignments", value: active, Icon: CalendarClock },
    ...(incomingBookings != null ? [{ label: "New booking requests", value: incomingBookings, Icon: CalendarClock }] : []),
  ];
  return (
    <div className="relative isolate min-h-[calc(100dvh-9rem)] space-y-6 pb-12 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-0 before:-z-10 before:h-24 before:bg-[url('/journey/booking/palm-hills.webp')] before:bg-[length:100%_100%] before:bg-no-repeat before:opacity-40 before:content-[''] lg:pb-24">
      <header>
        <h1 className="font-display text-4xl text-[#103b2d]">Dashboard</h1>
        <p className="mt-1 text-sm text-navy/70">Welcome, {user.name.split(" ")[0]}.</p>
      </header>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:gap-4">
        {tiles.map(({ label, value, Icon }) => (
          <div key={label} className="relative isolate overflow-hidden rounded-2xl border border-emerald/10 bg-white p-3.5 shadow-sm sm:p-5 before:absolute before:-bottom-12 before:-right-12 before:-z-10 before:h-28 before:w-44 before:-rotate-[23deg] before:rounded-[100%] before:bg-[#e1f1e3] before:content-[''] after:absolute after:-bottom-16 after:-right-12 after:-z-10 after:h-28 after:w-40 after:-rotate-[28deg] after:rounded-[100%] after:bg-[#cce8d3] after:content-['']">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[#e0f2e4] text-emerald"><Icon className="h-4 w-4" aria-hidden /></div>
            <dt className="mt-3 text-sm leading-snug text-navy/75">{label}</dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums text-emerald">{value}</dd>
          </div>
        ))}
      </dl>
      {canReadEnquiries && (
        <section aria-labelledby="latest-enquiries" className="overflow-hidden rounded-xl border border-navy/10 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-navy/10 px-4 py-3 sm:px-5">
            <h2 id="latest-enquiries" className="border-l-2 border-emerald pl-2 font-display text-2xl">Latest enquiries</h2>
            <Link href="/admin/enquiries" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-emerald hover:underline">View all <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          {recent.length === 0 ? <p className="p-5 text-sm text-navy/70">No enquiries yet.</p> : (
            <ul className="divide-y divide-navy/10">
              {recent.map((entry) => (
                <li key={entry.id}>
                  <Link href={`/admin/enquiries/${entry.id}`} className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-[#f5f8f5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald sm:px-5">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="hidden h-8 w-8 shrink-0 place-items-center rounded-full bg-[#edf3ed] text-emerald sm:grid"><UserRound className="h-4 w-4" aria-hidden /></span>
                      <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{entry.customer.name}</span>
                      <span className="mt-0.5 block break-words text-xs text-navy/70">{entry.ref} · <span className="capitalize">{entry.kind.toLowerCase()}</span> · {fmtDateTime(entry.createdAt)}</span>
                      </span>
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
