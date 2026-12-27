export const pendingBookingStatuses = ["NEW_ENQUIRY", "UNDER_REVIEW", "QUOTATION_SENT", "AWAITING_ADVANCE"] as const;
export const scheduledBookingStatuses = ["CONFIRMED", "ASSIGNED", "IN_PROGRESS", "COMPLETED"] as const;
export type CalendarStage = "pending" | "confirmed";
