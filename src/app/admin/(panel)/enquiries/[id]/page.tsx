import { assignmentHref } from "@/lib/admin-assignment-route";
import { assignmentComplete, scheduledBookingStatuses } from "@/lib/admin-booking-stage";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft, ArrowRight, BusFront, CalendarCheck, CircleCheck, Clock3, FileText, Info, Mail, Map, MessageCircle, Phone, UserRound, X } from "lucide-react";
import styles from "@/components/admin/record-detail.module.css";
import { notFound } from "next/navigation";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { fmtDate, fmtDateTime, maskPhone } from "@/lib/format";
import { can } from "@/lib/permissions";
import { whatsappLink } from "@/lib/whatsapp";
import { EnquiryNote } from "@/components/admin/enquiry-note";
import { BookingStage } from "@/components/admin/booking-stage";

import { OpForm } from "@/components/admin/op-form";
import { convertAction, enquiryNoteAction } from "../../ops-actions";

export const metadata = { title: "Enquiry", robots: { index: false } };

function CardHeading({ Icon, title }: { Icon: LucideIcon; title: string }) {
  return <h2 className={`font-display ${styles.cardHeading}`}><span><Icon size={22} aria-hidden /></span><strong>{title}</strong></h2>;
}

export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("enquiries.read");
  const { id } = await params;
  const e = await db().enquiry.findFirst({ where: { id, ...nullOrMissing("deletedAt") }, include: { customer: true, booking: { include: { assignments: { where: nullOrMissing("releasedAt"), select: { driverId: true, driverName: true, startAt: true, endAt: true } } } }, notes: { orderBy: { createdAt: "desc" } }, itinerary: { include: { stops: { orderBy: { position: "asc" } } } } } });
  if (!e) notFound();
  const contact = can(user.role, "customers.contact"); const write = can(user.role, "enquiries.write");
  const stageEditable = can(user.role, "bookings.write") && e.status !== "LOST";
  const stageLabel = e.status === "LOST" || e.booking?.status === "CANCELLED" ? "Closed"
    : scheduledBookingStatuses.some((status) => status === e.booking?.status) ? "Confirmed" : "Pending";
  const rows: [string, string | number | null | undefined][] = [
    ["Type", e.kind], ["Package", e.packageSlug], ["Vehicle", e.vehicleSlug], ["Pickup", e.pickup], ["Destination", e.destination],
    ["Start", e.startDate ? fmtDate(e.startDate, true) : null], ["End", e.endDate ? fmtDate(e.endDate, true) : null], ["Pickup time", e.pickupTime], ["Passengers", e.passengers], ["Trip type", e.tripType],
    ["Event", e.eventCategory], ["Event location", e.eventLocation], ["Guests", e.guests], ["Budget", e.budgetRange], ["Transport add-ons", e.transportAddOns.join(", ") || null],
    ["Indicative estimate shown to customer", e.estimateTotal ? `₹${Number(e.estimateTotal).toLocaleString("en-IN")} (indicative only)` : null], ["Source", e.source],
  ];
  const StageIcon = stageLabel === "Confirmed" ? CircleCheck : stageLabel === "Closed" ? X : Clock3;
  return (
    <div className={styles.page} data-itinerary={!!e.itinerary}>
      <header className={styles.header}>
        <Link href="/admin/enquiries" className={styles.back}><ArrowLeft size={18} aria-hidden /> Enquiries</Link>
        <div className={styles.title}>
          <h1 className="font-display">{e.ref}</h1>
          <span className={styles.status} data-stage={stageLabel}><StageIcon size={16} aria-hidden />{stageLabel}</span>
        </div>
        <p className="text-sm text-navy/70">Received {fmtDateTime(e.createdAt)}</p>
      </header>

      <div className={styles.grid}>
        <section className={`${styles.card} ${styles.scenic}`}>
          <CardHeading Icon={UserRound} title="Customer" />
          <p className="mt-4 text-lg font-semibold">{e.customer.name}</p>
          <div className={styles.contact}>
            {contact ? <a href={`tel:${e.customer.phone}`}><Phone size={17} aria-hidden />{e.customer.phone}</a> : <span><Phone size={17} aria-hidden />{maskPhone(e.customer.phone)}</span>}
            {contact && e.customer.email && <a href={`mailto:${e.customer.email}`}><Mail size={17} aria-hidden />{e.customer.email}</a>}
          </div>
          {contact && <a className={styles.whatsapp} target="_blank" rel="noopener noreferrer" href={whatsappLink(e.customer.phone, `Hello ${e.customer.name}, this is Happiness Projects about your enquiry ${e.ref}.`)}><MessageCircle size={18} aria-hidden /> Reply on WhatsApp <ArrowRight size={16} aria-hidden /></a>}
        </section>
        <section className={`${styles.card} ${styles.scenic}`}>
          <BusFront className={styles.coach} aria-hidden />
          <CardHeading Icon={Info} title="Details" />
          <dl className={styles.details}>{rows.filter(([, value]) => value != null && value !== "").map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}</dl>
          {e.message && <p className={styles.message}>{e.message}</p>}
        </section>
        <section className={styles.card}>
          <CardHeading Icon={CalendarCheck} title="Booking status" />
          <div className={styles.booking}>
            <BookingStage origin="enquiries" id={e.booking?.id ?? e.id} target={e.booking ? "booking" : "enquiry"} status={e.status === "LOST" ? "CANCELLED" : e.booking?.status} editable={stageEditable}
              complete={!!e.booking && assignmentComplete(e.booking, e.passengers)} bookingHref={e.booking && can(user.role, "bookings.read") ? assignmentHref(e.booking.id, "enquiries") : undefined} />
            {!e.booking && stageEditable && <OpForm action={convertAction} hidden={{ id: e.id }} submit="Prepare booking" tone="ghost" />}
          </div>
        </section>
        {write && <section className={styles.card}>
          <CardHeading Icon={FileText} title="Internal notes" />
          <div className={styles.notes}>
            {e.notes.length ? <ul className={styles.noteList}>{e.notes.map((note) => (
              <EnquiryNote key={note.id} enquiryId={e.id} noteId={note.id} body={note.body} date={fmtDateTime(note.createdAt)} />
            ))}</ul> : <p className="text-sm text-navy/70">No notes yet.</p>}
            <OpForm action={enquiryNoteAction} hidden={{ id: e.id }} submit="Add note" resetOnSuccess className={styles.noteComposer}>
              <textarea name="body" required maxLength={2000} rows={1} aria-label="Note" placeholder="Add a private note…" className="rounded-lg border border-navy/15 bg-white px-3 py-2 text-sm" />
            </OpForm>
          </div>
        </section>}
        {e.itinerary && <section className={`${styles.card} ${styles.itinerary}`}>
          <CardHeading Icon={Map} title="Custom itinerary" />
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">{e.itinerary.stops.map((stop) => <li key={stop.id}><b>{stop.place}</b> · {stop.nights} night{stop.nights === 1 ? "" : "s"}{stop.notes ? ` · ${stop.notes}` : ""}</li>)}</ol>
        </section>}
      </div>
    </div>
  );
}
