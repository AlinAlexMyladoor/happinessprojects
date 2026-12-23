"use client";

import type { MouseEventHandler } from "react";
import { useRouter } from "next/navigation";
import { useSiteState } from "@/components/providers/site-state";
import { Logo } from "@/components/ui/logo";
import { waMessages } from "@/lib/whatsapp";
import type { Chapter } from "./timeline";
import "./journey.css";

interface JourneyHeaderProps {
  active: Chapter | "services" | "contact";
  onHome?: () => void;
  onFleet?: () => void;
  onContact: MouseEventHandler<HTMLButtonElement>;
  onEnquire: MouseEventHandler<HTMLButtonElement>;
}

export function JourneyHeader({ active, onHome, onFleet, onContact, onEnquire }: JourneyHeaderProps) {
  const router = useRouter();
  const home = onHome ?? (() => router.push("/"));
  const current = active === "tours" || active === "events" ? "services" : active;
  const items = [
    { id: "opening", label: "Home", onClick: home },
    { id: "vehicles", label: "Fleet", onClick: onFleet ?? (() => router.push("/fleet")) },
    { id: "services", label: "Services", onClick: () => router.push("/services") },
    { id: "contact", label: "Contact", onClick: onContact },
  ];

  return (
    <header className="gj-header">
      <button
        className="gj-brand"
        type="button"
        onClick={home}
        aria-label="Happiness Project, opening"
      >
        <Logo variant="lockup" />
      </button>
      <nav className="gj-top-nav" aria-label="Primary navigation">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-current={current === item.id ? "page" : undefined}
            onClick={item.onClick}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <button
        className="gj-button gj-enquire"
        type="button"
        onClick={onEnquire}
      >
        <span>Enquire</span>
        <svg width="24" height="14" viewBox="0 0 24 14" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M1 7h21M16 1l6 6-6 6" />
        </svg>
      </button>
    </header>
  );
}

export function QuickContact() {
  const { catalog, openWhatsappPreview, assistantOpen, setAssistantOpen } = useSiteState();
  return (
    <div className="gj-float-stack" role="group" aria-label="Quick contact">
      <button
        type="button"
        className="gj-float-btn"
        aria-label="Chat on WhatsApp"
        title="WhatsApp"
        onClick={() => openWhatsappPreview(waMessages.general(), "General Enquiry")}
      >
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 25l1.8-6A11 11 0 1 1 9 23.2z" />
          <path d="M10 9c-1 2 0 5 3 8s6 4 8 3c.5-1 .3-1.7-.3-2l-2-1c-.6-.2-1 .3-1.4.8-1.5-.6-3.2-2.3-3.8-3.8.5-.4 1-.8.8-1.4l-1-2c-.3-.6-1-.8-2.3-.6z" fill="currentColor" stroke="none" />
        </svg>
      </button>
      <a
        href={`tel:${catalog.settings.phoneE164}`}
        className="gj-float-btn"
        aria-label={`Call ${catalog.settings.phoneDisplay}`}
        title="Call"
      >
        <svg width="23" height="23" viewBox="0 0 26 26" fill="currentColor" aria-hidden="true">
          <path d="M6 2l4 1 1 5-3 2c1.6 3.4 4.6 6.4 8 8l2-3 5 1 1 4c0 2-2 4-4 4C10 24 2 16 2 6c0-2 2-4 4-4z" />
        </svg>
      </a>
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
            <mask id="gj-bot-mask">
              <rect width="28" height="28" fill="#fff" />
              <circle cx="10" cy="15" r="2.2" fill="#000" />
              <circle cx="18" cy="15" r="2.2" fill="#000" />
            </mask>
          </defs>
          <g mask="url(#gj-bot-mask)">
            <rect x="4" y="8" width="20" height="15" rx="5" />
            <rect x="13" y="3" width="2" height="5" />
            <circle cx="14" cy="3" r="2" />
            <rect x="1" y="13" width="3" height="5" rx="1.5" />
            <rect x="24" y="13" width="3" height="5" rx="1.5" />
          </g>
        </svg>
      </button>
    </div>
  );
}
