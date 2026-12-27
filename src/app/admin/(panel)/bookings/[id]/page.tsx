import { fromPaise } from "@/lib/money";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { STATUS_LABEL, nextStatuses, needsReason, type BookingStatus } from "@/lib/booking-machine";
import { fmtDate, fmtDateTime, istDay } from "@/lib/format";
import { can } from "@/lib/permissions";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { assignAction, releaseAction, saveDispatchAction, transitionAction } from "../../ops-actions";
import { driverAction, expenseAction, paymentAction, quoteAction, voidExpenseAction, voidPaymentAction } from "../../fin-actions";
import { bookingFinance } from "@/server/finance";
const istTime = (date: Date) => new Date(date.getTime() + 330 * 60_000).toISOString().slice(11, 16);
const inr = (n: number | string | { toString(): string }) => `₹${Number(n.toString()).toLocaleString("en-IN")}`;

export const metadata = { title: "Booking", robots: { index: false } };

export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ confirm?: string }> }) {
  const user = await requirePermission("bookings.read");
  const { id } = await params;
  const confirm = (await searchParams).confirm === "1";
  const b = await db().booking.findUnique({ where: { id }, include: { payments: { orderBy: { createdAt: "desc" } }, expenses: { where: nullOrMissing("voidedAt"), orderBy: { createdAt: "desc" } }, enquiry: { include: { customer: true } }, history: { orderBy: { createdAt: "desc" } }, assignments: { where: nullOrMissing("releasedAt"), include: { vehicle: true, driver: true } } } });
  if (!b) notFound();
  const drivers = await db().driver.findMany({ where: { ...nullOrMissing("deletedAt"), active: true }, orderBy: { name: "asc" } });
  const fin = await bookingFinance(b.id); const money = can(user.role, "finance.read"); const finW = can(user.role, "finance.write"); const today = new Date().toISOString().slice(0, 10);
  const vehicles = await db().vehicle.findMany({ where: { ...nullOrMissing("deletedAt"), status: "ACTIVE" }, orderBy: { sort: "asc" } });
  const actors = new Map((await db().adminUser.findMany({ where: { id: { in: b.history.map((h) => h.actorId).filter((x): x is string => !!x) } }, select: { id: true, name: true } })).map((u) => [u.id, u.name]));
  const write = can(user.role, "bookings.write"); const assign = can(user.role, "fleet.assign");
  const active = b.assignments[0]; const e = b.enquiry;
  const sd = e.startDate ? e.startDate.toISOString().slice(0, 10) : ""; const ed = e.endDate ? e.endDate.toISOString().slice(0, 10) : sd;
  const closed = b.status === "CANCELLED" || b.status === "COMPLETED";
  return (
    <div className="max-w-4xl">
      <Link href="/admin/bookings" className="text-sm font-semibold text-emerald">← Bookings</Link>
      <h1 className="mt-2 font-display text-4xl text-navy">{b.ref} <span className="ml-2 align-middle rounded-full bg-emerald/10 px-3 py-1 font-sans text-xs font-bold text-emerald">{STATUS_LABEL[b.status]}</span></h1>
      <p className="text-sm text-navy/60">From enquiry <Link className="font-semibold text-emerald" href={`/admin/enquiries/${e.id}`}>{e.ref}</Link> · {e.customer.name} · trip {fmtDate(e.startDate, true)}{e.endDate ? ` → ${fmtDate(e.endDate, true)}` : ""}</p>

      {confirm && <p role="status" className="mt-4 rounded-xl bg-[#edf5ee] p-3 text-sm text-emerald">Select a vehicle, add the trip dates, and save as Confirmed to add this enquiry to the calendar.</p>}
      <section id="dispatch" className="mt-5 grid scroll-mt-4 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Move forward</h2>
          {nextStatuses(b.status).length === 0 ? <p className="mt-2 text-sm text-navy/60">This booking is closed.</p> : write ? (
            <div className="mt-3 space-y-3">{nextStatuses(b.status).map((to: BookingStatus) => (
              <OpForm key={to} action={transitionAction} hidden={{ id: b.id, to }} submit={`→ ${STATUS_LABEL[to]}`} tone={to === "CANCELLED" ? "danger" : "primary"} className="flex flex-wrap items-start gap-2">
                {needsReason(to) && <input name="reason" required minLength={3} maxLength={500} placeholder="Reason for cancelling" aria-label="Cancellation reason" className={`${fieldCls} !w-60`} />}
              </OpForm>))}</div>) : <p className="mt-2 text-sm text-navy/60">You can view but not change bookings.</p>}
        </div>
        <div className="rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Vehicle &amp; driver</h2>
          {active ? <p className="mt-2 text-sm"><b>{active.vehicle.name}</b>{active.vehicle.registration ? ` (${active.vehicle.registration})` : ""}{active.driver ? ` · driver ${active.driver.name}` : " · no driver yet"}<br />{fmtDateTime(active.startAt)} → {fmtDateTime(active.endAt)} IST</p> : <p className="mt-2 text-sm text-navy/60">No vehicle held yet.</p>}
          {assign && !closed && <OpForm action={assignAction} hidden={{ id: b.id }} submit={active ? "Save assignment" : "Assign vehicle"} className="mt-3 space-y-2">
            <select name="vehicleId" required defaultValue={active?.vehicleId ?? ""} aria-label="Vehicle" className={fieldCls}><option value="" disabled>Choose vehicle</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.name} · {v.seats} seats</option>)}</select>
            <select name="driverId" defaultValue={active?.driverId ?? ""} aria-label="Driver" className={fieldCls}><option value="">No driver yet</option>{drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs">Pickup date<input type="date" name="start" required defaultValue={active ? istDay(active.startAt) : sd} className={fieldCls} /></label>
              <label className="text-xs">Pickup time (IST)<input type="time" name="startTime" defaultValue={active ? istTime(active.startAt) : e.pickupTime ?? ""} className={fieldCls} /></label>
              <label className="text-xs">Return date<input type="date" name="end" required defaultValue={active ? istDay(active.endAt) : ed} className={fieldCls} /></label>
              <label className="text-xs">Return time (IST)<input type="time" name="endTime" defaultValue={active ? istTime(active.endAt) : ""} className={fieldCls} /></label>
            </div>
            <p className="text-xs text-navy/65">Leave return time blank to hold the vehicle through the end of the return date.</p>
            {write && b.status !== "IN_PROGRESS" && <label className="block text-xs">Calendar status<select name="stage" defaultValue={confirm || b.status === "CONFIRMED" || b.status === "ASSIGNED" ? "confirmed" : "pending"} className={fieldCls}><option value="pending">Pending</option><option value="confirmed">Confirmed</option></select></label>}
          </OpForm>}
          {assign && active && !closed && <OpForm action={releaseAction} hidden={{ id: active.id }} submit="Release vehicle" tone="ghost" className="mt-2" />}
          {assign && !closed && can(user.role, "drivers.write") && <details className="mt-4 border-t border-navy/10 pt-3">
            <summary className="cursor-pointer text-sm font-semibold text-emerald">Add a driver</summary>
            <OpForm action={driverAction} hidden={{ id: "", licenceNo: "", licenceExpiry: "" }} submit="Add to picker" className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="text-xs">Driver name<input name="name" required maxLength={100} className={fieldCls} /></label>
              <label className="text-xs">Mobile number<input name="phone" type="tel" required maxLength={20} className={fieldCls} /></label>
            </OpForm>
          </details>}

        </div>
      </section>

      <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5">
        <h2 className="font-display text-2xl">Internal trip details</h2>
        <p className="mt-1 text-sm text-navy/65">Submitted route {e.pickup ?? "—"} → {e.destination ?? "—"} · {e.passengers ?? "—"} passengers</p>
        {write && !closed ? (
          <OpForm action={saveDispatchAction} hidden={{ id: b.id }} submit="Save trip details" className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm">Passenger count<input name="passengers" type="number" min={1} max={200} defaultValue={b.dispatchPassengers ?? e.passengers ?? ""} className={fieldCls} /></label>
            {<label className="text-sm">Planned trip cost (₹)<input name="cost" inputMode="decimal" defaultValue={b.dispatchCostPaise == null ? "" : fromPaise(b.dispatchCostPaise)} className={fieldCls} /></label>}
            <label className="text-sm sm:col-span-2">Passenger details and dispatch notes<textarea name="notes" rows={3} maxLength={1500} defaultValue={b.dispatchNotes ?? ""} className={`${fieldCls} h-auto py-2`} /></label>
          </OpForm>
        ) : <p className="mt-3 whitespace-pre-wrap break-words text-sm">{b.dispatchPassengers ?? e.passengers ?? "—"} passengers{b.dispatchNotes ? ` · ${b.dispatchNotes}` : ""}</p>}
        {(money || write) && (!write || closed) && b.dispatchCostPaise != null && <p className="mt-2 text-sm">Planned trip cost {inr(fromPaise(b.dispatchCostPaise))}</p>}
      </section>

      {money && <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Money</h2>
        <p className="mt-1 text-xs text-navy/60">Payments are recorded by staff when received directly (cash / UPI / bank). There is no online payment on the website.</p>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">{[["Quoted", fin.quoted], ["Received", fin.received], ["Balance", fin.balance], ["Costs", fin.costs]].map(([k, v]) => <div key={String(k)} className="rounded-xl bg-ivory p-3"><dt className="text-xs text-navy/60">{k}</dt><dd className="font-bold">{v == null ? "—" : inr(v as number)}</dd></div>)}</dl>
        {can(user.role, "quotations.write") && b.status !== "CANCELLED" && <OpForm action={quoteAction} hidden={{ id: b.id }} submit="Save quote" className="mt-4 grid gap-2 sm:grid-cols-4"><label className="text-xs">Quoted ₹<input name="quoted" required inputMode="decimal" defaultValue={b.quotedPaise == null ? "" : fromPaise(b.quotedPaise)} className={fieldCls} /></label><label className="text-xs">Advance ₹<input name="advance" inputMode="decimal" defaultValue={b.advancePaise == null ? "" : fromPaise(b.advancePaise)} className={fieldCls} /></label><label className="text-xs sm:col-span-2">Line description<input name="note" maxLength={300} defaultValue={b.quoteNote ?? ""} placeholder="e.g. 12-seater, Thrissur–Munnar, 3 days" className={fieldCls} /></label></OpForm>}
        <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold text-emerald">{b.quotedPaise != null && can(user.role, "quotations.write") && <a href={`/admin/documents/quotation/${b.id}`} target="_blank" rel="noopener">Quotation PDF</a>}{b.quotedPaise != null && <a href={`/admin/documents/invoice/${b.id}`} target="_blank" rel="noopener">Invoice PDF</a>}{active && <a href={`/admin/documents/duty-slip/${b.id}`} target="_blank" rel="noopener">Duty slip PDF</a>}</div>
        <h3 className="mt-5 font-semibold">Payments</h3>
        <ul className="mt-1 divide-y divide-navy/10 text-sm">{b.payments.map((p) => <li key={p.id} className={`flex flex-wrap items-center justify-between gap-2 py-2 ${p.voidedAt ? "text-navy/40 line-through" : ""}`}><span>{inr(fromPaise(p.amountPaise))} · {p.method.replace("_", " ").toLowerCase()} · {fmtDate(p.receivedOn, true)} · {p.receiptNo}{p.reference ? ` · ${p.reference}` : ""}</span><span className="flex items-center gap-3 no-underline">{!p.voidedAt && <a className="font-semibold text-emerald" target="_blank" rel="noopener" href={`/admin/documents/receipt/${p.id}`}>Receipt</a>}{p.voidedAt && <em className="no-underline">void: {p.voidReason}</em>}</span>{finW && !p.voidedAt && <OpForm action={voidPaymentAction} hidden={{ id: p.id }} submit="Void" tone="ghost" className="flex w-full flex-wrap items-center gap-2"><input name="reason" required minLength={3} placeholder="Reason" aria-label="Void reason" className={`${fieldCls} !w-52`} /></OpForm>}</li>)}{b.payments.length === 0 && <li className="py-2 text-navy/50">No payments recorded.</li>}</ul>
        {finW && b.quotedPaise != null && b.status !== "CANCELLED" && <OpForm action={paymentAction} hidden={{ id: b.id }} submit="Record payment" className="mt-3 grid gap-2 sm:grid-cols-5"><label className="text-xs">Amount ₹<input name="amount" required inputMode="decimal" className={fieldCls} /></label><label className="text-xs">Method<select name="method" className={fieldCls}>{["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"].map((m) => <option key={m} value={m}>{m.replace("_", " ").toLowerCase()}</option>)}</select></label><label className="text-xs">Date received<input type="date" name="receivedOn" required max={today} defaultValue={today} className={fieldCls} /></label><label className="text-xs">Reference / UTR<input name="reference" maxLength={80} className={fieldCls} /></label><input type="hidden" name="note" value="" /></OpForm>}
        <h3 className="mt-5 font-semibold">Trip expenses</h3>
        <ul className="mt-1 divide-y divide-navy/10 text-sm">{b.expenses.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span>{x.category} · {inr(fromPaise(x.amountPaise))} · {fmtDate(x.spentOn, true)}</span>{finW && <OpForm action={voidExpenseAction} hidden={{ id: x.id }} submit="Remove" tone="ghost" />}</li>)}{b.expenses.length === 0 && <li className="py-2 text-navy/50">No expenses recorded.</li>}</ul>
        {finW && <OpForm action={expenseAction} hidden={{ bookingId: b.id, vehicleId: active?.vehicleId ?? "", note: "" }} submit="Add expense" className="mt-3 grid gap-2 sm:grid-cols-4"><label className="text-xs">Category<select name="category" className={fieldCls}>{["Fuel", "Toll", "Parking", "Driver allowance", "Permit", "Maintenance", "Other"].map((c) => <option key={c}>{c}</option>)}</select></label><label className="text-xs">Amount ₹<input name="amount" required inputMode="decimal" className={fieldCls} /></label><label className="text-xs">Date<input type="date" name="spentOn" required defaultValue={today} className={fieldCls} /></label></OpForm>}
      </section>}

      <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">History</h2>
        <ol className="mt-2 space-y-2 text-sm">{b.history.map((h) => <li key={h.id} className="border-l-2 border-emerald/30 pl-3"><b>{h.fromStatus ? `${STATUS_LABEL[h.fromStatus]} → ` : ""}{STATUS_LABEL[h.toStatus]}</b>{h.reason ? ` — ${h.reason}` : ""}<span className="block text-xs text-navy/50">{fmtDateTime(h.createdAt)}{h.actorId ? ` · ${actors.get(h.actorId) ?? "staff"}` : ""}</span></li>)}</ol></section>
    </div>
  );
}
