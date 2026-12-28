import { fromPaise } from "@/lib/money";
import Link from "next/link";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { calendarRange, overlapDays, validDay } from "@/lib/calendar";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { scheduledBookingStatuses } from "@/lib/admin-booking-stage";

export const metadata = { title: "Reports", robots: { index: false } };
const inr = (n: bigint) => `₹${Math.round(fromPaise(n)).toLocaleString("en-IN")}`;

export default async function Reports({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const user = await requirePermission("reports.read"); const sp = await searchParams;
  const m = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m! : new Date().toISOString().slice(0, 7);
  const r = calendarRange("month", validDay(`${m}-01`) ? `${m}-01` : new Date().toISOString().slice(0, 10));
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
  const util = vehicles.map((v) => { const used = v.assignments.reduce((a, x) => a + overlapDays(x.startAt, x.endAt, r.start, r.days), 0); return { v, used: Math.min(used, r.days), pct: Math.round((Math.min(used, r.days) / r.days) * 100) }; });
  const rows = bookings.map((b) => { const quoted = b.quotedPaise ?? 0n, received = b.payments.reduce((a, p) => a + p.amountPaise, 0n), costs = b.expenses.reduce((a, x) => a + x.amountPaise, 0n); return { b, quoted, received, costs, margin: quoted - costs }; });
  const tot = rows.reduce((a, x) => ({ quoted: a.quoted + x.quoted, received: a.received + x.received, costs: a.costs + x.costs }), { quoted: 0n, received: 0n, costs: 0n });
  const [year, month] = r.start.split("-").map(Number);
  const shift = (n: number) => new Date(Date.UTC(year, month - 1 + n, 1)).toISOString().slice(0, 7);
  return (<div className="max-w-5xl"><h1 className="font-display text-4xl text-navy">Reports</h1>
    <p className="text-sm text-navy/60">Review fleet use and booking margins for trips that overlap this month. Figures reflect recorded bookings and costs.</p>
    <div className="mt-4 flex items-center gap-3 text-sm font-semibold"><Link href={`?m=${shift(-1)}`} className="btn-ghost !h-9 !px-3" aria-label="Previous month">←</Link><span className="min-w-36 text-center text-base">{r.label}</span><Link href={`?m=${shift(1)}`} className="btn-ghost !h-9 !px-3" aria-label="Next month">→</Link></div>
    <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Vehicle utilisation</h2>
      <ul className="mt-3 space-y-2">{util.map(({ v, used, pct }) => <li key={v.id} className="text-sm"><div className="flex justify-between"><span className="font-semibold">{v.name}</span><span className="text-navy/60">{used} of {r.days} days · {pct}%</span></div><div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ivory" role="img" aria-label={`${v.name} ${pct}% utilised`}><div className="h-full rounded-full bg-emerald" style={{ width: `${pct}%` }} /></div></li>)}</ul></section>
    {money && <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Booking profitability</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{[["Quoted", tot.quoted], ["Received", tot.received], ["Trip costs", tot.costs], ["Margin (quoted − costs)", tot.quoted - tot.costs]].map(([k, v]) => <div key={String(k)} className="rounded-xl bg-ivory p-3"><p className="text-lg font-bold text-emerald">{inr(v as bigint)}</p><p className="text-xs text-navy/60">{k}</p></div>)}</div>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="text-xs uppercase text-navy/60"><tr><th className="p-2">Booking</th><th className="p-2">Trip</th><th className="p-2 text-right">Quoted</th><th className="p-2 text-right">Received</th><th className="p-2 text-right">Costs</th><th className="p-2 text-right">Margin</th></tr></thead>
        <tbody className="divide-y divide-navy/10">{rows.map(({ b, quoted, received, costs, margin }) => <tr key={b.id}><td className="p-2 font-semibold"><Link className="text-emerald hover:underline" href={`/admin/bookings/${b.id}`}>{b.ref}</Link></td><td className="p-2">{fmtDate(b.assignments[0]?.startAt)}</td><td className="p-2 text-right">{inr(quoted)}</td><td className="p-2 text-right">{inr(received)}</td><td className="p-2 text-right">{inr(costs)}</td><td className={`p-2 text-right font-semibold ${margin < 0n ? "text-coral-600" : ""}`}>{inr(margin)}</td></tr>)}
          {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-navy/60">No quoted bookings with a vehicle on the road this month.</td></tr>}</tbody></table></div></section>}
    <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-2xl">Recent sign-ins</h2><Link href="/admin/audit?view=signins" className="text-sm font-semibold text-emerald">View sign-in history →</Link></div><p className="text-sm text-navy/65">Up to 30 sign-ins this month, shown in IST.</p>
      <ul className="mt-2 divide-y divide-navy/10">
        {logins.map((event) => { const member = event.actorId ? users.get(event.actorId) : undefined;
          return <li key={event.id} className="flex flex-wrap justify-between gap-2 py-2.5 text-sm"><span className="break-all">{member ? `${member.name} · ${member.email}` : "Staff account"}</span><span className="text-navy/65">{fmtDateTime(event.createdAt)}</span></li>;
        })}
        {!logins.length && <li className="py-2 text-sm text-navy/65">No sign-ins this month.</li>}
      </ul>
    </section>
  </div>);
}
