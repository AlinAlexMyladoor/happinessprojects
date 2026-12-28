import Link from "next/link";
import { Pencil } from "lucide-react";
import { calendarStageAction } from "@/app/admin/(panel)/ops-actions";
import { scheduledBookingStatuses, type CalendarStage } from "@/lib/admin-booking-stage";
import { OpForm } from "./op-form";

export function BookingStage({
  id, target, status, editable, bookingHref,
}: {
  id: string; target: "booking" | "enquiry"; status?: string | null; editable: boolean; bookingHref?: string;
}) {
  const confirmed = scheduledBookingStatuses.some((value) => value === status);
  const value: CalendarStage = confirmed ? "confirmed" : "pending";
  const closed = status === "CANCELLED" || status === "COMPLETED" || status === "IN_PROGRESS";
  if (!editable || closed) return <span className="text-sm text-navy/75">{status === "CANCELLED" ? "Cancelled" : status === "COMPLETED" ? "Completed" : status === "IN_PROGRESS" ? "In progress" : confirmed ? "Confirmed" : "Pending"}</span>;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <OpForm action={calendarStageAction} hidden={{ id, target }} submit="Save status" tone="ghost" className="flex flex-wrap items-center gap-1.5">
        <select aria-label="Booking status" name="stage" defaultValue={value} className="h-9 rounded-lg border border-navy/15 bg-white px-2 text-sm">
          <option value="pending">Pending</option><option value="confirmed">Confirmed</option>
        </select>
      </OpForm>
      {bookingHref && <Link href={bookingHref} className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald/25 bg-[#e8f2eb] px-3 text-xs font-semibold text-[#103b2d] transition-colors hover:border-emerald/50 hover:bg-[#d9ecdf] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald"><Pencil size={14} aria-hidden /> Edit assignment</Link>}
    </div>
  );
}
