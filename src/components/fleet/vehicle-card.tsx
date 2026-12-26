import { VehiclePhoto } from "./vehicle-photo";
import Link from "next/link";
import { useSiteState } from "@/components/providers/site-state";
import type { Vehicle } from "@/lib/content/types";
import { useRef, type ReactNode } from "react";
import { ArrowRight, Briefcase, ChevronLeft, ChevronRight, Star, Users } from "lucide-react";
import { waMessages } from "@/lib/whatsapp";
import page from "./fleet-page.module.css";
import styles from "./vehicle-card.module.css";

interface VehicleCardProps {
  vehicle: Vehicle;
  browse: (step: number) => void;
  onContact: () => void;
}

function VehicleGallery({ vehicle, browse }: Pick<VehicleCardProps, "vehicle" | "browse">) {
  const origin = useRef<{ x: number; y: number } | null>(null);

  return (
    <div className={styles.viewer} role="group" aria-label="Browse vehicles"
      onKeyDown={(event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        browse(event.key === "ArrowRight" ? 1 : -1);
      }}>
      <button type="button" aria-label="Previous vehicle" onClick={() => browse(-1)}><ChevronLeft /></button>
      <div className={styles.photo}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          origin.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerCancel={() => { origin.current = null; }}
        onPointerUp={(event) => {
          const start = origin.current;
          if (!start || !event.isPrimary) return;
          origin.current = null;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.4) browse(dx > 0 ? -1 : 1);
        }}>
        <div className={styles.shadow} aria-hidden="true" />
        <VehiclePhoto vehicle={vehicle} className={styles.image} />
      </div>
      <button type="button" aria-label="Next vehicle" onClick={() => browse(1)}><ChevronRight /></button>
    </div>
  );
}

function VehicleSpec({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div>
      <dt><span className={styles.specIcon} aria-hidden="true">{icon}</span>{title}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function VehicleCard({ vehicle, browse, onContact }: VehicleCardProps) {
  const { catalog, openEnquiry, openWhatsappPreview } = useSiteState();
  const { name, seats, slug, status, summary, airConditioned, luggage, suitableFor } = vehicle;
  const available = status === "active";

  return (
    <article className={styles.detail}>
      <VehicleGallery vehicle={vehicle} browse={browse} />
      <p className={styles.capacity}><span><Users aria-hidden="true" />{seats} Seater</span></p>
      <h3 aria-live="polite">{name}</h3>
      <p className={styles.summary}>{available ? summary : "This vehicle is undergoing maintenance. Ask us to suggest an alternative for your trip."}</p>
      {available && (
        <dl className={styles.specs}>
          <VehicleSpec title="Air conditioning" icon={<span className={styles.acMark} />}>
            {airConditioned == null ? "We’ll confirm for your trip" : airConditioned ? "Air-conditioned cabin" : "Non-air-conditioned cabin"}
          </VehicleSpec>
          <VehicleSpec title="Luggage space" icon={<Briefcase />}>{luggage?.trim() || "Tell us how many bags you’re bringing."}</VehicleSpec>
          {!!suitableFor.length && (
            <VehicleSpec title="Ideal for" icon={<Star />}>{suitableFor.join(", ")}</VehicleSpec>
          )}
        </dl>
      )}
      <div className={styles.actions}>
        {available ? (
          <Link className={`${page.btn} ${styles.book}`} href={`/booking?vehicle=${encodeURIComponent(slug)}`}>
            Book Now <span><ArrowRight aria-hidden="true" /></span>
          </Link>
        ) : (
          <button type="button" className={`${page.btn} ${styles.book}`} onClick={() => {
            onContact();
            openEnquiry({ kind: "VEHICLE", vehicleSlug: available ? slug : undefined });
          }}>
            Ask about options <span><ArrowRight aria-hidden="true" /></span>
          </button>
        )}
        {available && catalog.settings.whatsappE164 && (
          <button type="button" className={styles.whatsapp} aria-label="Chat on WhatsApp" title="Chat on WhatsApp"
            onClick={() => {
              onContact();
              openWhatsappPreview(waMessages.vehicle(name), name);
            }}>
            <img src="/journey/fleet/studio/whatsapp-white-rim.webp" alt="" width={120} height={120} />
          </button>
        )}
      </div>
    </article>
  );
}
