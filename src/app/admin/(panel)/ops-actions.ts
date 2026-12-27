"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authorize } from "@/server/auth/session";
import { OpsError, addEnquiryNote, assignVehicle, convertEnquiry, releaseAssignment, transitionBooking, updateEnquiryStatus } from "@/server/bookings";
import { BOOKING_STATUSES } from "@/lib/booking-machine";
import { addDays, validDay } from "@/lib/calendar";
import { can } from "@/lib/permissions";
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
export async function convertAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("bookings.write");
    const p = z.object({ id }).parse(Object.fromEntries(fd));
    const b = await convertEnquiry(p.id, u.id); revalidatePath("/admin", "layout"); redirect(`/admin/bookings/${b.id}`); });
}
export async function transitionAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("bookings.write");
    const p = z.object({ id, to: z.enum(BOOKING_STATUSES), reason: z.string().max(500).optional() }).parse(Object.fromEntries(fd));
    await transitionBooking(p.id, p.to, u.id, p.reason); revalidatePath("/admin", "layout"); return { ok: "Status updated." }; });
}
export async function assignAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("fleet.assign");
    const p = z.object({ id, vehicleId: id, driverId: z.string().max(40).optional(), start: day, end: day, startTime: time, endTime: time }).parse(Object.fromEntries(fd));
    const startAt = inIst(p.start, p.startTime || "00:00");
    const endAt = p.endTime ? inIst(p.end, p.endTime) : inIst(addDays(p.end, 1), "00:00");
    await assignVehicle(p.id, p.vehicleId, startAt, endAt, u.id, p.driverId || null); revalidatePath("/admin", "layout"); return { ok: "Vehicle assigned." }; });
}

export async function saveDispatchAction(_: OpState, fd: FormData) {
  return wrap(async () => {
    const user = await authorize("bookings.write");
    const input = z.object({
      id,
      passengers: z.union([z.literal("").transform(() => null), z.coerce.number().int().min(1).max(200)]),
      notes: z.string().trim().max(1500),
      cost: z.union([z.literal("").transform(() => null), z.string().regex(/^\d{1,8}(?:\.\d{1,2})?$/).transform((value) => toPaise(Number(value)))]).optional(),
    }).parse(Object.fromEntries(fd));
    if (input.cost !== undefined && !can(user.role, "finance.write")) throw new OpsError("You do not have permission to change trip costs.");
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

export async function saveVehicleRegistrationAction(_: OpState, fd: FormData) {
  return wrap(async () => {
    const user = await authorize("fleet.write");
    const input = z.object({ id, registration: z.string().trim().max(20).toUpperCase() }).parse(Object.fromEntries(fd));
    try {
      await transaction(async (tx) => {
        await tx.vehicle.update({ where: { id: input.id }, data: { registration: input.registration || null } });
        await tx.auditLog.create({ data: { actorId: user.id, action: "fleet.registration", entityType: "Vehicle", entityId: input.id } });
      });
    } catch (error) {
      if ((error as { code?: string })?.code === "P2002") return { error: "This registration belongs to another vehicle." };
      throw error;
    }
    revalidatePath("/admin", "layout");
    return { ok: "Internal registration saved." };
  });
}
export async function releaseAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("fleet.assign");
    const p = z.object({ id }).parse(Object.fromEntries(fd)); await releaseAssignment(p.id, u.id); revalidatePath("/admin", "layout"); return { ok: "Vehicle released." }; });
}
