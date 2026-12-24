"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Briefcase, ChevronRight, Mail, MapPin, Phone, Star, Zap } from "lucide-react";
import { useSiteState, type EnquiryContextPayload } from "@/components/providers/site-state";
import type { BusinessSettings } from "@/lib/content/types";
import styles from "./site-footer.module.css";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Fleet", href: "/fleet" },
  { label: "Services", href: "/services" },
];

const services: { label: string; kind: EnquiryContextPayload["kind"] }[] = [
  { label: "Airport Transfers", kind: "VEHICLE" },
  { label: "Corporate Travel", kind: "TOUR" },
  { label: "Wedding Chauffeur", kind: "VEHICLE" },
];

export function SiteFooter({ settings }: { settings: BusinessSettings }) {
  const { openEnquiry } = useSiteState();

  return (
    <footer className={styles.footer}>
      <div className={styles.grid}>
        <div className={styles.brand}>
          <Link href="/" className={styles.lockup}>
            <Image src="/footer/logo.png" width={500} height={461} alt="" />
            <span>
              <strong>{settings.name}</strong>
              <small>{settings.tagline}</small>
            </span>
          </Link>
          <p className={styles.tagline}>
            Journeys, celebrations and new experiences — planned with <em>happiness.</em>
          </p>
          <p className={styles.detail}>
            <MapPin aria-hidden="true" />
            {settings.streetAddress ?? `${settings.city}, ${settings.region}`}
          </p>
        </div>

        <nav aria-labelledby="footer-quick-links" className={styles.column}>
          <h2 id="footer-quick-links"><Zap aria-hidden="true" />Quick Links</h2>
          <ul>
            {quickLinks.map(({ href, label }) => (
              <li key={href}><Link href={href}>{label}<ChevronRight aria-hidden="true" /></Link></li>
            ))}
          </ul>
        </nav>

        <section aria-labelledby="footer-services" className={styles.column}>
          <h2 id="footer-services"><Briefcase aria-hidden="true" />Our Services</h2>
          <ul>
            {services.map(({ label, kind }) => (
              <li key={label}>
                <button type="button" aria-haspopup="dialog" onClick={() => openEnquiry({ kind, prefillMessage: label })}>
                  {label}<ChevronRight aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="footer-more" className={styles.column}>
          <h2 id="footer-more"><Star aria-hidden="true" />More</h2>
          <ul>
            <li>
              <button type="button" aria-haspopup="dialog" onClick={() => openEnquiry({ kind: "VEHICLE" })}>
                Booking<ChevronRight aria-hidden="true" />
              </button>
            </li>
            <li><Link href="/contact">Contact<ChevronRight aria-hidden="true" /></Link></li>
            <li>
              <button type="button" aria-haspopup="dialog" onClick={() => openEnquiry()}>
                Enquiry<ChevronRight aria-hidden="true" />
              </button>
            </li>
          </ul>
        </section>

        <div className={styles.contact}>
          <button type="button" className={styles.book} aria-haspopup="dialog" onClick={() => openEnquiry()}>
            Book Your Journey<ArrowRight aria-hidden="true" />
          </button>
          <address>
            <a className={styles.detail} href={`tel:${settings.phoneE164}`}><Phone aria-hidden="true" />{settings.phoneDisplay}</a>
            <a className={styles.detail} href={`mailto:${settings.email}`}><Mail aria-hidden="true" />{settings.email}</a>
          </address>
        </div>
      </div>

      <div className={styles.legal}>
        <p>© {new Date().getFullYear()} {settings.name}. All rights reserved.</p>
      </div>
    </footer>
  );
}
