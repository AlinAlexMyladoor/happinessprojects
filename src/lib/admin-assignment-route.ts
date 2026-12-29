const origins = {
  enquiries: { href: "/admin/enquiries", label: "Enquiries" },
  fleet: { href: "/admin/fleet", label: "Fleet & calendar" },
  bookings: { href: "/admin/bookings", label: "Bookings" },
} as const;

export function assignmentOrigin(value: string | null | undefined) {
  return value === "enquiries" || value === "fleet" ? origins[value] : origins.bookings;
}

export function assignmentHref(id: string, origin: keyof typeof origins, confirm = false) {
  const params = new URLSearchParams();
  if (origin !== "bookings") params.set("from", origin);
  if (confirm) params.set("confirm", "1");
  return `/admin/bookings/${id}${params.size ? `?${params}` : ""}#dispatch`;
}
