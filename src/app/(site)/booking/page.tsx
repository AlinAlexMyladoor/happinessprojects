import type { Metadata } from "next";
import { BookingPage } from "@/components/booking/booking-page";

export const metadata: Metadata = {
  title: "Book your journey",
  description: "Plan your vehicle booking with Happiness Projects. Tell us about your trip, choose from our fleet and request a personalised quote.",
  alternates: { canonical: "/booking" },
};

export default async function BookingRoute({ searchParams }: { searchParams: Promise<{ vehicle?: string | string[] }> }) {
  const { vehicle } = await searchParams;
  const preferredVehicle = typeof vehicle === "string" ? vehicle : "";
  return <BookingPage key={preferredVehicle} preferredVehicle={preferredVehicle} />;
}
