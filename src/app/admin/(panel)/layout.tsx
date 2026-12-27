
import Link from "next/link";
import { ArrowUpRight, LayoutDashboard, Inbox, CalendarCheck, Car, LogOut, Search, ChartNoAxesColumn, Wallet } from "lucide-react";
import { can, isStaff, type Permission } from "@/lib/permissions";
import { requireUser } from "@/server/auth/session";
import { redirect } from "next/navigation";
import { AdminNavLink } from "@/components/admin/nav-link";
import { Logo } from "@/components/ui/logo";
import { logoutAction } from "../actions";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin", label: "Dashboard", perm: "dashboard.view", Icon: LayoutDashboard },
  { href: "/admin/enquiries", label: "Enquiries", perm: "enquiries.read", Icon: Inbox },
  { href: "/admin/bookings", label: "Bookings", perm: "bookings.read", Icon: CalendarCheck },
  { href: "/admin/fleet", label: "Fleet & calendar", perm: "fleet.read", Icon: Car },
] satisfies { href: string; label: string; perm: Permission; Icon: typeof Inbox }[];

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  if (!isStaff(user.role)) {
    redirect("/admin/driver");
  }

  if (user.mfaRequired && !user.mfaEnabled) redirect("/admin/setup");
  const items = NAV.filter(({ perm }) => can(user.role, perm));
  const ownerMenu = user.role === "OWNER" ? [
    { href: "/admin/reports", label: "Reports", Icon: ChartNoAxesColumn },
    { href: "/admin/finance", label: "Finance", Icon: Wallet },
  ] : [];

  return (
    <div className="admin-panel min-h-dvh bg-[#f6f7f3] text-navy md:flex">
      <aside className="flex flex-col bg-[#0c3528] bg-[radial-gradient(ellipse_at_bottom_left,#1b5341,transparent_65%)] text-ivory md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 lg:w-64">
        <div className="flex min-w-0 items-center justify-between gap-3 px-4 py-3.5 md:border-b md:border-white/10 md:py-5">
          <Logo
            variant="mark"
            tone="light"
            className="min-w-0 [&>span>span:first-child]:text-xs [&>span>span:last-child]:text-[.56rem]"
          />

          <Link
            href="/admin/account"
            className="shrink-0 text-xs font-semibold text-gold underline-offset-4 hover:underline md:hidden"
          >
            My account
          </Link>
        </div>

        <nav
          aria-label="Admin"
          className="flex min-h-0 gap-1 overflow-x-auto px-3 pb-2 md:flex-1 md:flex-col md:gap-1 md:overflow-x-hidden md:overflow-y-auto md:px-4 md:py-4"
        >
          {[...items, ...ownerMenu].map(({ href, label, Icon }) => (
            <AdminNavLink key={href} href={href}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {label}
            </AdminNavLink>
          ))}
        </nav>

        <div className="hidden border-t border-white/15 p-4 md:block">
          <p className="truncate text-sm font-semibold">
            {user.name}
          </p>

          <p className="mt-0.5 text-xs capitalize text-white/60">
            {user.role.replaceAll("_", " ").toLowerCase()}
          </p>

          <div className="mt-3 flex items-center justify-between gap-2 text-xs">
            <Link
              href="/admin/account"
              className="text-white/85 underline-offset-4 hover:underline"
            >
              My account
            </Link>

            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 text-gold underline-offset-4 hover:underline"
              >
                <LogOut
                  className="h-3.5 w-3.5"
                  aria-hidden
                />
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 bg-white px-4 py-3 sm:px-6 lg:px-8">
          <form
            action="/admin/search"
            role="search"
            className="min-w-0 flex-1 sm:max-w-sm"
          >
            <label className="relative block">
              <span className="sr-only">
                Search admin
              </span>

              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-emerald"
                aria-hidden
              />

              <input
                name="q"
                placeholder="Search admin"
                className="h-9 w-full rounded-lg border border-navy/10 bg-[#f6f7f3] pl-9 pr-3 text-sm outline-none focus:border-emerald focus:ring-1 focus:ring-emerald"
              />
            </label>
          </form>

          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald underline-offset-4 hover:underline"
            >
              View website

              <ArrowUpRight
                className="h-3.5 w-3.5"
                aria-hidden
              />
            </Link>

            <form
              action={logoutAction}
              className="md:hidden"
            >
              <button
                type="submit"
                aria-label="Sign out"
                title="Sign out"
                className="rounded-lg border border-navy/10 p-2 text-emerald"
              >
                <LogOut
                  className="h-4 w-4"
                  aria-hidden
                />
              </button>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[95rem] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
