import { assignmentHref } from "@/lib/admin-assignment-route";
import Link from "next/link";
import { CalendarDays, Car, ChevronLeft, ChevronRight, FileText, ListChecks, UserRound } from "lucide-react";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { assignmentComplete, pendingBookingStatuses, scheduledBookingStatuses } from "@/lib/admin-booking-stage";
import { BookingStage } from "@/components/admin/booking-stage";
import { RecordFilters } from "@/components/admin/record-filters";
import styles from "@/components/admin/records.module.css";
import { fmtDate } from "@/lib/format";
import { can } from "@/lib/permissions";

export const metadata = { title: "Bookings", robots: { index: false } };
const PAGE = 25;

export default async function Bookings({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const user = await requirePermission("bookings.read");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const status = sp.status === "confirmed" || sp.status === "pending" ? sp.status : "all";
  const page = Math.max(1, Number.parseInt(sp.page ?? "", 10) || 1);
  const showContact = can(user.role, "customers.contact");
  const editable = can(user.role, "bookings.write");
  const filtered = status === "confirmed" ? scheduledBookingStatuses : pendingBookingStatuses;
  const active = nullOrMissing("releasedAt");
  const contains = { contains: q, mode: "insensitive" as const };
  const matchingEnquiries = q ? await db().enquiry.findMany({
    where: { OR: [{ ref: contains }, { destination: contains }, { customer: { name: contains } }] },
    select: { id: true },
  }) : [];
  const where = {
    ...(status !== "all" ? { status: { in: [...filtered] } } : {}),
    ...(q ? { OR: [
      { ref: contains }, { enquiryId: { in: matchingEnquiries.map(({ id }) => id) } },
    ] } : {}),
  };
  const [rows, total] = await Promise.all([
    db().booking.findMany({
      where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: PAGE, skip: (page - 1) * PAGE,
      include: {
        enquiry: { include: { customer: { select: { name: true, phone: true } } } },
        assignments: { where: active, include: { vehicle: { select: { name: true } } } },
      },
    }),
    db().booking.count({ where }),
  ]);
  function pageHref(next: number) {
    const params = new URLSearchParams({ status, page: String(next) });
    if (q) params.set("q", q);
    return `?${params}`;
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div><h1 className="font-display">Bookings</h1><p className="mt-2 text-sm text-navy/70">Confirm bookings, review trip dates and manage vehicle assignments.</p></div>
        <span className={styles.count} role="status"><CalendarDays size={17} aria-hidden /> {total} {total === 1 ? "booking" : "bookings"}</span>
      </header>
      <RecordFilters section="bookings" query={q} status={status} />
      <div className={styles.panel}>
        <div className="admin-record-region overflow-x-auto" tabIndex={0} role="region" aria-label="Bookings table">
          <table role="table" className="w-full min-w-[740px] text-left text-sm">
            <thead role="rowgroup"><tr role="row">{[
              { label: "Reference", Icon: FileText }, { label: "Customer", Icon: UserRound },
              { label: "Trip date", Icon: CalendarDays }, { label: "Vehicle", Icon: Car }, { label: "Status", Icon: ListChecks },
            ].map(({ label, Icon }) => <th key={label} scope="col"><span><Icon size={17} aria-hidden /> {label}</span></th>)}</tr></thead>
            <tbody role="rowgroup" className="divide-y divide-navy/10">
              {rows.map((b) => (
                <tr role="row" key={b.id}>
                  <td role="cell" data-field="Reference" className="font-semibold">
                    <Link className="text-emerald hover:underline" href={`/admin/bookings/${b.id}`}>{b.ref}</Link>
                    {b.enquiry.source === "booking" && <span className="block text-xs font-normal text-navy/65">Website · {b.enquiry.ref}</span>}
                  </td>
                  <td role="cell" data-field="Customer">{b.enquiry.customer.name}{showContact && <span className="block text-xs text-navy/60">{b.enquiry.customer.phone}</span>}</td>
                  <td role="cell" data-field="Trip date"><span className={styles.received}><CalendarDays size={15} aria-hidden /> {fmtDate(b.enquiry.startDate, true)}</span></td>
                  <td role="cell" data-field="Vehicle">{b.assignments[0] ? <span className={styles.kind}>{b.assignments[0].vehicle.name}</span> : <span className="text-navy/60">Unassigned</span>}</td>
                  <td role="cell" data-field="Status" data-full><BookingStage id={b.id} target="booking" status={b.status} editable={editable} complete={assignmentComplete(b, b.enquiry.passengers)} bookingHref={assignmentHref(b.id, "bookings")} /></td>
                </tr>
              ))}
              {rows.length === 0 && <tr role="row"><td role="cell" data-full colSpan={5} className="p-8 text-center text-navy/60">No bookings match your search and status.</td></tr>}
            </tbody>
          </table>
        </div>
        <footer className={styles.footer}>
          <span>{total} total</span>
          <nav className={styles.pagination} aria-label="Booking pages">
            {page > 1 && <Link href={pageHref(page - 1)} aria-label="Previous page"><ChevronLeft size={17} aria-hidden /></Link>}
            <span aria-current="page" aria-label={`Page ${page}`}>{page}</span>
            {page * PAGE < total && <Link href={pageHref(page + 1)} aria-label="Next page"><ChevronRight size={17} aria-hidden /></Link>}
          </nav>
        </footer>
      </div>
    </div>
  );
}
