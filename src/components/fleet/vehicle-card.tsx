import { useSiteState } from "@/components/providers/site-state";
import type { Vehicle } from "@/lib/content/types";
import { useRef, type ReactNode } from "react";
import { ArrowRight, Briefcase, ChevronLeft, ChevronRight, Star, Users } from "lucide-react";
import { waMessages } from "@/lib/whatsapp";
import page from "./fleet-page.module.css";
import styles from "./vehicle-card.module.css";

const studioVehicles = new Set([
  "cars",
  "toyota-innova",
  "force-urbania",
  "force-urbania-16",
  "traveller-14-seater",
  "traveller-17-seater",
  "traveller-20-seater",
  "traveller-26-seater",
  "bus-49-seater",
  "bharatbenz-35-seater",
  "bharatbenz-45-seater",
  "bharatbenz-53-seater",
]);

const studioByCategory = {
  car: "cars",
  muv: "toyota-innova",
  traveller: "traveller-17-seater",
  van: "force-urbania",
  bus: "bus-49-seater",
};

const referencePhotos: Partial<Record<string, string>> = {
  "force-urbania": "urbania-12-reference",
  "traveller-26-seater": "traveller-26-reference",
  "bharatbenz-53-seater": "glider-53-reference",
  "traveller-12-seater": "traveller-14-seater",
  "traveller-19-seater": "traveller-20-seater",
};

function CardImage({ vehicle }: { vehicle: Vehicle }) {
  const { image, category, slug } = vehicle;
  const uploaded = image.src?.startsWith("/media/") ? image.src : undefined;
  const file = referencePhotos[slug] ?? (studioVehicles.has(slug) ? slug : studioByCategory[category]);
  const studio = `/journey/fleet/studio/${file}.webp`;

  return (
    <img key={slug} src={uploaded ?? studio} alt="" className={styles.image}
      onError={(event) => {
        const photo = event.currentTarget;
        if (uploaded && photo.getAttribute("src") === uploaded) photo.src = studio;
      }} />
  );
}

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
        <CardImage vehicle={vehicle} />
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
        <button type="button" className={`${page.btn} ${styles.book}`} onClick={() => {
          onContact();
          openEnquiry({ kind: "VEHICLE", vehicleSlug: available ? slug : undefined });
        }}>
          {available ? "Book Now" : "Ask about options"} <span><ArrowRight aria-hidden="true" /></span>
        </button>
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
