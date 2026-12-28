import "server-only";
import type { CalendarStage } from "@/lib/admin-booking-stage";
import type { Prisma } from "@/generated/prisma/client";
import { db, nullOrMissing, transaction } from "./db";
import { nextReference } from "./references";
import { checkTransition, type BookingStatus } from "@/lib/booking-machine";

export class OpsError extends Error { constructor(message: string, readonly code: "invalid" | "conflict" | "not_found" = "invalid") { super(message); } }

const active = nullOrMissing("releasedAt");
const live = nullOrMissing("deletedAt");

/** Turns an enquiry into a booking record (status NEW_ENQUIRY). Idempotent: a second call returns the existing booking. */
export async function convertEnquiry(enquiryId: string, actorId: string) {
  return transaction(async (tx) => {
    const enquiry = await tx.enquiry.findFirst({ where: { id: enquiryId, ...live }, include: { booking: true } });
    if (!enquiry) throw new OpsError("Enquiry not found", "not_found");
    if (enquiry.booking) return enquiry.booking;
    const ref = await nextReference(tx, "booking");
    const booking = await tx.booking.create({ data: { ref, enquiryId, status: "NEW_ENQUIRY", history: { create: { toStatus: "NEW_ENQUIRY", reason: "Created from enquiry", actorId } } } });
    await tx.enquiry.update({ where: { id: enquiryId }, data: { status: "CONVERTED" } });
    await tx.auditLog.create({ data: { actorId, action: "booking.created", entityType: "Booking", entityId: booking.id, meta: { enquiryId, ref: booking.ref } } });
    return booking;
  }, true);
}

export async function transitionBooking(bookingId: string, to: BookingStatus, actorId: string, reason?: string) {
  return transaction(async (tx) => {
    const b = await tx.booking.findUnique({ where: { id: bookingId }, include: { assignments: { where: active } } });
    if (!b) throw new OpsError("Booking not found", "not_found");
    const err = checkTransition(b.status, to, { hasActiveAssignment: b.assignments.length > 0, reason });
    if (err) throw new OpsError(err);
    // Optimistic concurrency: only succeeds if nobody else moved it meanwhile.
    const res = await tx.booking.updateMany({ where: { id: bookingId, status: b.status }, data: { status: to } });
    if (res.count === 0) throw new OpsError("This booking was just changed by someone else. Refresh and try again.", "conflict");
    // Cancelling, or stepping back to CONFIRMED, frees the vehicle immediately.
    if (to === "CANCELLED" || to === "CONFIRMED") await tx.vehicleAssignment.updateMany({ where: { bookingId, ...active }, data: { releasedAt: new Date() } });
    await tx.bookingStatusHistory.create({ data: { bookingId, fromStatus: b.status, toStatus: to, reason: reason?.trim() || null, actorId } });
    await tx.auditLog.create({ data: { actorId, action: "booking.status", entityType: "Booking", entityId: bookingId, meta: { from: b.status, to, reason } } });
  });
}

/** Holds a vehicle for [startAt, endAt). Writing the shared documents forces concurrent allocations to retry. */
export async function assignVehicle(bookingId: string, vehicleId: string, startAt: Date, endAt: Date, actorId: string, driverId?: string | null, stage?: CalendarStage, driverName?: string) {
  return transaction(async (tx) => {
    const name = driverName?.trim();
    if (name) {
      const current = await tx.vehicleAssignment.findFirst({ where: { bookingId, ...active }, include: { driver: true } });
      if (current?.driver && (current.driverName ?? current.driver.name) === name) {
        driverId = current.driver.id;
      } else {
        const matches = await tx.driver.findMany({ where: { ...live, active: true, name: { equals: name, mode: "insensitive" } }, select: { id: true }, take: 2 });
        driverId = matches.length === 1 ? matches[0].id : null;
      }
    }
    const assignment = await placeAssignment(tx, bookingId, vehicleId, startAt, endAt, actorId, driverId, name);
    if (stage) await changeCalendarStage(tx, bookingId, stage, actorId);
    return assignment;
  });
}

