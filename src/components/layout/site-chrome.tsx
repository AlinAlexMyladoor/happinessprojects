"use client";

import { usePathname } from "next/navigation";

export function SiteChrome({ children, hideOnServices = false }: { children: React.ReactNode; hideOnServices?: boolean }) {
  const pathname = usePathname();
  if (pathname === "/" || (hideOnServices && pathname === "/services")) return null;
  return children;
}
