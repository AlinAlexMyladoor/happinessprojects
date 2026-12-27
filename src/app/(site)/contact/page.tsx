import type { Metadata } from "next";
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ConciergeLauncher, JourneyHeader } from "@/components/journey/journey-controls";
import { content } from "@/lib/content";
import { whatsappLink, waMessages } from "@/lib/whatsapp";
import { ContactForm } from "./contact-form";
import { ContactScene } from "./contact-scene";
import styles from "./contact.module.css";

export const metadata: Metadata = {
  title: "Contact — Thrissur, Kerala",
  description: "Call, WhatsApp or email Happiness Projects in Thrissur for tours, vehicle rentals and event planning.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const settings = await content.getSettings();
  const address = settings.streetAddress || "Olarikkara, Thrissur, Kerala 680012";
  const mapQuery = encodeURIComponent(address);
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`;
  const links = [
    ...(settings.phoneE164 ? [{ Icon: Phone, title: "Call us directly", name: "Ramadas Kuttan Njharekkat", text: settings.phoneDisplay, action: "Call now", href: `tel:${settings.phoneE164}` }] : []),
    ...(settings.email ? [{ Icon: Mail, title: "Send an email", text: settings.email, action: "Email us", href: `mailto:${settings.email}` }] : []),
    ...(settings.whatsappE164 ? [{ Icon: MessageCircle, title: "WhatsApp us", text: "Chat about your plans", action: "Open WhatsApp", href: whatsappLink(settings.whatsappE164, waMessages.general()), external: true }] : []),
  ];

  return (
    <ContactScene>
      <JourneyHeader standalone />
      <div className={styles.intro}>
        <p>Let’s connect</p>
        <h1>We’re here to make every journey special.</h1>
      </div>
      <div className={styles.layout}>
        <section className={styles.channels} aria-label="Contact details">
          <div className={styles.channel}>
            <span className={styles.icon}><MapPin aria-hidden="true" /></span>
            <div className={styles.channelCopy}>
              <strong>Visit our office</strong>
              <span>{address}</span>
              <a className={styles.channelAction} href={directions} target="_blank" rel="noopener noreferrer">
                Get directions <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
          </div>
          {links.map(({ Icon, title, name, text, action, href, external }) => (
            <a className={styles.channel} key={title} href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
              <span className={styles.icon}><Icon aria-hidden="true" /></span>
              <span className={styles.channelCopy}>
                <strong>{title}</strong>
                {name && <span>{name}</span>}
                <span>{text}</span>
                <span className={styles.channelAction}>{action} <ArrowUpRight aria-hidden="true" /></span>
              </span>
            </a>
          ))}
        </section>
        <section className={styles.panel} id="enquiry" aria-labelledby="contact-enquiry-heading">
          <div className={styles.panelHeading}>
            <div className={styles.panelTitle}>
              <h2 id="contact-enquiry-heading">Send an enquiry</h2>
              <p>Tell us what you have in mind for your trip, ride or event.</p>
            </div>
            <ConciergeLauncher />
          </div>
          <ContactForm whatsappAvailable={Boolean(settings.whatsappE164)} />
          <iframe
            title="Office area in Google Maps"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            src={`https://www.google.com/maps?q=${mapQuery}&z=16&output=embed`}
            className={styles.map}
          />
        </section>
      </div>
    </ContactScene>
  );
}
