import type { Metadata, Viewport } from "next";
import { JourneyHeader } from "@/components/journey/journey-controls";
import { RegisterSw } from "@/components/admin/register-sw";

export const metadata: Metadata = { manifest: "/admin.webmanifest", robots: { index: false, follow: false }, appleWebApp: { capable: true, title: "HP Admin", statusBarStyle: "default" } };
export const viewport: Viewport = { themeColor: "#073F38" };
export default function AdminRoot({ children }: { children: React.ReactNode }) { return <><JourneyHeader standalone />{children}<RegisterSw /></>; }
