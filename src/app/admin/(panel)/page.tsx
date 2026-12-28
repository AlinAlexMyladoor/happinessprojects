import Link from "next/link";
import { ArrowUpRight, CalendarCheck, Car, Clock3, Inbox, ListChecks, Mail, CalendarDays, BellRing, BriefcaseBusiness, Users, History, ChartNoAxesColumn } from "lucide-react";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { fmtDate, istDay } from "@/lib/format";
import { addDays } from "@/lib/calendar";
import { pendingEnquiryFilter } from "@/server/enquiries";
import styles from "./dashboard.module.css";
import { pendingBookingStatuses, scheduledBookingStatuses } from "@/lib/admin-booking-stage";

export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function Dashboard() {
  const { role } = await requirePermission("dashboard.view");
  const d = db();
  const now = new Date();
  const today = istDay(now);
  const dayStart = new Date(`${today}T00:00:00+05:30`);
  const nextDay = new Date(`${addDays(today, 1)}T00:00:00+05:30`);
  const publicEnquiries = { AND: [nullOrMissing("deletedAt"), { OR: [nullOrMissing("source"), { source: { not: "dispatch" } }] }] };
  const [enquiries, pending, booked, pendingEnquiries, trips, tasks, receivedToday, overdue] = await Promise.all([
    can(role, "enquiries.read") ? d.enquiry.count({ where: publicEnquiries }) : null,
    d.booking.count({ where: { status: { in: [...pendingBookingStatuses] } } }),
    d.booking.count({ where: { status: { in: [...scheduledBookingStatuses] } } }),
    can(role, "enquiries.read") ? d.enquiry.count({ where: { ...publicEnquiries, ...pendingEnquiryFilter } }) : null,
    can(role, "fleet.read") ? d.vehicleAssignment.count({ where: {
      ...nullOrMissing("releasedAt"), vehicle: { is: nullOrMissing("deletedAt") },
      booking: { status: { in: [...scheduledBookingStatuses] } },
      startAt: { lt: nextDay },
      endAt: { gt: dayStart },
    } }) : null,
    can(role, "tasks.write") ? d.followUpTask.count({ where: nullOrMissing("doneAt") }) : null,
    can(role, "enquiries.read") ? d.enquiry.count({ where: { ...publicEnquiries, createdAt: { gte: dayStart, lt: nextDay } } }) : null,
    can(role, "tasks.write") ? d.followUpTask.count({ where: { ...nullOrMissing("doneAt"), dueOn: { lt: new Date(today) } } }) : null,
  ]);
  const cards = [
    { title: "Enquiries today", hint: "Received since midnight IST", value: receivedToday, Icon: CalendarDays, href: "/admin/enquiries?status=all", tone: "bg-[#e6f3ed] text-emerald" },
    { title: "Overdue follow-ups", attention: true, hint: "Open tasks past their due date", value: overdue, Icon: BellRing, href: "/admin/tasks", tone: "bg-orange-50 text-orange-800" },
    { title: "Pending bookings", attention: true, hint: "Awaiting confirmation", value: pending, Icon: Clock3, href: "/admin/bookings?status=pending", tone: "bg-amber-50 text-amber-800" },
    { title: "Pending enquiries", attention: true, hint: "Awaiting confirmation", value: pendingEnquiries, Icon: Mail, href: "/admin/enquiries?status=pending" },
    { title: "Today’s assignments", hint: "Vehicles on the calendar", value: trips, Icon: Car, href: "/admin/fleet?view=day" },
    { title: "Open follow-ups", hint: "Review tasks by due date", value: tasks, Icon: ListChecks, href: "/admin/tasks", tone: "bg-sky-50 text-sky-800" },
    { title: "All enquiries", hint: "Browse customer requests", value: enquiries, Icon: Inbox, href: "/admin/enquiries?status=all" },
    { title: "Confirmed bookings", hint: "Includes completed trips", value: booked, Icon: CalendarCheck, href: "/admin/bookings?status=confirmed" },
  ];

  return (
    <section className={styles.dashboard} aria-labelledby="dashboard-heading">
      <header className="mb-7 flex flex-wrap items-start justify-between gap-4 sm:mb-8">
        <h1 id="dashboard-heading" className={`font-display ${styles.heading}`}>Dashboard</h1>
        <p className={styles.date}><CalendarDays size={17} aria-hidden /> {fmtDate(now)} · IST</p>
      </header>
      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-5 min-[1150px]:grid-cols-4">
        {cards.map(({ title, hint, value, Icon, href, tone, attention }) => value !== null && (
          <Link key={title} href={href} className={styles.card} data-tone={attention ? "amber" : title === "Open follow-ups" ? "blue" : undefined}>
            <div className="flex items-center justify-between">
              <span className={`grid h-10 w-10 place-items-center rounded-full sm:h-12 sm:w-12 ${tone ?? "bg-[#e6f3ed] text-emerald"}`}><Icon className="h-5 w-5" aria-hidden /></span>
              <span className={styles.arrow}><ArrowUpRight size={16} aria-hidden /></span>
            </div>
            <h2 className="mt-3 grow text-sm font-semibold leading-snug text-navy sm:text-base">{title}</h2>
            <p className="mt-2 text-3xl font-bold leading-none tabular-nums text-[#103b2d] sm:text-4xl">{value.toLocaleString("en-IN")}</p>
            <p className="mt-2 text-xs leading-relaxed text-navy/70 sm:text-sm">{hint}</p>
          </Link>
        ))}
      </div>
      {can(role, "users.manage") && (
        <section className={styles.owner}>
          <h2 className="flex items-center gap-3 font-display text-3xl italic"><BriefcaseBusiness className="text-gold" aria-hidden /> Owner tools</h2>
          <div className="mt-5 flex flex-wrap gap-3">
            {[
              { label: "Monthly reports", path: "reports", Icon: ChartNoAxesColumn },
              { label: "Manage staff", path: "staff", Icon: Users },
              { label: "Sign-in history", path: "audit?view=signins", Icon: History },
            ].map(({ label, path, Icon }) => (
              <Link key={path} href={`/admin/${path}`} className={styles.ownerLink}><Icon size={17} aria-hidden />{label}<ArrowUpRight size={15} aria-hidden /></Link>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
