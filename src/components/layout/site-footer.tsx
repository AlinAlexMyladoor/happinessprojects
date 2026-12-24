"use client";

import { usePathname } from "next/navigation";
import type { BusinessSettings } from "@/lib/content/types";

export function SiteFooter({ settings }: { settings: BusinessSettings }) {
  const pathname = usePathname();
  if (pathname === "/" || pathname === "/contact") return null;

  return (
    <footer className="bg-emerald px-6 py-10 text-ivory">
      <div className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div>
          <p className="font-display text-2xl">{settings.name}</p>
          <p className="mt-1 text-sm">{settings.streetAddress ?? `${settings.city}, ${settings.region}`}</p>
        </div>
        <address className="space-y-1 text-sm not-italic">
          <a className="block hover:underline" href={`tel:${settings.phoneE164}`}>{settings.phoneDisplay}</a>
          <a className="block break-all hover:underline" href={`mailto:${settings.email}`}>{settings.email}</a>
        </address>
      </div>
    </footer>
  );
}
