import { assignmentComplete } from "@/lib/admin-booking-stage";
import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { pendingBookingStatuses, scheduledBookingStatuses } from "@/lib/admin-booking-stage";
import { BookingStage } from "@/components/admin/booking-stage";
import { fmtDate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { OpForm } from "@/components/admin/op-form";
import { convertAction } from "../ops-actions";

export const metadata = { title: "Bookings", robots: { index: false } };

export default async function Bookings({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requirePermission("bookings.read");
  const sp = await searchParams;
  const status = sp.status === "confirmed" || sp.status === "all" ? sp.status : "pending";
  const filtered = status === "confirmed" ? scheduledBookingStatuses : pendingBookingStatuses;
  const rows = await db().booking.findMany({ where: status === "all" ? {} : { status: { in: [...filtered] } }, orderBy: { createdAt: "desc" }, take: 100,
    include: { enquiry: { include: { customer: { select: { name: true } } } }, assignments: { where: nullOrMissing("releasedAt"), include: { vehicle: { select: { name: true } } } } } });
  const pending = status !== "confirmed" ? await db().enquiry.findMany({
    where: { ...nullOrMissing("deletedAt"), source: "booking", booking: { is: null }, status: { not: "LOST" } },
    select: { id: true, ref: true, pickup: true, destination: true, startDate: true },
    take: 100, orderBy: { createdAt: "desc" },
  }) : [];
  return (
    <div>
      <h1 className="font-display text-4xl text-navy">Bookings</h1>
      <p className="mt-1 text-sm text-navy/70">Review website requests, confirm bookings and assign vehicles.</p>
      <form className="mt-4 flex flex-wrap items-end gap-2 rounded-xl border border-navy/10 bg-white p-3" aria-label="Filter bookings">
        <label className="text-sm">Status<select name="status" defaultValue={status} className="h-10 rounded-lg border border-navy/15 bg-white px-3"><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="all">All statuses</option></select></label>
        <button className="btn-primary !h-10 text-sm">Apply filter</button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-navy/10 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-ivory-100 text-xs uppercase tracking-wide text-navy/60"><tr><th className="p-3">Booking</th><th className="p-3">Customer</th><th className="p-3">Trip date</th><th className="p-3">Vehicle</th><th className="p-3">Status</th></tr></thead>
          <tbody className="divide-y divide-navy/10">{rows.map((b) => (<tr key={b.id} className="hover:bg-ivory/60">
            <td className="p-3 font-semibold"><Link className="text-emerald hover:underline" href={`/admin/bookings/${b.id}`}>{b.ref}</Link>{b.enquiry.source === "booking" && <span className="block text-xs font-normal text-navy/65">Website · {b.enquiry.ref}</span>}</td><td className="p-3">{b.enquiry.customer.name}</td>
            <td className="p-3">{fmtDate(b.enquiry.startDate, true)}</td><td className="p-3">{b.assignments[0]?.vehicle.name ?? <span className="text-navy/40">Not assigned</span>}</td>
            <td className="p-3"><BookingStage id={b.id} target="booking" status={b.status} editable={can(user.role, "bookings.write")} complete={assignmentComplete(b, b.enquiry.passengers)} bookingHref={`/admin/bookings/${b.id}#dispatch`} /></td></tr>))}
            {rows.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-navy/60">No bookings match this status.</td></tr>}</tbody></table>
      </div>
      {status !== "confirmed" && <section id="requests" className="mt-5 rounded-xl border border-navy/10 bg-white p-4">
        <h2 className="font-display text-2xl">Website requests awaiting a booking</h2>
        {!pending.length && <p className="mt-2 text-sm text-navy/70">All website requests have been reviewed.</p>}
        <ul className="mt-2 divide-y divide-navy/10">
          {pending.map((request) => <li key={request.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
            <span><b>{request.ref}</b> · {request.pickup} → {request.destination} · {fmtDate(request.startDate, true)}</span>
            {can(user.role, "bookings.write") && <OpForm action={convertAction} hidden={{ id: request.id }} submit="Open as booking" />}
          </li>)}
        </ul>
      </section>}
    </div>
  );
}
