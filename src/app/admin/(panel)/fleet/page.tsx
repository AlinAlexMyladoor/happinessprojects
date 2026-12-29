import { assignmentHref } from "@/lib/admin-assignment-route";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { CalendarCheck, CalendarDays, CarFront, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { fmtDateTime, istDay } from "@/lib/format";
import { addDays, calendarRange, validDay, type CalView } from "@/lib/calendar";
import { can } from "@/lib/permissions";
import { OpForm } from "@/components/admin/op-form";
import { createCalendarTripAction } from "../ops-actions";

export const metadata = { title: "Fleet & calendar", robots: { index: false } };
import { scheduledBookingStatuses } from "@/lib/admin-booking-stage";

import styles from "@/components/admin/schedule.module.css";

const fieldCls = "h-10 w-full rounded-lg border border-navy/15 bg-white px-3 text-sm text-navy";
const views: CalView[] = ["month", "week", "day", "agenda"];
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const midnight = (date: string) => new Date(`${date}T00:00:00+05:30`);
const clock = (instant: Date) => new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(instant);

export default async function Fleet({ searchParams }: { searchParams: Promise<{ view?: string; d?: string; m?: string; vehicle?: string }> }) {
  const user = await requirePermission("fleet.read");
  const sp = await searchParams;
  const today = istDay(new Date());
  const view = views.find((key) => key === sp.view) ?? "month";
  const monthAnchor = sp.m ? `${sp.m}-01` : undefined;
  const anchor = (validDay(sp.d) && sp.d) || (validDay(monthAnchor) && monthAnchor) || today;
  const range = calendarRange(view, anchor);
  const lead = view === "month" ? (new Date(`${range.start}T00:00:00Z`).getUTCDay() + 6) % 7 : 0;
  const gridStart = addDays(range.start, -lead);
  const gridDays = view === "month" ? Math.ceil((lead + range.days) / 7) * 7 : range.days;
  const vehicles = await db().vehicle.findMany({
    where: nullOrMissing("deletedAt"),
    orderBy: { sort: "asc" },
    select: { id: true, name: true, seats: true, status: true },
  });
  const selected = vehicles.find((vehicle) => vehicle.id === sp.vehicle);
  const assignments = await db().vehicleAssignment.findMany({
    where: {
      ...nullOrMissing("releasedAt"),
      booking: { status: { in: [...scheduledBookingStatuses] } },
      vehicleId: selected ? selected.id : { in: vehicles.map(({ id }) => id) },
      startAt: { lt: midnight(addDays(gridStart, gridDays)) },
      endAt: { gt: midnight(gridStart) },
    },
    include: { vehicle: { select: { name: true } }, driver: { select: { name: true } }, booking: { select: { id: true, ref: true } } },
    orderBy: { startAt: "asc" },
  });
  const canAdd = can(user.role, "bookings.write") && can(user.role, "fleet.assign");
  const drivers = canAdd ? await db().driver.findMany({ where: { ...nullOrMissing("deletedAt"), active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }) : [];
  const canOpenBookings = can(user.role, "bookings.read");
  const href = (nextView: CalView, date: string) => `/admin/fleet?${new URLSearchParams({ view: nextView, d: date, ...(selected ? { vehicle: selected.id } : {}) })}`;
  const days = Array.from({ length: gridDays }, (_, i) => addDays(gridStart, i));
  const actionClass = "grid h-9 w-9 place-items-center rounded-lg border border-navy/15 text-emerald hover:bg-ivory";
  const bookingHref = (id: string) => assignmentHref(id, "fleet");

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.heading}><span><CarFront size={24} aria-hidden /></span><div><h1 className="font-display">Fleet &amp; calendar</h1><p>Schedule vehicles and drivers. All times are in IST.</p></div></div>
        {canOpenBookings && <Link href="/admin/bookings" className={styles.outline}><CalendarCheck size={16} aria-hidden /> Open bookings</Link>}
      </header>

      {canAdd && <details className={`${styles.card} ${styles.entry}`}>
        <summary><ChevronDown size={17} aria-hidden /> Add calendar entry</summary>
        <p className="mt-2 text-sm text-navy/65">Choose a vehicle and dates. Confirmed trips appear on the calendar. Pending trips stay in Bookings and hold their assigned slot.</p>
        <OpForm action={createCalendarTripAction} hidden={{ key: randomUUID() }} submit="Save trip" className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-sm">Passenger name<input name="name" required maxLength={100} className={fieldCls} /></label>
          <label className="text-sm">Contact number<input name="phone" type="tel" required maxLength={25} className={fieldCls} /></label>
          <label className="text-sm">Passenger count<input name="passengers" type="number" required min={1} max={200} className={fieldCls} /></label>
          <label className="text-sm">Planned cost (₹)<input name="cost" inputMode="decimal" className={fieldCls} /></label>
          <label className="text-sm">Pickup location<input name="pickup" required maxLength={120} className={fieldCls} /></label>
          <label className="text-sm">Destination<input name="destination" required maxLength={120} className={fieldCls} /></label>
          <label className="text-sm">Vehicle<select name="vehicleId" aria-label="Assigned vehicle" required defaultValue={selected?.status === "ACTIVE" ? selected.id : ""} className={fieldCls}>
            <option value="" disabled>Choose vehicle</option>{vehicles.filter(({ status }) => status === "ACTIVE").map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.name} · {vehicle.seats} seats</option>)}
          </select></label>
          <label className="text-sm">Driver<select name="driverId" aria-label="Driver" className={fieldCls}><option value="">Assign later</option>{drivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.name}</option>)}</select></label>
          <label className="text-sm">Pickup date<input name="start" type="date" required defaultValue={anchor} className={fieldCls} /></label>
          <label className="text-sm">Pickup time (IST)<input name="startTime" type="time" required className={fieldCls} /></label>
          <label className="text-sm">Return date<input name="end" type="date" required defaultValue={anchor} className={fieldCls} /></label>
          <label className="text-sm">Return time (IST)<input name="endTime" type="time" required className={fieldCls} /></label>
          <label className="text-sm">Status<select name="stage" defaultValue="pending" className={fieldCls}><option value="pending">Pending</option><option value="confirmed">Confirmed</option></select></label>
          <label className="text-sm sm:col-span-2 xl:col-span-3">Passenger details and notes<textarea name="notes" maxLength={1500} rows={2} className={`${fieldCls} h-auto py-2`} /></label>
        </OpForm>
      </details>}

      <section aria-label="Dispatch calendar" className={`${styles.card} ${styles.calendar}`}>
        <div className={styles.toolbar}>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={href(view, today)} className="rounded-lg border border-navy/15 px-3 py-2 text-sm font-semibold text-emerald hover:bg-ivory">Today</Link>
            <Link href={href(view, range.prev)} className={actionClass} aria-label="Previous period"><ChevronLeft className="h-4 w-4" aria-hidden /></Link>
            <Link href={href(view, range.next)} className={actionClass} aria-label="Next period"><ChevronRight className="h-4 w-4" aria-hidden /></Link>
            <h2 className="font-display text-2xl sm:ml-2">{range.label}</h2>
          </div>
          <div className={styles.segments}>
            {views.map((item) => (
              <Link key={item} href={href(item, anchor)} aria-current={item === view ? "page" : undefined} className="capitalize">{item}</Link>
            ))}
          </div>
        </div>
        <form action="/admin/fleet" className="flex flex-wrap items-center gap-2 border-b border-navy/10 px-3 py-2.5 sm:px-4">
          <input type="hidden" name="view" value={view} /><input type="hidden" name="d" value={anchor} />
          <label className="text-sm font-semibold" htmlFor="calendar-vehicle">Vehicle</label>
          <select id="calendar-vehicle" name="vehicle" defaultValue={selected?.id ?? ""} className="max-w-full rounded-lg border border-navy/15 bg-white p-1.5 text-sm">
            <option value="">All vehicles</option>{vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.name}</option>)}
          </select>
          <button className="rounded-lg border border-navy/15 px-3 py-1.5 text-xs font-semibold text-emerald hover:bg-ivory">Filter</button>
        </form>
        {view === "month" || view === "week" ? (
          <div className={styles.monthGrid}>
            <div className={styles.weekdays}>
              {weekdays.map((name) => <span key={name} className="py-2.5">{name}</span>)}
            </div>
            <div className={styles.days}>
              {days.map((date) => {
                const events = assignments.filter((item) => item.startAt < midnight(addDays(date, 1)) && item.endAt > midnight(date));
                const outside = view === "month" && date.slice(0, 7) !== range.start.slice(0, 7);
                return (
                  <div key={date} className={`min-w-0 border-b border-r border-navy/10 p-1 sm:p-2 ${view === "week" ? "min-h-40" : "min-h-[5.5rem]"} ${outside ? "bg-[#f6f7f3]" : ""}`}>
                    <Link aria-label={date} aria-current={date === today ? "date" : undefined} href={href("day", date)} className={`mb-1 grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${date === today ? "bg-[#0a4831] text-white" : outside ? "text-navy/50 hover:bg-ivory" : "hover:bg-ivory"}`}>{Number(date.slice(-2))}</Link>
                    <div className="space-y-1">
                      {events.slice(0, 3).map((event) => {
                        const title = `${event.booking.ref} · ${event.vehicle.name}${(event.driverName ?? event.driver?.name) ? ` · ${event.driverName ?? event.driver?.name}` : ""}`;
                        const content = <><CarFront size={13} className="mr-1 hidden sm:inline" aria-hidden /><span className="hidden sm:inline">{istDay(event.startAt) === date ? clock(event.startAt) + " · " : ""}</span>{event.vehicle.name}</>;
                        const cls = "block truncate rounded bg-[#e0efe4] px-1 py-1 text-[10px] font-semibold text-[#103b2d] sm:px-1.5 sm:text-xs";
                        return canOpenBookings
                          ? <Link key={event.id} href={bookingHref(event.booking.id)} title={title} aria-label={title} className={cls}>{content}</Link>
                          : <p key={event.id} title={event.vehicle.name} className={cls}>{content}</p>;
                      })}
                      {events.length > 3 && <Link href={href("day", date)} className="block text-[10px] font-semibold text-emerald hover:underline">+{events.length - 3} more</Link>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-navy/10">
            {assignments.map((event) => (
              <li key={event.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="flex gap-3">
                  <CalendarDays className="mt-1 h-4 w-4 shrink-0 text-emerald" aria-hidden />
                  <div><p className="font-semibold">{event.vehicle.name}</p><p className="text-xs text-navy/70">{fmtDateTime(event.startAt)} – {fmtDateTime(event.endAt)} · {event.driverName ?? event.driver?.name ?? "Driver pending"}</p></div>
                </div>
                {canOpenBookings && <Link href={bookingHref(event.booking.id)} className="text-sm font-semibold text-emerald hover:underline">{event.booking.ref} · Edit assignment</Link>}
              </li>
            ))}
            {assignments.length === 0 && <li className="p-8 text-center text-sm text-navy/65">No assignments in this period.</li>}
          </ul>
        )}
      </section>
    </div>
  );
}
