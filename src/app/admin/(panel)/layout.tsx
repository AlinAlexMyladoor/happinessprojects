import Link from "next/link";
import { ArrowUpRight, LayoutDashboard, Inbox, CalendarCheck, Car, LogOut, Users, History, ListChecks, ChartNoAxesColumn, Wallet } from "lucide-react";
import { can, isStaff, type Permission } from "@/lib/permissions";
import { requireUser } from "@/server/auth/session";
import { redirect } from "next/navigation";
import { AdminNavigation, AdminNavLink } from "@/components/admin/nav-link";
import { Logo } from "@/components/ui/logo";
import { logoutAction } from "../actions";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin", label: "Dashboard", perm: "dashboard.view", Icon: LayoutDashboard },
  { href: "/admin/enquiries", label: "Enquiries", perm: "enquiries.read", Icon: Inbox },
  { href: "/admin/bookings", label: "Bookings", perm: "bookings.read", Icon: CalendarCheck },
  { href: "/admin/fleet", label: "Fleet & calendar", perm: "fleet.read", Icon: Car },
  { href: "/admin/tasks", label: "Follow-ups", perm: "tasks.write", Icon: ListChecks },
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
    { href: "/admin/staff", label: "Staff", Icon: Users },
    { href: "/admin/audit", label: "Activity", Icon: History },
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

        <AdminNavigation>
          {items.map(({ href, label, Icon }) => (
            <AdminNavLink key={href} href={href}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {label}
            </AdminNavLink>
          ))}
          {ownerMenu.length > 0 && <span className="col-span-full px-3 pb-1 pt-4 md:pt-6 text-xs font-semibold uppercase tracking-widest text-gold md:block">Owner</span>}
          {ownerMenu.map(({ href, label, Icon }) => (
            <AdminNavLink key={href} href={href}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {label}
            </AdminNavLink>
          ))}
          <Link href="/" className="flex shrink-0 items-center gap-2.5 px-3 py-3 text-sm text-white/80 hover:text-white md:mt-auto">
            <ArrowUpRight className="h-4 w-4" aria-hidden /> View website
          </Link>
          <form action={logoutAction} className="md:hidden">
            <button className="flex items-center gap-2 whitespace-nowrap px-3 text-sm text-gold"><LogOut className="h-4 w-4" /> Sign out</button>
          </form>
        </AdminNavigation>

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
        <main className="mx-auto w-full max-w-[95rem] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
