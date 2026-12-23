import Link from "next/link";
import type { BusinessSettings } from "@/lib/content/types";
import { FooterBookButton, FooterEnquiryLink } from "./footer-actions";
import styles from "./site-footer.module.css";

const QUICK_LINKS = [
  { label: "Home", href: "/" },
  { label: "Fleet", href: "/fleet" },
  { label: "Services", href: "/services" },
] as const;

const SERVICE_LINKS = [
  { label: "Airport Transfers", href: "/fleet/toyota-innova" },
  { label: "Corporate Travel", href: "/events#corporate" },
  { label: "Wedding Chauffeur", href: "/events#weddings" },
] as const;

const MORE_LINKS = [
  { label: "Booking", href: "/plan" },
  { label: "Contact", href: "/contact" },
] as const;

export function SiteFooter({ s }: { s: BusinessSettings }) {
  const year = new Date().getFullYear();
  const locationLabel = s.streetAddress ?? "Olarikkara, Thrissur, Kerala 680012";

  return (
    <footer className={styles.ft}>
      <svg
        className={`${styles.wave} ${styles.top}`}
        viewBox="0 0 1440 110"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          className={styles.back}
          d="M0 90C150-5 330 0 520 35S800 50 960 25s300 30 480 5V110H0z"
        />
        <path
          className={styles.front}
          d="M0 110C120 25 300 15 480 55s330 55 520 30 300-25 440-5V110z"
        />
        <path
          className={styles.gold}
          d="M0 108C120 23 300 13 480 53s280 55 440 36"
        />
      </svg>

      <div className={styles.body}>
        <div className={styles.grid}>
          <div className={styles.brand}>
            <Link href="/" className={styles.id}>
              <img src="/footer/logo.png" alt="Happiness Project logo" />
              <p>
                <strong>Happiness Project</strong>
                <span>{s.tagline}</span>
              </p>
            </Link>
            <p className={styles.tag}>
              Journeys, celebrations and new experiences — planned with <em>happiness.</em>
            </p>
            <p className={styles.row}>
              <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" />
              </svg>
              {locationLabel}
            </p>
          </div>

          <nav className={styles.col} aria-label="Quick links">
            <h2>
              <span aria-hidden="true">
                <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M13 1L4 14h7l-1 9 10-14h-7z" />
                </svg>
              </span>
              Quick links
            </h2>
            <ul>
              {QUICK_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav className={styles.col} aria-label="Our services">
            <h2>
              <span aria-hidden="true">
                <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 3h6a2 2 0 012 2v2h4v14H3V7h4V5a2 2 0 012-2zm0 4h6V5H9z" />
                </svg>
              </span>
              Our services
            </h2>
            <ul>
              {SERVICE_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav className={styles.col} aria-label="More">
            <h2>
              <span aria-hidden="true">
                <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2l3 6.5 7 .8-5 5 1.3 7.2L12 18l-6.3 3.5L7 14.3l-5-5 7-.8z" />
                </svg>
              </span>
              More
            </h2>
            <ul>
              {MORE_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
              <li>
                <FooterEnquiryLink />
              </li>
            </ul>
          </nav>

          <div className={styles.book}>
            <FooterBookButton />
            <p className={styles.row}>
              <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 12a5 5 0 100-10 5 5 0 000 10zm-9 10c0-5 4-8 9-8s9 3 9 8z" />
              </svg>
              Ramadas Kuttan Njharekkat
            </p>
            <p className={styles.row}>
              <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2 5.6 1.4V21C10.5 21 3 13.5 3 3h4.4l1.4 5.6z" />
              </svg>
              <span>
                <a href="tel:+917907728858">+91 79077 28858</a>,{" "}
                <a href="tel:+919544339577">+91 95443 39577</a>
              </span>
            </p>
            <p className={styles.row}>
              <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
                <path d="M2 5h20v14H2zm2 3v9h16V8l-8 5z" />
              </svg>
              <a href="mailto:happinessprojects.in@gmail.com">happinessprojects.in@gmail.com</a>
            </p>
          </div>
        </div>

        <img className={styles.sky} src="/footer/skyline.png" alt="" />

        <svg
          className={`${styles.wave} ${styles.bottom}`}
          viewBox="0 0 1440 70"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            className={styles.front}
            d="M0 62C200-10 480 30 720 55s480-60 720-40V70H0z"
          />
          <path
            className={styles.gold}
            d="M0 62C200-10 480 30 720 55s480-60 720-40"
          />
        </svg>

        <div className={styles.legal}>
          <p>© {year} Happiness Project. All rights reserved.</p>
          <p>
            <Link href="/privacy">Privacy Policy</Link>
            <i aria-hidden="true" />
            <Link href="/terms">Terms &amp; Conditions</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
