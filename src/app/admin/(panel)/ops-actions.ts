"use server";
import { assignmentHref } from "@/lib/admin-assignment-route";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authorize } from "@/server/auth/session";
import { OpsError, addEnquiryNote, changeEnquiryNote, assignVehicle, convertEnquiry, createCalendarTrip, releaseAssignment, setCalendarStage, transitionBooking, updateEnquiryStatus } from "@/server/bookings";
import { BOOKING_STATUSES } from "@/lib/booking-machine";
import { addDays, validDay } from "@/lib/calendar";
import { can } from "@/lib/permissions";
import { normalisePhone } from "@/server/validation";
import { toPaise } from "@/lib/money";
import { transaction } from "@/server/db";

export interface OpState { error?: string; ok?: string }
const id = z.string().min(1).max(40);
const wrap = async (fn: () => Promise<OpState | void>): Promise<OpState> => {
  try { return (await fn()) ?? { ok: "Saved." }; }
  catch (e) {
    if (e instanceof OpsError) return { error: e.message };
    if (e instanceof z.ZodError) return { error: "Please check the form and try again." };
    if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e;
    if (e instanceof Error && /permission|signed in/i.test(e.message)) return { error: e.message };
    console.error("admin action failed", e); return { error: "Something went wrong. Nothing was changed — please try again." };
  }
};
const day = z.string().refine(validDay);
const time = z.union([z.literal(""), z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)]).optional();
const stage = z.enum(["pending", "confirmed"]);
const tripTimes = z.object({ start: day, end: day, startTime: time, endTime: time });
const cost = z.union([z.literal("").transform(() => null), z.string().regex(/^\d{1,8}(?:\.\d{1,2})?$/).transform((value) => toPaise(Number(value)))]);
const range = (input: z.infer<typeof tripTimes>) => [
  inIst(input.start, input.startTime || "00:00"),
  input.endTime ? inIst(input.end, input.endTime) : inIst(addDays(input.end, 1), "00:00"),
] as const;
const inIst = (date: string, clock: string) => new Date(`${date}T${clock}:00+05:30`);

export async function enquiryStatusAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("enquiries.write");
    const p = z.object({ id, status: z.enum(["NEW", "CONTACTED", "INTERESTED", "LOST"]) }).parse(Object.fromEntries(fd));
    await updateEnquiryStatus(p.id, p.status, u.id); revalidatePath("/admin", "layout"); return { ok: "Status updated." }; });
}
export async function enquiryNoteAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("enquiries.write");
    const p = z.object({ id, body: z.string() }).parse(Object.fromEntries(fd));
    await addEnquiryNote(p.id, p.body, u.id); revalidatePath(`/admin/enquiries/${p.id}`); return { ok: "Note added." }; });
}
export async function changeEnquiryNoteAction(_: OpState, fd: FormData) {
  return wrap(async () => {
    const user = await authorize("enquiries.write");
    const note = z.discriminatedUnion("operation", [
      z.object({ id, noteId: id, operation: z.literal("edit"), body: z.string().trim().min(1).max(2000) }),
      z.object({ id, noteId: id, operation: z.literal("delete") }),
    ]).parse(Object.fromEntries(fd));
    await changeEnquiryNote(note.id, note.noteId, user.id, note.operation === "edit" ? note.body : undefined);
    revalidatePath(`/admin/enquiries/${note.id}`);
    return { ok: note.operation === "edit" ? "Note updated." : "Note deleted." };
  });
}

