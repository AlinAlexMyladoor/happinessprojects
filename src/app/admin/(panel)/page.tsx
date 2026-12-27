import Link from "next/link";
import { CalendarCheck, Clock3, Inbox } from "lucide-react";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { pendingBookingStatuses, scheduledBookingStatuses } from "@/lib/admin-booking-stage";

export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function Dashboard() {
  const user = await requirePermission("dashboard.view");
  const d = db();
  const [enquiries, pending, booked] = await Promise.all([
    d.enquiry.count({ where: { AND: [nullOrMissing("deletedAt"), { OR: [nullOrMissing("source"), { source: { not: "dispatch" } }] }] } }),
    d.booking.count({ where: { status: { in: [...pendingBookingStatuses] } } }),
    d.booking.count({ where: { status: { in: [...scheduledBookingStatuses] } } }),
  ]);
  const cards = [
    { title: "Enquiries", value: enquiries, Icon: Inbox, href: can(user.role, "enquiries.read") ? "/admin/enquiries?status=all" : null },
    { title: "Pending", value: pending, Icon: Clock3, href: can(user.role, "bookings.read") ? "/admin/bookings?status=pending" : null },
    { title: "Booked", value: booked, Icon: CalendarCheck, href: can(user.role, "bookings.read") ? "/admin/bookings?status=confirmed" : null },
  ];
  const card = "flex items-start gap-4 rounded-2xl border border-navy/10 bg-white px-4 py-4 shadow-sm sm:px-5";
  return (
    <section className="space-y-5" aria-labelledby="dashboard-heading">
      <h1 id="dashboard-heading" className="font-display text-4xl text-[#103b2d]">Dashboard</h1>
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {cards.map(({ title, value, Icon, href }) => {
          const body = (
            <>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#dff1e2] text-emerald sm:h-12 sm:w-12"><Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden /></span>
              <div className="min-w-0 pt-1"><h2 className="text-base font-medium text-navy/80">{title}</h2><p className="mt-1 font-display text-5xl font-semibold leading-none tabular-nums text-[#103b2d]">{value}</p></div>
            </>
          );
          return href
            ? <Link key={title} href={href} className={`${card} hover:border-emerald/35 focus-visible:outline-emerald`}>{body}</Link>
            : <div key={title} className={card}>{body}</div>;
        })}
      </div>
    </section>
  );
}