async function changeCalendarStage(tx: Prisma.TransactionClient, id: string, stage: CalendarStage, actorId: string) {
  const booking = await tx.booking.findUnique({ where: { id }, include: { assignments: { where: active, take: 1 } } });
  if (!booking) throw new OpsError("Booking not found", "not_found");
  if (["CANCELLED", "COMPLETED", "IN_PROGRESS"].includes(booking.status)) throw new OpsError("This booking can no longer change confirmation status.");
  const alreadyConfirmed = booking.status === "CONFIRMED" || booking.status === "ASSIGNED";
  if (stage === "confirmed" && !booking.assignments.length) throw new OpsError("Add the vehicle and trip dates before confirming.");
  if (alreadyConfirmed === (stage === "confirmed")) return;
  const to = stage === "confirmed" ? "CONFIRMED" : "UNDER_REVIEW";
  const updated = await tx.booking.updateMany({ where: { id, status: booking.status }, data: { status: to } });
  if (!updated.count) throw new OpsError("The booking just changed. Please retry.", "conflict");
  await tx.bookingStatusHistory.create({ data: { bookingId: id, fromStatus: booking.status, toStatus: to, actorId } });
  await tx.auditLog.create({ data: { actorId, action: "booking.status", entityType: "Booking", entityId: id, meta: { from: booking.status, to } } });
}

export async function setCalendarStage(id: string, stage: CalendarStage, actorId: string) {
  return transaction((tx) => changeCalendarStage(tx, id, stage, actorId));
}

/** The shared assignment transaction serializes vehicle and driver holds. */
async function placeAssignment(tx: Prisma.TransactionClient, bookingId: string, vehicleId: string, startAt: Date, endAt: Date, actorId: string, driverId?: string | null, driverName?: string) {
  if (!(startAt < endAt)) throw new OpsError("Return time must be after pickup time.");
  const b = await tx.booking.findUnique({ where: { id: bookingId } });
  if (!b) throw new OpsError("Booking not found", "not_found");
  if (b.status === "CANCELLED" || b.status === "COMPLETED") throw new OpsError("This booking is closed.");
  const v = await tx.vehicle.findFirst({ where: { id: vehicleId, ...live } });
  if (!v) throw new OpsError("Vehicle not found", "not_found");
  if (v.status !== "ACTIVE") throw new OpsError(`${v.name} is not available for assignment (status: ${v.status.toLowerCase()}).`);
  await tx.booking.update({ where: { id: bookingId }, data: { writeVersion: { increment: 1 } } });
  await tx.vehicle.update({ where: { id: vehicleId }, data: { writeVersion: { increment: 1 } } });
  const overlap = { ...active, bookingId: { not: bookingId }, startAt: { lt: endAt }, endAt: { gt: startAt } };
  if (driverId) {
    const d = await tx.driver.findFirst({ where: { id: driverId, ...live } });
    if (!d) throw new OpsError("Driver not found", "not_found");
    if (!d.active) throw new OpsError(`${d.name} is marked inactive.`);
    if (d.licenceExpiry && d.licenceExpiry < endAt) throw new OpsError(`${d.name}'s licence expires on ${d.licenceExpiry.toISOString().slice(0, 10)}, before this trip ends.`);
    await tx.driver.update({ where: { id: driverId }, data: { writeVersion: { increment: 1 } } });
    if (await tx.vehicleAssignment.findFirst({ where: { ...overlap, driverId }, select: { id: true } })) {
      throw new OpsError("That driver is already on another trip during this period. Pick another driver or different dates.", "conflict");
    }
  }
  if (await tx.vehicleAssignment.findFirst({ where: { ...overlap, vehicleId }, select: { id: true } })) {
    throw new OpsError("That vehicle is already assigned for part of this period. Pick another vehicle or different dates.", "conflict");
  }
  await tx.vehicleAssignment.updateMany({ where: { bookingId, ...active }, data: { releasedAt: new Date() } });
  const a = await tx.vehicleAssignment.create({ data: { bookingId, vehicleId, startAt, endAt, driverId: driverId || null, driverName: driverName || null } });
  await tx.auditLog.create({ data: { actorId, action: "fleet.assign", entityType: "Booking", entityId: bookingId, meta: { vehicleId, driverId: driverId || null, startAt: startAt.toISOString(), endAt: endAt.toISOString() } } });
  return a;
}

