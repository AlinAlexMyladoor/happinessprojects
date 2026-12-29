"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { assignmentOrigin } from "@/lib/admin-assignment-route";
import { useRef, useState, type ReactNode } from "react";

export function AdminNavLink({ href, children }: { href: string; children: ReactNode }) {
  const path = usePathname();
  const origin = useSearchParams().get("from");
  const section = /^\/admin\/bookings\/[^/]+$/.test(path ?? "") ? assignmentOrigin(origin).href : path;
  const active = section === href || (href !== "/admin" && section?.startsWith(href + "/"));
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
  const toggle = useRef<HTMLButtonElement>(null);
  const dismiss = () => {
    setOpen(false);
    toggle.current?.focus();
  };
  return (
    <>
      <button type="button" aria-controls="admin-menu" aria-expanded={open}
        ref={toggle} aria-label={open ? "Close admin menu" : "Open admin menu"}
        className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-xl border border-white/20 bg-white/10 md:hidden"
        onClick={() => setOpen(!open)} onKeyDown={event => { if (open && event.key === "Escape") dismiss(); }}>
        {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
      </button>
      <nav id="admin-menu" aria-label="Admin"
        onClick={event => { if ((event.target as Element).closest("a")) setOpen(false); }}
        onKeyDown={event => { if (open && event.key === "Escape") dismiss(); }}
        className={`${open ? "grid" : "hidden"} min-h-0 gap-1 px-3 pb-2 min-[380px]:grid-cols-2 md:flex md:flex-1 md:flex-col md:overflow-y-auto md:px-4 md:py-4`}>
        {children}
      </nav>
    </>
  );
}
