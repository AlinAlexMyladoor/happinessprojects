"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { BusinessSettings, Destination, EventCategory, TourPackage, Vehicle } from "@/lib/content/types";

export interface EnquiryContextPayload {
  kind?: "TOUR" | "VEHICLE" | "EVENT" | "ITINERARY";
  packageSlug?: string;
  vehicleSlug?: string;
  eventCategory?: string;
  pickup?: string;
  destination?: string;
  startDate?: string;
  endDate?: string;
  passengers?: number;
  guests?: number;
  budgetRange?: string;
  eventLocation?: string;
  tripType?: string;
  prefillMessage?: string;
  stops?: { place: string; nights: number; notes?: string }[];
}

export interface SiteCatalog {
  settings: BusinessSettings;
  destinations: Destination[];
  packages: TourPackage[];
  vehicles: Vehicle[];
  eventCategories: EventCategory[];
}

interface SiteStateValue {
  catalog: SiteCatalog;
  assistantOpen: boolean;
  setAssistantOpen: (open: boolean) => void;
  enquiryOpen: boolean;
  enquiryPayload: EnquiryContextPayload;
  openEnquiry: (payload?: EnquiryContextPayload) => void;
  closeEnquiry: () => void;
  whatsappModal: { open: boolean; message: string; contextLabel: string };
  openWhatsappPreview: (message: string, contextLabel?: string) => void;
  closeWhatsappPreview: () => void;
}

const SiteStateContext = createContext<SiteStateValue | null>(null);

export function SiteStateProvider({ catalog, children }: { catalog: SiteCatalog; children: ReactNode }) {
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryPayload, setEnquiryPayload] = useState<EnquiryContextPayload>({ kind: "TOUR" });
  const [whatsappModal, setWhatsappModal] = useState({ open: false, message: "", contextLabel: "Happiness Projects" });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setAssistantOpen(false);
      setEnquiryOpen(false);
      setWhatsappModal((prev) => ({ ...prev, open: false }));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openEnquiry = useCallback((payload?: EnquiryContextPayload) => {
    setEnquiryPayload({ kind: "TOUR", ...payload });
    setEnquiryOpen(true);
  }, []);

  const closeEnquiry = useCallback(() => setEnquiryOpen(false), []);

  const openWhatsappPreview = useCallback((message: string, contextLabel = "Happiness Projects") => {
    setWhatsappModal({ open: true, message, contextLabel });
  }, []);

  const closeWhatsappPreview = useCallback(() => {
    setWhatsappModal((prev) => ({ ...prev, open: false }));
  }, []);

  const value = useMemo<SiteStateValue>(
    () => ({
      catalog,
      assistantOpen,
      setAssistantOpen,
      enquiryOpen,
      enquiryPayload,
      openEnquiry,
      closeEnquiry,
      whatsappModal,
      openWhatsappPreview,
      closeWhatsappPreview,
    }),
    [
      catalog,
      assistantOpen,
      enquiryOpen,
      enquiryPayload,
      openEnquiry,
      closeEnquiry,
      whatsappModal,
      openWhatsappPreview,
      closeWhatsappPreview,
    ],
  );

  return <SiteStateContext.Provider value={value}>{children}</SiteStateContext.Provider>;
}

export function useSiteState() {
  const ctx = useContext(SiteStateContext);
  if (!ctx) throw new Error("useSiteState must be used inside SiteStateProvider");
  return ctx;
}
