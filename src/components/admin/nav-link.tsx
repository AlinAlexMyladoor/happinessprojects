"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

export function AdminNavLink({ href, children }: { href: string; children: ReactNode }) {
  const path = usePathname();
  const active = path === href || (href !== "/admin" && path?.startsWith(href + "/"));
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={`flex shrink-0 items-center gap-2.5 md:whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${active
        ? "bg-[#496656] text-white ring-1 ring-inset ring-gold/20"
        : "text-white/80 hover:bg-white/10 hover:text-white"}`}>
      {children}
    </Link>
  );
}

export function AdminNavigation({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-controls="admin-menu" aria-expanded={open}
        className="mx-4 mb-2 flex items-center justify-between rounded-lg bg-white/10 px-3 text-sm font-semibold md:hidden"
        onClick={() => setOpen(!open)}>
        {open ? "Close menu" : "Admin menu"}<span aria-hidden>{open ? "−" : "+"}</span>
      </button>
      <nav id="admin-menu" aria-label="Admin"
        onClick={event => { if ((event.target as Element).closest("a")) setOpen(false); }}
        className={`${open ? "grid" : "hidden"} min-h-0 gap-1 px-3 pb-2 min-[380px]:grid-cols-2 md:flex md:flex-1 md:flex-col md:overflow-y-auto md:px-4 md:py-4`}>
        {children}
      </nav>
    </>
  );
}
