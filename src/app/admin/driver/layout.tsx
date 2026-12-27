import type { Metadata } from "next";
import { JourneyHeader } from "@/components/journey/journey-controls";
export const metadata: Metadata = { title: "My trips", robots: { index: false, follow: false } };
export default function DriverLayout({ children }: { children: React.ReactNode }) { return <><JourneyHeader standalone /><div className="min-h-screen bg-ivory">{children}</div></>; }
