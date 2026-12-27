import type { Metadata } from "next";
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { JourneyHeader, QuickContact } from "@/components/journey/journey-controls";
import { content } from "@/lib/content";
import { whatsappLink, waMessages } from "@/lib/whatsapp";
import { EnquiryButton } from "./enquiry-button";
import styles from "./contact.module.css";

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
    <div className={`gj-theme ${styles.page}`}>
      <JourneyHeader standalone />
      <QuickContact />
      <div className={styles.layout}>
        <section className={styles.hero} aria-labelledby="contact-title">
          <div className={styles.heroCopy}>
            <h1 id="contact-title">Let&rsquo;s plan <em>something special.</em></h1>
            <p>Tell us what you have in mind for your trip, ride or event.</p>
            <div id="enquiry" className={styles.heroAction}>
              <EnquiryButton />
            </div>
          </div>
        </section>
        <section className={styles.panel} aria-labelledby="channels-heading">
          <h2 id="channels-heading">Get in touch</h2>
          <div className={styles.channels}>
            {links.map(({ Icon, label, text, href, external }) => (
              <a key={label} href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
                <span className={styles.icon}><Icon aria-hidden="true" /></span>
                <span className={styles.channelCopy}><span>{label}</span><strong>{text}</strong></span>
                <ArrowUpRight className={styles.arrow} aria-hidden="true" />
              </a>
            ))}
          </div>
          <section className={styles.location} aria-labelledby="location-heading">
            <div className={styles.locationInfo}>
              <span className={styles.icon}><MapPin aria-hidden="true" /></span>
              <div>
                <h3 id="location-heading">Visit us in {settings.city}</h3>
                <p>{address}</p>
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`} target="_blank" rel="noopener noreferrer">
                  Get directions <ArrowUpRight className={styles.arrow} aria-hidden="true" />
                </a>
              </div>
            </div>
            <iframe
              title={`Map of ${settings.city}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://www.google.com/maps?q=${mapQuery}&z=13&output=embed`}
              className={styles.map}
            />
          </section>
        </section>
      </div>
    </div>
  );
}
