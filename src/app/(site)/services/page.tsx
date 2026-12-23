import type { Metadata } from "next";
import { ServicesGallery } from "@/components/services/services-gallery";

export const metadata: Metadata = {
  title: "Services — Tours, Vehicle Booking & Event Management",
  description: "Explore Happiness Projects’ tour packages, chauffeur-driven transport and event planning services.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return <ServicesGallery />;
}
