"use client";

import Link from "next/link";
import { useId, type MouseEventHandler } from "react";
import { usePathname } from "next/navigation";
import { useSiteState } from "@/components/providers/site-state";
import { Logo } from "@/components/ui/logo";
import { waMessages, whatsappLink } from "@/lib/whatsapp";
import "./journey-shell.css";

const pages = [
  { label: "Home", href: "/" },
  { label: "Fleet", href: "/fleet" },
  { label: "Services", href: "/services" },
  { label: "Contact", href: "/contact" },
] as const;

interface JourneyHeaderProps {
  onHome?: MouseEventHandler<HTMLAnchorElement>;
  standalone?: boolean;
  disableHover?: boolean;
}

export function JourneyHeader({ onHome, standalone = false, disableHover = false }: JourneyHeaderProps) {
  const pathname = usePathname();
  return (
    <header className={standalone ? "gj-header gj-site-header gj-theme gj-header-standalone" : "gj-header gj-site-header"}>
      <Link className="gj-brand" href="/" onClick={onHome} aria-label="Happiness Project home">
        <Logo variant="lockup" />
      </Link>
      <nav className="gj-top-nav" data-no-hover={disableHover ? "" : undefined} aria-label="Primary navigation">
        {pages.map(({ label, href }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            onClick={href === "/" ? onHome : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function WhatsAppIcon() {
  return (
    <svg width="26" height="26" viewBox="280 84 840 840" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M713 116c210 0 380 169 380 377S923 870 713 870c-65 0-125-16-178-49l-230 69 78-209c-33-57-50-121-50-188 0-208 170-377 380-377Zm0 63c-174 0-316 140-316 314 0 65 19 125 60 180l-46 118 132-39c50 34 107 54 170 54 173 0 314-140 314-313S886 179 713 179Z" />
      <path d="M600 311c10 0 17 4 22 13l42 79c6 12 3 22-6 30l-20 19c-7 6-7 12-3 20 24 43 82 99 127 118 10 4 16 2 22-5l22-28c7-9 17-11 28-6l74 36c11 5 13 15 10 28-7 39-45 69-88 71-54 2-112-28-166-74-59-50-112-119-132-178-11-34-2-67 17-92 14-18 33-31 51-31Z" />
    </svg>
  );
}

export function QuickContact() {
  const { catalog: { settings } } = useSiteState();
  return (
    <div className="gj-float-stack gj-theme" role="group" aria-label="Quick contact">
      {settings.whatsappE164 && (
        <a href={whatsappLink(settings.whatsappE164, waMessages.general())} target="_blank" rel="noopener noreferrer"
          className="gj-float-btn" aria-label="Chat on WhatsApp" title="WhatsApp">
          <WhatsAppIcon />
        </a>
      )}
      <a
        href={`tel:${settings.phoneE164}`}
        className="gj-float-btn"
        aria-label={`Call ${settings.phoneDisplay}`}
        title="Call"
      >
        <svg width="23" height="23" viewBox="0 0 26 26" fill="currentColor" aria-hidden="true">
          <path d="M6 2l4 1 1 5-3 2c1.6 3.4 4.6 6.4 8 8l2-3 5 1 1 4c0 2-2 4-4 4C10 24 2 16 2 6c0-2 2-4 4-4z" />
        </svg>
      </a>
      <ConciergeLauncher />
    </div>
  );
}

export function ConciergeLauncher() {
  const { assistantOpen, setAssistantOpen } = useSiteState();
  const botMask = useId();

  return (
    <button
      type="button"
      className="gj-float-btn"
      aria-label={assistantOpen ? "Close Travel Concierge" : "Open Travel Concierge"}
      aria-expanded={assistantOpen}
      aria-controls={assistantOpen ? "assistant-panel" : undefined}
      title="Travel Concierge"
      onClick={() => setAssistantOpen(!assistantOpen)}
    >
      <svg width="25" height="25" viewBox="0 0 28 28" fill="currentColor" aria-hidden="true">
        <defs>
          <mask id={botMask}>
            <rect width="28" height="28" fill="#fff" />
            <circle cx="10" cy="15" r="2.2" fill="#000" />
            <circle cx="18" cy="15" r="2.2" fill="#000" />
          </mask>
        </defs>
        <g mask={`url(#${botMask})`}>
          <rect x="4" y="8" width="20" height="15" rx="5" />
          <rect x="13" y="3" width="2" height="5" />
          <circle cx="14" cy="3" r="2" />
          <rect x="1" y="13" width="3" height="5" rx="1.5" />
          <rect x="24" y="13" width="3" height="5" rx="1.5" />
        </g>
      </svg>
    </button>
  );
}
