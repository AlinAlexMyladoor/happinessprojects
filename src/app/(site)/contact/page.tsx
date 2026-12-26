import type { Metadata } from "next";
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ConciergeLauncher, JourneyHeader } from "@/components/journey/journey-controls";
import { content } from "@/lib/content";
import { whatsappLink, waMessages } from "@/lib/whatsapp";
import { EnquiryButton } from "./enquiry-button";

export const metadata: Metadata = {
  title: "Contact — Thrissur, Kerala",
  description: "Call, WhatsApp or email Happiness Projects in Thrissur for tours, vehicle rentals and event planning.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const settings = await content.getSettings();
  const address = settings.streetAddress ?? `${settings.city}, ${settings.region}, ${settings.country}`;
  const mapQuery = encodeURIComponent(address);
  const links = [
    { Icon: Phone, label: "Call", text: settings.phoneDisplay, href: `tel:${settings.phoneE164}` },
    { Icon: MessageCircle, label: "WhatsApp", text: "Message us", href: whatsappLink(settings.whatsappE164, waMessages.general()), external: true },
    { Icon: Mail, label: "Email", text: settings.email, href: `mailto:${settings.email}` },
  ];

  return (
    <>
      <JourneyHeader standalone />
      <div className="gj-theme gj-float-stack"><ConciergeLauncher /></div>
      <section className="bg-emerald py-14 text-ivory sm:py-20">
        <div className="container">
          <p className="eyebrow text-gold-300">Contact</p>
          <h1 className="mt-4 font-display text-display-lg font-medium">Let&rsquo;s plan <em>something good.</em></h1>
          <p className="mt-4 text-lg">Tell us your dates and ideas. A member of our team will reply.</p>
          <div id="enquiry" className="mt-6 scroll-mt-5">
            <EnquiryButton />
          </div>
        </div>
      </section>
      <div className="container py-12 sm:py-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {links.map(({ Icon, label, text, href, external }) => (
            <a key={label} href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}
              className="rounded-xl2 bg-white p-6 shadow-soft transition-shadow hover:shadow-lift">
              <Icon className="h-6 w-6 text-gold-700" aria-hidden="true" />
              <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-navy/60">{label}</p>
              <p className="mt-1 break-words font-semibold text-navy">{text}</p>
            </a>
          ))}
        </div>
        <section className="mt-8 grid overflow-hidden rounded-xl2 bg-white shadow-soft lg:grid-cols-[1fr_1.5fr]" aria-labelledby="location-heading">
          <div className="p-6 sm:p-10">
            <h2 id="location-heading" className="font-display text-3xl text-navy">Visit us in {settings.city}</h2>
            <p className="mt-4 flex items-start gap-2">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" aria-hidden="true" />{address}
            </p>
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">
              Get directions <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <iframe
            title={`Map of ${settings.city}`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            src={`https://www.google.com/maps?q=${mapQuery}&z=13&output=embed`}
            className="h-72 w-full border-0 lg:h-full lg:min-h-80"
          />
        </section>
      </div>
    </>
  );
}
