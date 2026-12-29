import { assignmentHref } from "@/lib/admin-assignment-route";
import { assignmentComplete } from "@/lib/admin-booking-stage";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, FileText, Inbox, ListChecks, Tag, UserRound, Users } from "lucide-react";
import { RecordFilters } from "@/components/admin/record-filters";
import styles from "@/components/admin/records.module.css";
import { pendingEnquiryFilter } from "@/server/enquiries";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { fmtDateTime } from "@/lib/format";
import { BookingStage } from "@/components/admin/booking-stage";
import { scheduledBookingStatuses } from "@/lib/admin-booking-stage";
import { can } from "@/lib/permissions";

export const metadata = { title: "Enquiries", robots: { index: false } };
const PAGE = 25;

export default async function Enquiries({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const user = await requirePermission("enquiries.read");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const status = sp.status === "confirmed" || sp.status === "pending" ? sp.status : "all";
  const page = Math.max(1, Number.parseInt(sp.page ?? "", 10) || 1);
  const showContact = can(user.role, "customers.contact");
  const booked = { booking: { is: { status: { in: [...scheduledBookingStatuses] } } } };
  const where = {
    AND: [
      nullOrMissing("deletedAt"),
      { OR: [nullOrMissing("source"), { source: { not: "dispatch" } }] },
      ...(status === "confirmed" ? [booked] : status === "pending" ? [pendingEnquiryFilter] : []),
    ],
    ...(q ? { OR: [
      { ref: { contains: q, mode: "insensitive" as const } },
      { customer: { name: { contains: q, mode: "insensitive" as const } } },
      ...(showContact ? [{ customer: { phone: { contains: q.replace(/\s/g, "") } } }] : []),
      { destination: { contains: q, mode: "insensitive" as const } },
    ] } : {}),
  };
  const [rows, total] = await Promise.all([
    db().enquiry.findMany({ where, orderBy: { createdAt: "desc" }, take: PAGE, skip: (page - 1) * PAGE, include: { customer: { select: { name: true, phone: true } }, booking: { select: { id: true, status: true, dispatchPassengers: true, dispatchCostPaise: true, assignments: { where: nullOrMissing("releasedAt"), select: { driverId: true, driverName: true, startAt: true, endAt: true } } } } } }),
    db().enquiry.count({ where }),
  ]);
  const qs = (o: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ q, status, ...o })) if (v) u.set(k, v); return `?${u}`; };
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div><h1 className="font-display">Enquiries</h1><p className="mt-2 text-sm text-navy/70">Review customer requests and check their booking status.</p></div>
        <span className={styles.count} role="status"><Users size={17} aria-hidden /> {total} {total === 1 ? "enquiry" : "enquiries"}</span>
      </header>
      <RecordFilters section="enquiries" query={q} status={status} />
      <div className={styles.panel}>
        <div className="admin-record-region overflow-x-auto" tabIndex={0} role="region" aria-label="Enquiries table">
        <table role="table" className="w-full min-w-[740px] text-left text-sm">
          <thead role="rowgroup"><tr role="row">{[
            { label: "Reference", Icon: FileText }, { label: "Customer", Icon: UserRound },
            { label: "Type", Icon: Tag }, { label: "Received", Icon: Inbox }, { label: "Status", Icon: ListChecks },
          ].map(({ label, Icon }) => <th key={label} scope="col"><span><Icon size={17} aria-hidden /> {label}</span></th>)}</tr></thead>
          <tbody role="rowgroup" className="divide-y divide-navy/10">
            {rows.map((e) => (<tr role="row" key={e.id} className="hover:bg-ivory/60">
              <td role="cell" data-field="Reference" className="font-semibold"><Link className="text-emerald hover:underline" href={`/admin/enquiries/${e.id}`}>{e.ref}</Link></td>
              <td role="cell" data-field="Customer">{e.customer.name}{showContact && <span className="block text-xs text-navy/60">{e.customer.phone}</span>}</td>
              <td role="cell" data-field="Type"><span className={styles.kind}>{e.kind.toLowerCase()}</span></td><td role="cell" data-field="Received"><span className={styles.received}><CalendarDays size={15} aria-hidden /> {fmtDateTime(e.createdAt)}</span></td>
              <td role="cell" data-field="Status" data-full>{e.status === "LOST" ? <span className="text-sm text-navy/70">Closed</span> : <BookingStage origin="enquiries" id={e.booking?.id ?? e.id} target={e.booking ? "booking" : "enquiry"} status={e.booking?.status} editable={can(user.role, "bookings.write")} complete={!!e.booking && assignmentComplete(e.booking, e.passengers)} bookingHref={e.booking && can(user.role, "bookings.read") ? assignmentHref(e.booking.id, "enquiries") : undefined} />}</td></tr>))}
            {rows.length === 0 && <tr role="row"><td role="cell" data-full colSpan={5} className="p-8 text-center text-navy/60">No enquiries match your search and status.</td></tr>}
          </tbody>
        </table>
        </div>
        <footer className={styles.footer}>
          <span>{total} total</span>
          <nav className={styles.pagination} aria-label="Enquiry pages">
            {page > 1 && <Link href={qs({ page: String(page - 1) })} aria-label="Previous page"><ChevronLeft size={17} aria-hidden /></Link>}
            <span aria-current="page" aria-label={`Page ${page}`}>{page}</span>
            {page * PAGE < total && <Link href={qs({ page: String(page + 1) })} aria-label="Next page"><ChevronRight size={17} aria-hidden /></Link>}
          </nav>
        </footer>
      </div>
    </div>
  );
}
