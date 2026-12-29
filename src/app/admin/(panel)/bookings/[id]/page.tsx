import { assignmentOrigin } from "@/lib/admin-assignment-route";
import { fromPaise } from "@/lib/money";
import Link from "next/link";
import { ArrowLeft, CalendarCheck, CarFront, ClipboardList, CreditCard, Download, FileText, Plane, Wallet } from "lucide-react";
import styles from "@/components/admin/record-detail.module.css";
import { notFound } from "next/navigation";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { STATUS_LABEL, nextStatuses, needsReason, type BookingStatus } from "@/lib/booking-machine";
import { fmtDate, fmtDateTime, istDay } from "@/lib/format";
import { can } from "@/lib/permissions";
import { OpForm } from "@/components/admin/op-form";
import { assignAction, releaseAction, saveDispatchAction, transitionAction } from "../../ops-actions";
import { expenseAction, paymentAction, quoteAction, voidExpenseAction, voidPaymentAction } from "../../fin-actions";
import { bookingFinance } from "@/server/finance";
const fieldCls = "h-10 w-full rounded-lg border border-navy/15 bg-white px-3 text-sm text-navy";
const istTime = (date: Date) => new Date(date.getTime() + 330 * 60_000).toISOString().slice(11, 16);
const inr = (n: number | string | { toString(): string }) => `₹${Number(n.toString()).toLocaleString("en-IN")}`;

export const metadata = { title: "Booking", robots: { index: false } };

