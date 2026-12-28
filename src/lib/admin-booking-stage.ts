export const pendingBookingStatuses = ["NEW_ENQUIRY", "UNDER_REVIEW", "QUOTATION_SENT", "AWAITING_ADVANCE"] as const;
export const scheduledBookingStatuses = ["CONFIRMED", "ASSIGNED", "IN_PROGRESS", "COMPLETED"] as const;
export type CalendarStage = "pending" | "confirmed";

export function assignmentComplete(booking: {
  dispatchPassengers: number | null;
  dispatchCostPaise: bigint | null;
  assignments: { driverId: string | null; driverName?: string | null; startAt: Date; endAt: Date }[];
}, requestedPassengers: number | null) {
  return (booking.dispatchPassengers ?? requestedPassengers ?? 0) > 0
    && booking.dispatchCostPaise != null
    && booking.assignments.some(({ driverId, driverName, startAt, endAt }) => Boolean(driverId || driverName?.trim()) && endAt > startAt);
}