export async function convertAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("bookings.write");
    const p = z.object({ id }).parse(Object.fromEntries(fd));
    const b = await convertEnquiry(p.id, u.id); revalidatePath("/admin", "layout"); redirect(assignmentHref(b.id, "enquiries")); });
}
export async function transitionAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("bookings.write");
    const p = z.object({ id, to: z.enum(BOOKING_STATUSES), reason: z.string().max(500).optional() }).parse(Object.fromEntries(fd));
    await transitionBooking(p.id, p.to, u.id, p.reason); revalidatePath("/admin", "layout"); return { ok: "Status updated." }; });
}
export async function assignAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("fleet.assign");
    const p = tripTimes.extend({ id, vehicleId: id, driverId: z.string().max(40).optional(), driverName: z.string().trim().max(100).optional(), stage: stage.optional() }).parse(Object.fromEntries(fd));
    if (p.stage && !can(u.role, "bookings.write")) throw new OpsError("You do not have permission to confirm bookings.");
    const [startAt, endAt] = range(p);
    await assignVehicle(p.id, p.vehicleId, startAt, endAt, u.id, p.driverId || null, p.stage, p.driverName); revalidatePath("/admin", "layout"); return { ok: "Vehicle assigned." }; });
}

export async function saveDispatchAction(_: OpState, fd: FormData) {
  return wrap(async () => {
    const user = await authorize("bookings.write");
    const input = z.object({
      id,
      passengers: z.union([z.literal("").transform(() => null), z.coerce.number().int().min(1).max(200)]),
      notes: z.string().trim().max(1500),
      cost: cost.optional(),
    }).parse(Object.fromEntries(fd));
    await transaction(async (tx) => {
      const saved = await tx.booking.updateMany({
        where: { id: input.id, status: { notIn: ["CANCELLED", "COMPLETED"] } },
        data: { dispatchPassengers: input.passengers, dispatchNotes: input.notes || null, dispatchCostPaise: input.cost },
      });
      if (!saved.count) throw new OpsError("This booking is closed or unavailable.");
      await tx.auditLog.create({ data: { actorId: user.id, action: "booking.dispatch", entityType: "Booking", entityId: input.id } });
    });
    revalidatePath("/admin", "layout");
    return { ok: "Internal trip details saved." };
  });
}


export async function releaseAction(_: OpState, fd: FormData) {
  return wrap(async () => {
    const user = await authorize("fleet.assign");
    const input = z.object({ id }).parse(Object.fromEntries(fd));
    await releaseAssignment(input.id, user.id);
    revalidatePath("/admin", "layout");
    return { ok: "Vehicle released." };
  });
}

export async function calendarStageAction(_: OpState, fd: FormData) {
  return wrap(async () => {
    const user = await authorize("bookings.write");
    const input = z.object({ id, target: z.enum(["booking", "enquiry"]), stage, origin: z.enum(["enquiries", "bookings"]).default("bookings") }).parse(Object.fromEntries(fd));
    if (input.target === "enquiry") {
      const booking = await convertEnquiry(input.id, user.id);
      revalidatePath("/admin", "layout");
      redirect(assignmentHref(booking.id, "enquiries", input.stage === "confirmed"));
    }
    await setCalendarStage(input.id, input.stage, user.id);
    revalidatePath("/admin", "layout");
    if (input.stage === "pending") redirect(assignmentHref(input.id, input.origin));
    return { ok: "Confirmed and added to the calendar." };
  });
}

export async function createCalendarTripAction(_: OpState, fd: FormData) {
  return wrap(async () => {
    const actor = await authorize("bookings.write");
    await authorize("fleet.assign");
    const input = tripTimes.extend({
      key: z.string().uuid(), name: z.string().trim().min(2).max(100),
      phone: z.string().max(25), pickup: z.string().trim().min(2).max(120),
      destination: z.string().trim().min(2).max(120), passengers: z.coerce.number().int().min(1).max(200),
      notes: z.string().trim().max(1500), cost, vehicleId: id, driverId: z.string().max(40), stage,
    }).parse(Object.fromEntries(fd));
    const phone = normalisePhone(input.phone);
    if (!phone) throw new OpsError("Enter a valid passenger contact number.");
    const [startAt, endAt] = range(input);
    const booking = await createCalendarTrip({ ...input, phone, startAt, endAt, actorId: actor.id });
    revalidatePath("/admin", "layout");
    redirect(assignmentHref(booking.id, "fleet"));
  });
}
