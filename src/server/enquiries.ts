import "server-only";
import { pendingBookingStatuses } from "@/lib/admin-booking-stage";
import type { Prisma } from "@/generated/prisma/client";
import { db, nullOrMissing, transaction } from "./db";
import { nextReference } from "./references";
import type { EnquiryInput } from "./validation";

export interface CreatedEnquiry { id: string; ref: string; duplicate: boolean }

export class ContactEmailAlreadyUsedError extends Error {}

const asDate = (s?: string) => (s ? new Date(`${s}T00:00:00Z`) : undefined);

const KIND_LABEL = { TOUR: "tour", VEHICLE: "vehicle", EVENT: "event", ITINERARY: "custom itinerary", CHATBOT: "chatbot", CONTACT: "contact" } as const;

/**
 * Saves an enquiry. ONE transaction writes: customer (upsert by phone), the enquiry, its itinerary
 * rows, an admin notification and the outbox events — so a business change can never exist
 * without its notification job. A repeated idempotencyKey returns the original reference.
 * Note: an enquiry is NOT a confirmed booking; nothing here reserves a vehicle.
 */
export async function createEnquiry(input: EnquiryInput, source = "website"): Promise<CreatedEnquiry> {
  const prisma = db();
  const existing = await prisma.enquiry.findUnique({ where: { idempotencyKey: input.idempotencyKey }, select: { id: true, ref: true } });
  if (existing) return { ...existing, duplicate: true };

  return transaction(async (tx) => {
    const submitted = await tx.enquiry.findUnique({ where: { idempotencyKey: input.idempotencyKey }, select: { id: true, ref: true } });
    if (submitted) return { ...submitted, duplicate: true };
    if (input.kind === "CONTACT") {
      const claimedEmail = await tx.contactEnquiryEmail.findUnique({ where: { email: input.email } });
      if (claimedEmail) throw new ContactEmailAlreadyUsedError();

      // Existing enquiries predate the email claims. Use the customer email on file for those records.
      const previousContact = await tx.enquiry.findFirst({
        where: {
          kind: "CONTACT",
          AND: [nullOrMissing("contactEmail")],
          customer: { email: { equals: input.email, mode: "insensitive" } },
        },
        select: { id: true },
      });
      if (previousContact) throw new ContactEmailAlreadyUsedError();
      await tx.contactEnquiryEmail.create({ data: { email: input.email } });
    }
    const customer = await tx.customer.upsert({
      where: { phone: input.phone },
      create: { name: input.name, phone: input.phone, email: input.email },
      update: { name: input.name, ...(input.email ? { email: input.email } : {}) },
    });

    const ref = await nextReference(tx, "enquiry");
    const message = input.kind === "CONTACT" ? `Subject: ${input.subject}\n\n${input.message}` : input.message;
    const base = { ref, kind: input.kind, customerId: customer.id, idempotencyKey: input.idempotencyKey, message, source } as const;
    const data: Prisma.EnquiryUncheckedCreateInput =
      input.kind === "TOUR" ? { ...base, packageSlug: input.packageSlug, startDate: asDate(input.startDate), passengers: input.passengers }
      : input.kind === "VEHICLE" ? { ...base, vehicleSlug: input.vehicleSlug, pickup: input.pickup, destination: input.destination, startDate: asDate(input.startDate), endDate: asDate(input.endDate), pickupTime: input.pickupTime, passengers: input.passengers, tripType: input.tripType, estimateTotal: input.estimateTotal }
      : input.kind === "EVENT" ? { ...base, eventCategory: input.eventCategory, startDate: asDate(input.startDate), eventLocation: input.eventLocation, guests: input.guests, budgetRange: input.budgetRange, transportAddOns: input.transportAddOns }
      : input.kind === "ITINERARY" ? { ...base, vehicleSlug: input.vehicleSlug, startDate: asDate(input.startDate), passengers: input.passengers }
      : { ...base, contactEmail: input.email };
    const enquiry = await tx.enquiry.create({ data });

    if (source === "booking" && input.kind === "VEHICLE") {
      await tx.booking.create({
        data: {
          ref: await nextReference(tx, "booking"),
          enquiryId: enquiry.id,
          history: { create: { toStatus: "NEW_ENQUIRY", reason: "Website booking request received" } },
        },
      });
    }

    if (input.kind === "ITINERARY") {
      await tx.customItinerary.create({
        data: { enquiryId: enquiry.id, vehicleSlug: input.vehicleSlug, travellers: input.passengers,
          stops: { create: input.stops.map((s, i) => ({ position: i + 1, place: s.place, nights: s.nights, notes: s.notes })) } },
      });
    }

    await tx.notification.create({
      data: { kind: `enquiry.${input.kind.toLowerCase()}`, title: `New ${KIND_LABEL[input.kind]} enquiry ${enquiry.ref}`, body: `${customer.name} · ${customer.phone}`, enquiryId: enquiry.id },
    });
    // One outbox job per channel; dedupeKey makes retries/duplicates harmless.
    await tx.outboxEvent.createMany({
      data: [
        { type: "email.admin_new_enquiry", dedupeKey: `enquiry:${enquiry.id}:email:admin`, payload: { enquiryId: enquiry.id } },
        ...(customer.email ? [{ type: "email.customer_acknowledgement", dedupeKey: `enquiry:${enquiry.id}:email:customer`, payload: { enquiryId: enquiry.id } }] : []),
      ],
    });
    await tx.auditLog.create({ data: { action: "enquiry.created", entityType: "Enquiry", entityId: enquiry.id, meta: { kind: input.kind, source } } });
    return { id: enquiry.id, ref: enquiry.ref, duplicate: false };
  }, true);
}

export const pendingEnquiryFilter = {
  status: { not: "LOST" as const },
  OR: [
    { booking: { is: null } },
    { booking: { is: { status: { in: [...pendingBookingStatuses] } } } },
  ],
};
