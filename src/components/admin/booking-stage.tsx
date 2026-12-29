import Link from "next/link";
import { CircleCheck, Pencil } from "lucide-react";
import { calendarStageAction } from "@/app/admin/(panel)/ops-actions";
import { scheduledBookingStatuses, type CalendarStage } from "@/lib/admin-booking-stage";
import { OpForm } from "./op-form";

export function BookingStage({
  id, target, status, editable, bookingHref, complete = false, origin = "bookings",
}: {
  id: string; target: "booking" | "enquiry"; status?: string | null; editable: boolean; bookingHref?: string; complete?: boolean; origin?: "bookings" | "enquiries";
}) {
  const confirmed = scheduledBookingStatuses.some((value) => value === status);
  const value: CalendarStage = confirmed ? "confirmed" : "pending";
  const closed = status === "CANCELLED" || status === "COMPLETED" || status === "IN_PROGRESS";
  if (!editable || closed) return <span className="text-sm text-navy/75">{status === "CANCELLED" ? "Cancelled" : status === "COMPLETED" ? "Completed" : status === "IN_PROGRESS" ? "In progress" : confirmed ? "Confirmed" : "Pending"}</span>;
  const Icon = complete ? CircleCheck : Pencil;
  const edit = confirmed && bookingHref && (
    <Link href={bookingHref} className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald ${complete ? "border-[#175b3e] bg-[#175b3e] text-white hover:bg-[#10472f]" : "border-[#dbc49d] bg-[#fff3de] text-[#704318] hover:bg-[#f7e5c4]"}`}>
      <Icon size={14} aria-hidden /> Edit assignment
      {complete && <span className="text-[.68rem] font-medium">· Complete</span>}
    </Link>
  );
  return (
    <OpForm action={calendarStageAction} hidden={{ id, target, origin }} submit="Save status" size="compact" secondaryAction={edit} className="flex flex-wrap items-center gap-1.5">
      <select aria-label="Booking status" name="stage" defaultValue={value} className="h-9 rounded-lg border border-navy/15 bg-white px-2 text-sm">
        <option value="pending">Pending</option><option value="confirmed">Confirmed</option>
      </select>
    </OpForm>
  );
}
