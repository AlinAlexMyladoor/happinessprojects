
import Link from "next/link";
import {
  ArrowUpRight,
  LayoutDashboard,
  Inbox,
  CalendarCheck,
  Car,
  Users,
  Route,
  PartyPopper,
  Wallet,
  ScrollText,
  LogOut,
  IdCard,
  ListChecks,
  Trash2,
  Search,
  MessageSquareText,
  BarChart3,
  MapPin,
  Globe,
} from "lucide-react";
import { can, isStaff, type Permission } from "@/lib/permissions";
import { requireUser } from "@/server/auth/session";
import { redirect } from "next/navigation";
import { AdminNavLink } from "@/components/admin/nav-link";
import { Logo } from "@/components/ui/logo";
import { logoutAction } from "../actions";

export const dynamic = "force-dynamic";

const navigationGroups = [
  "Operations",
  "Catalogue",
  "Administration",
] as const;

const NAV: {
  href: string;
  label: string;
  perm: Permission;
  icon: typeof Inbox;
  group: (typeof navigationGroups)[number];
}[] = [
  {
    href: "/admin",
    label: "Dashboard",
    perm: "dashboard.view",
    icon: LayoutDashboard,
    group: "Operations",
  },
  {
    href: "/admin/enquiries",
    label: "Enquiries",
    perm: "enquiries.read",
    icon: Inbox,
    group: "Operations",
  },
  {
    href: "/admin/bookings",
    label: "Bookings",
    perm: "bookings.read",
    icon: CalendarCheck,
    group: "Operations",
  },
  {
    href: "/admin/fleet",
    label: "Fleet & calendar",
    perm: "fleet.read",
    icon: Car,
    group: "Operations",
  },
  {
    href: "/admin/drivers",
    label: "Drivers",
    perm: "drivers.read",
    icon: IdCard,
    group: "Operations",
  },
  {
    href: "/admin/customers",
    label: "Customers",
    perm: "customers.read",
    icon: Users,
    group: "Operations",
  },
  {
    href: "/admin/packages",
    label: "Packages",
    perm: "packages.read",
    icon: Route,
    group: "Catalogue",
  },
  {
    href: "/admin/destinations",
    label: "Destinations",
    perm: "packages.read",
    icon: MapPin,
    group: "Catalogue",
  },
  {
    href: "/admin/events",
    label: "Events",
    perm: "events.read",
    icon: PartyPopper,
    group: "Catalogue",
  },
  {
    href: "/admin/content",
    label: "Website settings",
    perm: "settings.write",
    icon: Globe,
    group: "Administration",
  },
  {
    href: "/admin/reports",
    label: "Reports",
    perm: "reports.read",
    icon: BarChart3,
    group: "Administration",
  },
  {
    href: "/admin/finance",
    label: "Finance",
    perm: "finance.read",
    icon: Wallet,
    group: "Administration",
  },
  {
    href: "/admin/templates",
    label: "Templates",
    perm: "enquiries.write",
    icon: MessageSquareText,
    group: "Administration",
  },
  {
    href: "/admin/tasks",
    label: "Follow-ups",
    perm: "tasks.write",
    icon: ListChecks,
    group: "Operations",
  },
  {
    href: "/admin/recycle",
    label: "Recycle bin",
    perm: "recycle.manage",
    icon: Trash2,
    group: "Administration",
  },
  {
    href: "/admin/audit",
    label: "Audit log",
    perm: "audit.read",
    icon: ScrollText,
    group: "Administration",
  },
];

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  if (!isStaff(user.role)) {
    redirect("/admin/driver");
  }

  const groups = navigationGroups
    .map((label) => ({
      label,
      items: NAV.filter(
        (item) =>
          item.group === label && can(user.role, item.perm),
      ),
    }))
    .filter((group) => group.items.length);

  return (
    <div className="admin-panel min-h-dvh bg-[#f6f7f3] text-navy md:flex">
      <aside className="flex flex-col bg-[#0c3229] text-ivory md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 lg:w-64">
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
          className="flex min-h-0 gap-1 overflow-x-auto px-3 pb-2 md:flex-1 md:flex-col md:gap-4 md:overflow-x-hidden md:overflow-y-auto md:px-4 md:py-4"
        >
          {groups.map((group) => (
            <div
              key={group.label}
              className="contents md:block"
            >
              <h2 className="hidden px-3 pb-1.5 text-xs font-semibold text-white/55 md:block">
                {group.label}
              </h2>

              <div className="contents md:grid md:gap-0.5">
                {group.items.map(
                  ({ href, label, icon: Icon }) => (
                    <AdminNavLink key={href} href={href}>
                      <Icon
                        className="h-4 w-4 shrink-0"
                        aria-hidden
                      />
                      {label}
                    </AdminNavLink>
                  ),
                )}
              </div>
            </div>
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