export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ confirm?: string; from?: string }> }) {
  const user = await requirePermission("bookings.read");
  const { id } = await params;
  const query = await searchParams;
  const confirm = query.confirm === "1";
  const origin = assignmentOrigin(query.from);
  const money = can(user.role, "finance.read");
  const finW = can(user.role, "finance.write");
  const write = can(user.role, "bookings.write");
  const assign = can(user.role, "fleet.assign");
  const [b, fin, vehicles] = await Promise.all([
    db().booking.findUnique({
      where: { id },
      include: {
        payments: money ? { orderBy: { createdAt: "desc" } } : false,
        expenses: money ? { where: nullOrMissing("voidedAt"), orderBy: { createdAt: "desc" } } : false,
        enquiry: { include: { customer: true } },
        assignments: { where: nullOrMissing("releasedAt"), include: { vehicle: true, driver: true } },
      },
    }),
    money ? bookingFinance(id) : null,
    assign ? db().vehicle.findMany({
      where: { ...nullOrMissing("deletedAt"), status: "ACTIVE" }, orderBy: { sort: "asc" },
      select: { id: true, name: true, seats: true },
    }) : [],
  ]);
  if (!b) notFound();
  const today = istDay(new Date());
  const active = b.assignments[0]; const e = b.enquiry;
  const sd = e.startDate ? e.startDate.toISOString().slice(0, 10) : ""; const ed = e.endDate ? e.endDate.toISOString().slice(0, 10) : sd;
  const bookingActions = write ? nextStatuses(b.status) : [];
  const closed = b.status === "CANCELLED" || b.status === "COMPLETED";
  return (
    <div className={styles.assignmentPage}>
      <header id="dispatch" className={styles.dispatchHeader}>
        <Link href={origin.href} className={styles.back}><ArrowLeft size={17} aria-hidden /> {origin.label}</Link>
        <div className={styles.dispatchIdentity}>
          <h1 className="font-display">{b.ref}</h1>
          <Link href={`/admin/enquiries/${e.id}`}>{e.customer.name}</Link>
        </div>
        <span className={styles.status} data-stage={closed ? "Closed" : ["CONFIRMED", "ASSIGNED", "IN_PROGRESS"].includes(b.status) ? "Confirmed" : "Pending"}>{STATUS_LABEL[b.status]}</span>
      </header>
      {confirm && <p role="status" className="mt-3 rounded-xl bg-[#edf5ee] px-4 py-2 text-sm text-emerald">Choose a vehicle and trip dates, then save with Calendar status set to Confirmed.</p>}
      <div className={styles.assignmentGrid}>
        <div className={styles.card}><h2 className={`font-display ${styles.cardHeading}`}><span><CarFront size={22} aria-hidden /></span><strong>Trip assignment</strong></h2>
          {active ? <p className={`${styles.assignmentSummary} ${styles.dispatchSummary}`}><Plane size={20} aria-hidden /><span><b>{active.vehicle.name}</b>{active.vehicle.registration ? ` (${active.vehicle.registration})` : ""}{(active.driverName ?? active.driver?.name) ? ` · ${active.driverName ?? active.driver?.name}` : " · no driver yet"}<br />{fmtDateTime(active.startAt)} → {fmtDateTime(active.endAt)} IST</span></p> : <p className="mt-2 text-sm text-navy/60">No vehicle assigned.</p>}
          {assign && !closed && <OpForm dimAfterSave action={assignAction} hidden={{ id: b.id }} submit={active ? "Save assignment" : "Assign vehicle"} className={styles.assignmentForm}>
            <div className={styles.assignmentDates}>
            <label className="text-sm">Vehicle<select name="vehicleId" required defaultValue={active?.vehicleId ?? ""} aria-label="Vehicle" className={fieldCls}><option value="" disabled>Select a vehicle</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.name} · {v.seats} seats</option>)}</select></label>
            <label className="text-sm">Driver name<input name="driverName" maxLength={100} defaultValue={active?.driverName ?? active?.driver?.name ?? ""} placeholder="Type driver name" className={fieldCls} /></label>
            </div>
            <div className={styles.assignmentDates}>
              <label className="text-sm">Pickup date<input type="date" name="start" required defaultValue={active ? istDay(active.startAt) : sd} className={fieldCls} /></label>
              <label className="text-sm">Pickup time<input type="time" name="startTime" defaultValue={active ? istTime(active.startAt) : e.pickupTime ?? ""} className={fieldCls} /></label>
              <label className="text-sm">Return date<input type="date" name="end" required defaultValue={active ? istDay(active.endAt) : ed} className={fieldCls} /></label>
              <label className="text-sm">Return time<input type="time" name="endTime" defaultValue={active ? istTime(active.endAt) : ""} className={fieldCls} /></label>
            </div>
            <p className="text-xs text-navy/65">Times are in IST. Leave return time blank to reserve the vehicle through the end of that day.</p>
            {write && b.status !== "IN_PROGRESS" && <label className="text-sm">Calendar status<select name="stage" defaultValue={confirm || b.status === "CONFIRMED" || b.status === "ASSIGNED" ? "confirmed" : "pending"} className={fieldCls}><option value="pending">Pending</option><option value="confirmed">Confirmed</option></select></label>}
          </OpForm>}
          {assign && active && !closed && <details className="mt-2"><summary className="cursor-pointer text-sm text-red-800">Remove assignment</summary><OpForm action={releaseAction} hidden={{ id: active.id }} submit="Release vehicle" tone="danger" className="mt-2" /></details>}

        </div>
        <div className={styles.dispatchSide}>
      {bookingActions.length > 0 && (
        <section className={styles.card}><h2 className={`font-display ${styles.cardHeading}`}><span><CalendarCheck size={22} aria-hidden /></span><strong>Booking actions</strong></h2>
          <div className={styles.dispatchActions}>{bookingActions.map((to: BookingStatus) => (
              <OpForm key={to} action={transitionAction} hidden={{ id: b.id, to }} submit={to === "CANCELLED" ? "Cancel booking" : `Mark as ${STATUS_LABEL[to].toLowerCase()}`} tone={to === "CANCELLED" ? "danger" : "primary"} className={styles.dispatchAction}>
                {needsReason(to) && <input name="reason" required minLength={3} maxLength={500} placeholder="Reason for cancelling" aria-label="Cancellation reason" className={fieldCls} />}
              </OpForm>))}</div>
        </section>
      )}

      {fin && <section className={styles.card}><h2 className={`font-display ${styles.cardHeading}`}><span><Wallet size={22} aria-hidden /></span><strong>Finance</strong></h2>
        <dl className={styles.financeTotals}>{[["Quoted", fin.quoted], ["Received", fin.received], ["Balance", fin.balance], ["Costs", fin.costs]].map(([k, v]) => <div key={String(k)} className={styles.financeTotal}><dt className="text-xs text-navy/60">{k}</dt><dd className="font-bold">{v == null ? "—" : inr(v as number)}</dd></div>)}</dl>
        {can(user.role, "quotations.write") && b.status !== "CANCELLED" && <OpForm dimAfterSave action={quoteAction} hidden={{ id: b.id }} submit={b.quotedPaise == null ? "Save quote" : "Update quote"} className={`${styles.financeForm} ${styles.quoteForm}`}><label className="text-xs">Quoted ₹<input name="quoted" required inputMode="decimal" defaultValue={b.quotedPaise == null ? "" : fromPaise(b.quotedPaise)} className={fieldCls} /></label><label className="text-xs">Advance ₹<input name="advance" inputMode="decimal" defaultValue={b.advancePaise == null ? "" : fromPaise(b.advancePaise)} className={fieldCls} /></label><label className="text-xs">Line description<input name="note" maxLength={300} defaultValue={b.quoteNote ?? ""} placeholder="e.g. 12-seater, Thrissur–Munnar, 3 days" className={fieldCls} /></label></OpForm>}
        <div className={styles.documentLinks}>{b.quotedPaise != null && can(user.role, "quotations.write") && <a href={`/admin/documents/quotation/${b.id}`} target="_blank" rel="noopener"><FileText size={15} aria-hidden /> Quotation PDF</a>}{b.quotedPaise != null && <a href={`/admin/documents/invoice/${b.id}`} target="_blank" rel="noopener"><FileText size={15} aria-hidden /> Invoice PDF</a>}{active && <a href={`/admin/documents/duty-slip/${b.id}`} target="_blank" rel="noopener"><FileText size={15} aria-hidden /> Duty slip PDF</a>}</div>
      </section>}
        </div>
      </div>
      <div className={styles.dispatchExtras}>
      {money && <section className={`${styles.card} ${styles.paymentCard}`}>
        <h2 className={`font-display ${styles.cardHeading}`}><span><CreditCard size={22} aria-hidden /></span><strong>Payments</strong></h2>
        <ul className="mt-1 divide-y divide-navy/10 text-sm">{b.payments.map((p) => <li key={p.id} className={`flex flex-wrap items-center justify-between gap-2 py-2 ${p.voidedAt ? "text-navy/40 line-through" : ""}`}><span>{inr(fromPaise(p.amountPaise))} · {p.method.replace("_", " ").toLowerCase()} · {fmtDate(p.receivedOn, true)} · {p.receiptNo}{p.reference ? ` · ${p.reference}` : ""}</span><span className="flex items-center gap-3 no-underline">{!p.voidedAt && <a className={styles.receiptLink} target="_blank" rel="noopener" href={`/admin/documents/receipt/${p.id}`}>Receipt <Download size={15} aria-hidden /></a>}{p.voidedAt && <em className="no-underline">void: {p.voidReason}</em>}</span>{finW && !p.voidedAt && <OpForm action={voidPaymentAction} hidden={{ id: p.id }} submit="Void payment" tone="ghost" className="flex w-full flex-wrap items-center gap-2"><input name="reason" required minLength={3} placeholder="Reason for voiding" aria-label="Void reason" className={`${fieldCls} !max-w-60`} /></OpForm>}</li>)}{b.payments.length === 0 && <li className="py-2 text-navy/50">No payments recorded.</li>}</ul>
        {finW && b.quotedPaise != null && b.status !== "CANCELLED" && <OpForm dimAfterSave action={paymentAction} hidden={{ id: b.id }} submit="Record payment" resetOnSuccess className={styles.financeForm}><label className="text-xs">Amount ₹<input name="amount" required inputMode="decimal" className={fieldCls} /></label><label className="text-xs">Method<select name="method" className={fieldCls}>{["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"].map((m) => <option key={m} value={m}>{m.replace("_", " ").toLowerCase()}</option>)}</select></label><label className="text-xs">Date received<input type="date" name="receivedOn" required max={today} defaultValue={today} className={fieldCls} /></label><label className="text-xs">Reference / UTR<input name="reference" maxLength={80} className={fieldCls} /></label><input type="hidden" name="note" value="" /></OpForm>}
      </section>}
      <details className={`${styles.card} ${styles.assignmentDisclosure}`}>
        <summary>
        <h2 className={`font-display ${styles.cardHeading}`}><span><ClipboardList size={22} aria-hidden /></span><strong>Passengers &amp; cost</strong></h2></summary>
        <p className={styles.assignmentSummary}>{[e.pickup, e.destination].filter(Boolean).join(" → ") || "Route pending"}</p>
        {write && !closed ? (
          <OpForm dimAfterSave action={saveDispatchAction} hidden={{ id: b.id }} submit="Save passengers & cost" className={styles.tripForm}>
            <label className="text-sm">Passenger count<input name="passengers" type="number" min={1} max={200} defaultValue={b.dispatchPassengers ?? e.passengers ?? ""} className={fieldCls} /></label>
            {<label className="text-sm">Planned cost (₹)<input name="cost" inputMode="decimal" defaultValue={b.dispatchCostPaise == null ? "0" : fromPaise(b.dispatchCostPaise)} className={fieldCls} /></label>}
            <label className="text-sm sm:col-span-2">Trip notes<textarea name="notes" rows={3} maxLength={1500} defaultValue={b.dispatchNotes ?? ""} className={`${fieldCls} h-auto py-2`} /></label>
          </OpForm>
        ) : <p className="mt-3 whitespace-pre-wrap break-words text-sm">{b.dispatchPassengers ?? e.passengers ?? "—"} passengers{b.dispatchNotes ? ` · ${b.dispatchNotes}` : ""}</p>}
        {(money || write) && (!write || closed) && b.dispatchCostPaise != null && <p className="mt-2 text-sm">Planned trip cost {inr(fromPaise(b.dispatchCostPaise))}</p>}
      </details>
      {money && <details className={`${styles.card} ${styles.assignmentDisclosure}`}>
        <summary><h2 className={`font-display ${styles.cardHeading}`}><span><Wallet size={22} aria-hidden /></span><strong>Trip expenses</strong></h2></summary>
        <ul className="mt-1 divide-y divide-navy/10 text-sm">{b.expenses.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span>{x.category} · {inr(fromPaise(x.amountPaise))} · {fmtDate(x.spentOn, true)}</span>{finW && <OpForm action={voidExpenseAction} hidden={{ id: x.id }} submit="Delete expense" tone="ghost" />}</li>)}{b.expenses.length === 0 && <li className="py-2 text-navy/50">No expenses recorded.</li>}</ul>
        {finW && <OpForm dimAfterSave action={expenseAction} hidden={{ bookingId: b.id, vehicleId: active?.vehicleId ?? "", note: "" }} submit="Add expense" resetOnSuccess className={styles.financeForm}><label className="text-xs">Category<select name="category" className={fieldCls}>{["Fuel", "Toll", "Parking", "Driver allowance", "Permit", "Maintenance", "Other"].map((c) => <option key={c}>{c}</option>)}</select></label><label className="text-xs">Amount ₹<input name="amount" required inputMode="decimal" className={fieldCls} /></label><label className="text-xs">Date<input type="date" name="spentOn" required defaultValue={today} className={fieldCls} /></label></OpForm>}
      </details>}
      </div>
    </div>
  );
}
