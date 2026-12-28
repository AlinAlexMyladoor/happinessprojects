import { CalendarDays, ChevronLeft, ChevronRight, FileText, Wallet, Receipt, TrendingUp, ArrowUpRight } from "lucide-react";
import { BookingList, FleetList } from "./lists";
import { inr } from "./money";
import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { calendarRange, overlapDays, validDay } from "@/lib/calendar";
import { fmtDate, fmtDateTime, istDay } from "@/lib/format";
import { scheduledBookingStatuses } from "@/lib/admin-booking-stage";

export const metadata = { title: "Reports", robots: { index: false } };

export default async function Reports({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const user = await requirePermission("reports.read");
  const sp = await searchParams;
  const today = istDay(new Date());
  const anchor = `${sp.m}-01`;
  const r = calendarRange("month", validDay(anchor) ? anchor : today);
  const from = new Date(`${r.start}T00:00:00+05:30`), to = new Date(from.getTime() + r.days * 86_400_000);
  const money = can(user.role, "finance.read");
  const [vehicles, bookings, logins] = await Promise.all([
    db().vehicle.findMany({ where: { ...nullOrMissing("deletedAt"), status: { not: "ARCHIVED" } }, orderBy: { sort: "asc" }, include: { assignments: { where: { ...nullOrMissing("releasedAt"), booking: { status: { in: [...scheduledBookingStatuses] } }, startAt: { lt: to }, endAt: { gt: from } } } } }),
    money ? db().booking.findMany({ where: { status: { in: [...scheduledBookingStatuses] }, quotedPaise: { isSet: true, not: null }, assignments: { some: { ...nullOrMissing("releasedAt"), startAt: { lt: to }, endAt: { gt: from } } } }, include: { enquiry: { include: { customer: { select: { name: true } } } }, payments: { where: nullOrMissing("voidedAt"), select: { amountPaise: true } }, expenses: { where: nullOrMissing("voidedAt"), select: { amountPaise: true } }, assignments: { where: nullOrMissing("releasedAt"), orderBy: { startAt: "asc" }, take: 1 } } }) : Promise.resolve([]),
    db().auditLog.findMany({ where: { action: "auth.login", createdAt: { gte: from, lt: to } }, orderBy: { createdAt: "desc" }, take: 30, select: { id: true, actorId: true, createdAt: true } }),
  ]);
  const users = new Map((await db().adminUser.findMany({
    where: { id: { in: logins.flatMap(({ actorId }) => actorId ? [actorId] : []) } },
    select: { id: true, name: true, email: true },
  })).map((member) => [member.id, member]));
  const fleet = vehicles.map(({ id, name, assignments }) => {
    const days = assignments.reduce((sum, trip) =>
      sum + overlapDays(trip.startAt, trip.endAt, r.start, r.days), 0);
    return { id, name, used: Math.min(days, r.days) };
  }).sort((a, b) => b.used - a.used);

  const rows = bookings.map((booking) => {
    const quoted = booking.quotedPaise ?? 0n;
    const received = booking.payments.reduce((sum, p) => sum + p.amountPaise, 0n);
    const costs = booking.expenses.reduce((sum, e) => sum + e.amountPaise, 0n);
    const date = booking.assignments[0]?.startAt;
    return {
      id: booking.id, ref: booking.ref, name: booking.enquiry.customer.name,
      date: fmtDate(date), timestamp: date.getTime(), quoted, received, costs, margin: quoted - costs,
    };
  }).sort((a, b) => a.timestamp - b.timestamp);

  const { quoted, received, costs } = rows.reduce((sum, row) => ({
    quoted: sum.quoted + row.quoted, received: sum.received + row.received, costs: sum.costs + row.costs,
  }), { quoted: 0n, received: 0n, costs: 0n });
  const metrics = [
    { label: "Total quoted", value: quoted, Icon: FileText, tint: "bg-blue-50 text-blue-700" },
    { label: "Received", value: received, Icon: Wallet, tint: "bg-teal-50 text-teal-700" },
    { label: "Trip costs", value: costs, Icon: Receipt, tint: "bg-orange-50 text-orange-700" },
    { label: "Quoted margin", value: quoted - costs, Icon: TrendingUp, tint: "bg-white/15 text-[#f5d68d]" },
  ];
  const percent = quoted > 0n ? Math.round(Number(received) / Number(quoted) * 100) : null;
  const panel = "rounded-2xl border border-[#dfe6df] bg-white shadow-sm";
  const arrow = "grid size-11 place-items-center rounded-xl hover:bg-[#edf4ef]";

  return (
    <div className="space-y-5 text-[#153c32] tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display">Reports</h1>
          <p className="mt-1 text-sm text-slate-600">Trips that overlap {r.label} · All dates in IST</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {r.start.slice(0, 7) !== today.slice(0, 7) &&
            <Link className="text-sm font-bold hover:underline" href="/admin/reports">This month</Link>}
          <div className={`${panel} flex items-center text-sm font-bold`}>
            <Link className={arrow} href={`?m=${r.prev.slice(0, 7)}`} aria-label="Previous month"><ChevronLeft size={18} /></Link>
            <span className="flex min-w-40 items-center justify-center gap-2"><CalendarDays size={17} />{r.label}</span>
            <Link className={arrow} href={`?m=${r.next.slice(0, 7)}`} aria-label="Next month"><ChevronRight size={18} /></Link>
          </div>
        </div>
      </header>

      {money && <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-5">
        {metrics.map(({ label, value, Icon, tint }) => (
          <div key={label} className={`${label === "Quoted margin" ? "rounded-2xl bg-[#105540] text-white shadow-sm" : panel} p-3 sm:p-5`}>
            <dt className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
              <span className={`grid size-8 shrink-0 place-items-center rounded-xl ${tint}`}><Icon size={17} /></span>{label}
            </dt>
            <dd className="mt-3 text-lg font-bold tracking-tight sm:text-2xl 2xl:text-3xl">{inr(value)}</dd>
          </div>
        ))}
      </dl>}

      <div className={`grid items-start gap-5 ${money ? "xl:grid-cols-[1.55fr_1fr]" : ""}`}>
        <section className={`${panel} p-4 sm:p-6`}>
          <FleetList key={r.start} fleet={fleet} days={r.days} />
        </section>
        {money && <section className={`${panel} flex h-full flex-col p-4 sm:p-6`}>
          <h2 className="text-lg font-bold">Payment collection</h2>
          <p className="text-sm text-slate-600">Across {rows.length} quoted {rows.length === 1 ? "booking" : "bookings"}</p>
          <div className="my-auto grid place-items-center py-5">
            <div className="grid size-36 place-items-center rounded-full" style={{
              background: `conic-gradient(#138164 ${Math.min(100, Math.max(0, percent ?? 0))}%, ${quoted ? "#edc679" : "#edf1ef"} 0)`,
            }}>
              <div className="grid size-28 content-center rounded-full bg-white text-center">
                <strong className="text-2xl">{percent === null ? "—" : `${percent}%`}</strong>
                <span className="text-xs text-slate-600">Collected</span>
              </div>
            </div>
          </div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-2"><dt><span className="mr-2 inline-block size-2.5 rounded-full bg-[#138164]" />Received</dt><dd className="font-bold">{inr(received)}</dd></div>
            <div className="flex justify-between gap-2"><dt><span className="mr-2 inline-block size-2.5 rounded-full bg-[#edc679]" />{quoted >= received ? "Net outstanding" : "Above quote"}</dt><dd className="font-bold">{inr(quoted >= received ? quoted - received : received - quoted)}</dd></div>
          </dl>
        </section>}
      </div>

      {money && <section className={panel}><BookingList key={r.start} rows={rows} /></section>}

      <section className={`${panel} p-4 sm:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Recent sign-ins</h2>
          <Link href="/admin/audit?view=signins" className="flex items-center gap-1 text-sm font-bold hover:underline">View sign-in history <ArrowUpRight size={16} /></Link>
        </div>
        <p className="text-sm text-slate-600">Latest 30 sign-ins in {r.label} (IST)</p>
        <ul className="mt-3 divide-y divide-navy/10">
          {logins.map((event) => {
            const member = event.actorId ? users.get(event.actorId) : undefined;
            return <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div><strong>{member?.name ?? "Staff account"}</strong><p className="text-slate-600">{member?.email}</p></div>
              <span>{fmtDateTime(event.createdAt)}</span>
            </li>;
          })}
          {!logins.length && <li className="py-3 text-sm text-slate-600">No sign-ins this month.</li>}
        </ul>
      </section>
    </div>
  );
}
