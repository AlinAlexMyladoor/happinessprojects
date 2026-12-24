import type { Metadata } from "next";
import { FleetPageClient } from "@/components/fleet/fleet-page-client";

export const metadata: Metadata = {
  title: "Our Fleet",
  description:
    "From comfortable rides to luxury travel, explore chauffeur-driven compact sedans, Innova Crysta, Travellers, Urbania vans and BharatBenz coaches in Kerala.",
  alternates: { canonical: "/fleet" },
};

export default function FleetPage() {
  return <FleetPageClient />;
}
