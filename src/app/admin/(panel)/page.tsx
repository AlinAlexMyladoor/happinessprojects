import Link from "next/link";
import { ArrowUpRight, CalendarCheck, Car, Clock3, Inbox, ListChecks, Globe } from "lucide-react";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { fmtDate, istDay } from "@/lib/format";
import { addDays } from "@/lib/calendar";
import { pendingBookingStatuses, scheduledBookingStatuses } from "@/lib/admin-booking-stage";

export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function Dashboard() {
  const { role } = await requirePermission("dashboard.view");
  const d = db();
  const now = new Date();
  const today = istDay(now);
  const [enquiries, pending, booked, requests, trips, tasks] = await Promise.all([
    can(role, "enquiries.read") ? d.enquiry.count({ where: { AND: [nullOrMissing("deletedAt"), { OR: [nullOrMissing("source"), { source: { not: "dispatch" } }] }] } }) : null,
    d.booking.count({ where: { status: { in: [...pendingBookingStatuses] } } }),
    d.booking.count({ where: { status: { in: [...scheduledBookingStatuses] } } }),
    d.enquiry.count({ where: { ...nullOrMissing("deletedAt"), source: "booking", booking: { is: null }, status: { not: "LOST" } } }),
    can(role, "fleet.read") ? d.vehicleAssignment.count({ where: {
      ...nullOrMissing("releasedAt"), vehicle: { is: nullOrMissing("deletedAt") },
      booking: { status: { in: [...scheduledBookingStatuses] } },
      startAt: { lt: new Date(`${addDays(today, 1)}T00:00:00+05:30`) },
      endAt: { gt: new Date(`${today}T00:00:00+05:30`) },
    } }) : null,
    can(role, "tasks.write") ? d.followUpTask.count({ where: nullOrMissing("doneAt") }) : null,
  ]);
  const cards = [
    { title: "Pending bookings", hint: "Awaiting confirmation", value: pending, Icon: Clock3, href: "/admin/bookings?status=pending", tone: "bg-amber-50 text-amber-800" },
    { title: "Open follow-ups", hint: "Review tasks by due date", value: tasks, Icon: ListChecks, href: "/admin/tasks", tone: "bg-sky-50 text-sky-800" },
    { title: "Today’s assignments", hint: "Vehicles on the calendar", value: trips, Icon: Car, href: "/admin/fleet?view=day" },
    { title: "Website requests", hint: "Waiting to become bookings", value: requests, Icon: Globe, href: "/admin/bookings?status=pending#requests" },
    { title: "All enquiries", hint: "Browse customer requests", value: enquiries, Icon: Inbox, href: "/admin/enquiries?status=all" },
    { title: "Confirmed bookings", hint: "Includes completed trips", value: booked, Icon: CalendarCheck, href: "/admin/bookings?status=confirmed" },
  ];

  return (
    <section aria-labelledby="dashboard-heading">
      <header className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <h1 id="dashboard-heading" className="font-display text-4xl">Dashboard</h1>
        <p className="text-sm font-semibold text-navy/65">{fmtDate(now)} · IST</p>
      </header>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        {cards.map(({ title, hint, value, Icon, href, tone }) => value !== null && (
          <Link key={title} href={href} className="group flex flex-col rounded-2xl border border-navy/10 bg-white p-3 shadow-sm sm:p-5 transition hover:border-emerald/40 hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone ?? "bg-[#e6f3ed] text-emerald"}`}><Icon className="h-5 w-5" aria-hidden /></span>
              <ArrowUpRight className="h-5 w-5 text-navy/40 group-hover:text-emerald" aria-hidden />
            </div>
            <h2 className="mt-4 min-h-10 text-sm sm:min-h-0 font-semibold text-navy/80">{title}</h2>
            <p className="mt-1 text-3xl font-bold tabular-nums text-[#103b2d]">{value.toLocaleString("en-IN")}</p>
            <p className="mt-2 text-xs text-navy/65 sm:text-sm">{hint}</p>
          </Link>
        ))}
      </div>
      {can(role, "users.manage") && (
        <section className="mt-6 rounded-2xl bg-[#103b2d] p-5 text-white sm:p-6">
          <h2 className="font-display text-2xl font-semibold">Owner tools</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {[["Monthly reports", "reports"], ["Manage staff", "staff"], ["Sign-in history", "audit?view=signins"]].map(([label, path]) => (
              <Link key={path} href={`/admin/${path}`} className="inline-flex items-center gap-3 rounded-lg bg-white/10 px-4 py-3 text-sm font-semibold hover:bg-white/20">{label}<ArrowUpRight className="h-4 w-4 text-gold" aria-hidden /></Link>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