export async function createCalendarTrip(input: {
  key: string; name: string; phone: string; pickup: string; destination: string; passengers: number;
  notes: string; cost: bigint | null; vehicleId: string; driverId?: string | null;
  startAt: Date; endAt: Date; stage: CalendarStage; actorId: string;
}) {
  return transaction(async (tx) => {
    const existing = await tx.enquiry.findUnique({ where: { idempotencyKey: input.key }, include: { booking: true } });
    if (existing) {
      if (existing.source !== "dispatch" || !existing.booking) throw new OpsError("That request has already been used.");
      return existing.booking;
    }
    const customer = await tx.customer.upsert({
      where: { phone: input.phone }, update: {}, create: { phone: input.phone, name: input.name },
    });
    const enquiry = await tx.enquiry.create({ data: {
      ref: await nextReference(tx, "enquiry"), kind: "VEHICLE", customerId: customer.id,
      source: "dispatch", status: "CONVERTED", idempotencyKey: input.key,
      pickup: input.pickup, destination: input.destination, passengers: input.passengers,
    } });
    const booking = await tx.booking.create({ data: {
      ref: await nextReference(tx, "booking"), enquiryId: enquiry.id,
      dispatchPassengers: input.passengers, dispatchNotes: input.notes || null, dispatchCostPaise: input.cost,
      history: { create: { toStatus: "NEW_ENQUIRY", actorId: input.actorId, reason: "Added from Fleet & Calendar" } },
    } });
    await placeAssignment(tx, booking.id, input.vehicleId, input.startAt, input.endAt, input.actorId, input.driverId);
    if (input.stage === "confirmed") {
      await changeCalendarStage(tx, booking.id, input.stage, input.actorId);
      return tx.booking.findUniqueOrThrow({ where: { id: booking.id } });
    }
    return booking;
  }, true);
}

export async function releaseAssignment(assignmentId: string, actorId: string) {
  await transaction(async (tx) => {
    const a = await tx.vehicleAssignment.findUnique({ where: { id: assignmentId } });
    if (!a) throw new OpsError("Assignment not found", "not_found");
    await tx.booking.update({ where: { id: a.bookingId }, data: { writeVersion: { increment: 1 } } });
    await tx.vehicleAssignment.update({ where: { id: assignmentId }, data: { releasedAt: new Date() } });
    await tx.auditLog.create({ data: { actorId, action: "fleet.release", entityType: "Booking", entityId: a.bookingId, meta: { assignmentId } } });
  });
}

export async function updateEnquiryStatus(enquiryId: string, status: "NEW" | "CONTACTED" | "INTERESTED" | "LOST", actorId: string) {
  await transaction(async (tx) => {
    const e = await tx.enquiry.findFirst({ where: { id: enquiryId, ...live } });
    if (!e) throw new OpsError("Enquiry not found", "not_found");
    if (e.status === "CONVERTED") throw new OpsError("This enquiry is already a booking; manage it there.");
    await tx.enquiry.update({ where: { id: enquiryId }, data: { status } });
    await tx.auditLog.create({ data: { actorId, action: "enquiry.status", entityType: "Enquiry", entityId: enquiryId, meta: { from: e.status, to: status } } });
  });
}

export async function addEnquiryNote(enquiryId: string, body: string, actorId: string) {
  const text = body.trim();
  if (!text || text.length > 2000) throw new OpsError("Note must be 1–2000 characters.");
  await db().enquiryNote.create({ data: { enquiry: { connect: { id: enquiryId } }, body: text, authorId: actorId } });
}

export async function changeEnquiryNote(enquiryId: string, noteId: string, actorId: string, body?: string) {
  const text = body?.trim();
  if (body !== undefined && (!text || text.length > 2000)) throw new OpsError("Note must be 1–2000 characters.");

  await transaction(async (tx) => {
    const enquiry = await tx.enquiry.findFirst({ where: { id: enquiryId, ...live }, select: { id: true } });
    if (!enquiry) throw new OpsError("Enquiry not found", "not_found");
    const where = { id: noteId, enquiryId };
    const result = text === undefined
      ? await tx.enquiryNote.deleteMany({ where })
      : await tx.enquiryNote.updateMany({ where, data: { body: text } });
    if (!result.count) throw new OpsError("This note is no longer available.", "not_found");
    await tx.auditLog.create({
      data: { actorId, action: text === undefined ? "enquiry.note.delete" : "enquiry.note.update", entityType: "Enquiry", entityId: enquiryId, meta: { noteId } },
    });
  });
}
