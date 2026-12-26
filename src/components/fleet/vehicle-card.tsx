import { useSiteState } from "@/components/providers/site-state";
import type { Vehicle } from "@/lib/content/types";
import { useRef, type PointerEvent, type ReactNode } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { waMessages } from "@/lib/whatsapp";
import page from "./fleet-page.module.css";
import styles from "./vehicle-card.module.css";

const cutouts: Record<string, string> = {
  "bus-49-seater": "grand-coach-49",
  "traveller-26-seater": "mini-coach-26",
  "traveller-17-seater": "t17",
  "toyota-innova": "innova",
  cars: "dzire",
  "traveller-14-seater": "t14",
  "force-urbania": "urbania",
  "traveller-20-seater": "t20",
};
const fallback = { car: "dzire", muv: "innova", traveller: "t17", van: "urbania", bus: "grand-coach-49" };

// The three cutouts in the 1024 × 1536 sheet have different margins and heights.
const coachFrames: Record<number, [number, number, number, number]> = {
  35: [96, 34, 810, 484],
  45: [34, 550, 959, 487],
  53: [23, 1070, 989, 464],
};

function CardImage({ vehicle }: { vehicle: Vehicle }) {
  const { image, name, category, slug, seats } = vehicle;
  const uploaded = image.src?.startsWith("/media/") && image.src;
  if (!uploaded && coachFrames[seats] && /bharat.?benz/i.test(name + slug)) {
    const [x, y, width, height] = coachFrames[seats];
    return (
      <svg className={styles.image} data-seats={seats} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMax meet">
        <svg width={width} height={height} overflow="hidden">
          <image href="/journey/fleet/bharatbenz.webp" x={-x} y={-y} width="1024" height="1536" />
        </svg>
      </svg>
    );
  }
  const file = cutouts[slug] ?? fallback[category];
  return (
    <img src={uploaded || `/journey/fleet/cards/${file}.webp`} alt="" className={styles.image} />
  );
}

interface VehicleCardProps {
  vehicle: Vehicle;
  passengers?: number;
  invalidParty: boolean;
  browse: (step: number) => void;
  paused: boolean;
  recommended: Vehicle | null;
  onSelect: (vehicle: Vehicle) => void;
  onContact: () => void;
  controls: ReactNode;
}

function VehicleStage({ vehicle, browse, paused }: Pick<VehicleCardProps, "vehicle" | "browse" | "paused">) {
  const origin = useRef<{ x: number; y: number } | null>(null);

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (paused || (event.pointerType === "touch" && !origin.current)) return;
    const stage = event.currentTarget;
    const rect = stage.getBoundingClientRect();
    const horizontal = Math.max(-1, Math.min(1, 2 * (event.clientX - rect.left) / rect.width - 1));
    const vertical = Math.max(-1, Math.min(1, 2 * (event.clientY - rect.top) / rect.height - 1));
    stage.style.setProperty("--yaw", horizontal * 7 + "deg");
    stage.style.setProperty("--pitch", -vertical * 2.5 + "deg");
    stage.style.setProperty("--light", horizontal * 12 + "%");
  }

  function reset(event: PointerEvent<HTMLDivElement>) {
    origin.current = null;
    const stage = event.currentTarget;
    stage.style.removeProperty("--yaw");
    stage.style.removeProperty("--pitch");
    stage.style.removeProperty("--light");
  }

  return (
    <div className={styles.viewer} role="group" aria-label="Browse vehicles"
      onKeyDown={(event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        browse(event.key === "ArrowRight" ? 1 : -1);
      }}>
      <button type="button" aria-label="Previous vehicle" onClick={() => browse(-1)}><ChevronLeft /></button>
      <div className={styles.stage}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          origin.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={tilt}
        onPointerLeave={reset}
        onPointerCancel={reset}
        onPointerUp={(event) => {
          if (!origin.current || !event.isPrimary) return;
          const dx = event.clientX - origin.current.x;
          const dy = event.clientY - origin.current.y;
          reset(event);
          if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.4) browse(dx > 0 ? -1 : 1);
        }}>
        <div className={styles.floor} aria-hidden="true" data-facing={vehicle.slug === "traveller-20-seater" || vehicle.slug === "traveller-26-seater" ? "right" : "left"} />
        <div className={styles.model} aria-hidden="true" key={vehicle.slug}>
          <CardImage vehicle={vehicle} />
        </div>
      </div>
      <button type="button" aria-label="Next vehicle" onClick={() => browse(1)}><ChevronRight /></button>
    </div>
  );
}

export function VehicleCard({ vehicle, passengers, invalidParty, browse, paused, recommended, onSelect, onContact, controls }: VehicleCardProps) {
  const { catalog, openEnquiry, openWhatsappPreview } = useSiteState();
  const { name, seats, slug, status, summary, airConditioned, luggage, suitableFor } = vehicle;
  const tooMany = passengers && passengers > seats;
  const available = status === "active" && !tooMany;

  return (
    <article className={styles.detail}>
      <VehicleStage vehicle={vehicle} browse={browse} paused={paused} />
      <p className={page.kicker}>{recommended === vehicle && "Best fit · "}{seats} Seater</p>
      <h3 aria-live="polite">{name}</h3>
      <p>{tooMany && recommended ? <>For {passengers} travellers,{" "}
          <button className={styles.suggestion} onClick={() => onSelect(recommended)}>view {recommended.name}</button>.</>
        : tooMany ? "Your group needs more than one vehicle. Ask us to arrange a combination."
        : !available ? "Scheduled maintenance. Ask us about alternatives."
        : summary}</p>
      {available && (
        <dl>
          <dt>AC</dt><dd>{airConditioned == null ? "Confirm on enquiry" : airConditioned ? "Yes" : "No"}</dd>
          <dt>Luggage</dt><dd>{luggage ?? "Confirm on enquiry"}</dd>
          {!!suitableFor.length && <><dt>Ideal for</dt><dd>{suitableFor.join(", ")}</dd></>}
        </dl>
      )}
      {controls}
      <div className={styles.actions}>
        <button className={page.btn} disabled={invalidParty} onClick={() => {
          onContact();
          openEnquiry({ kind: "VEHICLE", vehicleSlug: available ? slug : undefined, passengers });
        }}>
          {available ? "Enquire now" : "Ask about options"} <span><ArrowRight aria-hidden="true" /></span>
        </button>
        {available && catalog.settings.whatsappE164 && (
          <button disabled={invalidParty} onClick={() => {
            onContact();
            openWhatsappPreview(waMessages.vehicle(name) + (passengers ? " " + passengers : ""), name);
          }}>
            WhatsApp
          </button>
        )}
      </div>
    </article>
  );
}
