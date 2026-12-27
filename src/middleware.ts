import { NextResponse, type NextRequest } from "next/server";

const removedSections = new Set(["drivers", "customers", "packages", "destinations", "events", "content", "templates", "audit", "recycle", "finance", "reports", "tasks"]);

/** Cheap first gate for /admin. Real validation happens server-side on every page and action. */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const open = pathname === "/admin/login";
  if (!open && !req.cookies.get("hp_admin")?.value) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (removedSections.has(pathname.split("/")[2])) {
    if (req.method !== "GET" && req.method !== "HEAD") return new NextResponse(null, { status: 404 });
    const url = req.nextUrl.clone();
    url.pathname = "/admin";
    url.search = "";
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "no-store");
  return res;
}
export const config = { matcher: ["/admin/:path*"] };
