import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { fmtDateTime } from "@/lib/format";
import { BookingStage } from "@/components/admin/booking-stage";
import { pendingBookingStatuses, scheduledBookingStatuses } from "@/lib/admin-booking-stage";
import { can } from "@/lib/permissions";

export const metadata = { title: "Enquiries", robots: { index: false } };
const PAGE = 25;

export default async function Enquiries({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const user = await requirePermission("enquiries.read");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const status = sp.status === "confirmed" || sp.status === "all" ? sp.status : "pending";
  const page = Math.max(1, Number(sp.page) || 1);
  const showContact = can(user.role, "customers.contact");
  const booked = { booking: { is: { status: { in: [...scheduledBookingStatuses] } } } };
  const where = {
    AND: [
      nullOrMissing("deletedAt"),
      { OR: [nullOrMissing("source"), { source: { not: "dispatch" } }] },
      ...(status === "confirmed" ? [booked] : status === "pending" ? [{ OR: [{ booking: { is: null } }, { booking: { is: { status: { in: [...pendingBookingStatuses] } } } }] }, { status: { not: "LOST" as const } }] : []),
    ],
    ...(q ? { OR: [
      { ref: { contains: q, mode: "insensitive" as const } },
      { customer: { name: { contains: q, mode: "insensitive" as const } } },
      ...(showContact ? [{ customer: { phone: { contains: q.replace(/\s/g, "") } } }] : []),
      { destination: { contains: q, mode: "insensitive" as const } },
    ] } : {}),
  };
  const [rows, total] = await Promise.all([
    db().enquiry.findMany({ where, orderBy: { createdAt: "desc" }, take: PAGE, skip: (page - 1) * PAGE, include: { customer: { select: { name: true, phone: true } }, booking: { select: { id: true, status: true } } } }),
    db().enquiry.count({ where }),
  ]);
  const qs = (o: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ q, status, ...o })) if (v) u.set(k, v); return `?${u}`; };
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-4xl text-navy">Enquiries</h1>
        <span className="text-sm tabular-nums text-navy/70">{total} {total === 1 ? "enquiry" : "enquiries"}</span>
      </div>
      <form className="mt-4 flex flex-wrap gap-2 rounded-xl border border-navy/10 bg-white p-3 shadow-sm" role="search" aria-label="Filter enquiries">
        <input name="q" defaultValue={q} placeholder="Reference, name, phone or destination" aria-label="Search enquiries" className="h-10 min-w-0 basis-full rounded-lg border border-navy/15 bg-[#f6f7f3] px-3 text-sm focus:outline-emerald sm:flex-1" />
        <select name="status" defaultValue={status} aria-label="Filter status" className="h-10 rounded-lg border border-navy/15 bg-white px-3 text-sm"><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="all">All statuses</option></select>
        <button className="btn-primary !h-10 !px-4 text-sm">Apply filters</button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-xl border border-navy/10 bg-white shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-ivory-100 text-xs uppercase tracking-wide text-navy/60"><tr><th className="p-3">Reference</th><th className="p-3">Customer</th><th className="p-3">Type</th><th className="p-3">Received</th><th className="p-3">Status</th></tr></thead>
          <tbody className="divide-y divide-navy/10">
            {rows.map((e) => (<tr key={e.id} className="hover:bg-ivory/60">
              <td className="p-3 font-semibold"><Link className="text-emerald hover:underline" href={`/admin/enquiries/${e.id}`}>{e.ref}</Link></td>
              <td className="p-3">{e.customer.name}{showContact && <span className="block text-xs text-navy/60">{e.customer.phone}</span>}</td>
              <td className="p-3 capitalize">{e.kind.toLowerCase()}</td><td className="p-3">{fmtDateTime(e.createdAt)}</td>
              <td className="p-3">{e.status === "LOST" ? <span className="text-sm text-navy/70">Closed</span> : <BookingStage id={e.booking?.id ?? e.id} target={e.booking ? "booking" : "enquiry"} status={e.booking?.status} editable={can(user.role, "bookings.write")} bookingHref={e.booking && can(user.role, "bookings.read") ? `/admin/bookings/${e.booking.id}#dispatch` : undefined} />}</td></tr>))}
            {rows.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-navy/60">No enquiries match.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex items-center justify-between text-sm text-navy/70"><span>{total} total</span>
        <span className="flex gap-3">{page > 1 && <Link href={qs({ page: String(page - 1) })} className="font-semibold text-emerald">← Prev</Link>}{page * PAGE < total && <Link href={qs({ page: String(page + 1) })} className="font-semibold text-emerald">Next →</Link>}</span></div>
    </div>
  );
}
