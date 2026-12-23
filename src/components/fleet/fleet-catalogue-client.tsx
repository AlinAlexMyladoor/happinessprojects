"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { JourneyHeader, QuickContact } from "@/components/journey/journey-controls";
import { useSiteState } from "@/components/providers/site-state";
import type { Vehicle } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import { FleetHero } from "./fleet-hero";
import { fleetFontVars } from "./fleet-fonts";
import styles from "./fleet-catalogue.module.css";

type FilterKey = "all" | "economy" | "family" | "group" | "premium";

const FILTERS: {
  key: FilterKey;
  label: string;
  match: (v: Vehicle) => boolean;
}[] = [
  { key: "all", label: "All Vehicles", match: () => true },
  { key: "economy", label: "Economy & Sedans", match: (v) => v.category === "car" && !isAmg(v) },
  { key: "family", label: "Family (Innova)", match: (v) => v.category === "muv" },
  {
    key: "group",
    label: "Group & Vans",
    match: (v) => v.category === "traveller" || v.category === "van" || v.category === "bus",
  },
  {
    key: "premium",
    label: "☆ Premium Rides",
    match: (v) => v.category === "van" || isAmg(v),
  },
];

function isAmg(v: Vehicle): boolean {
  const s = `${v.slug} ${v.name}`.toLowerCase();
  return s.includes("amg") || s.includes("benz");
}

function categoryLabelFor(v: Vehicle): string {
  if (isAmg(v)) return "Mercedes-AMG";
  if (v.seats === 26) return "Coach";
  switch (v.category) {
    case "car":
      return "Economy";
    case "muv":
      return "Family";
    case "traveller":
      return "Group";
    case "van":
      return "Luxury van";
    case "bus":
      return "Coach";
  }
}

function vehicleArtFor(v: Vehicle): string {
  const s = `${v.slug} ${v.name}`.toLowerCase();
  if (s.includes("e53") || s.includes("e 53")) return "/fleet/e53.png";
  if (s.includes("cla45") || s.includes("cla 45")) return "/fleet/cla45.png";
  if (s.includes("a35") || s.includes("a 35")) return "/fleet/a35.png";
  if (s.includes("urbania")) return "/fleet/urbania.png";
  if (s.includes("innova")) return "/fleet/innova.png";
  if (s.includes("26")) return "/fleet/t26.png";
  if (s.includes("20")) return "/fleet/t20.png";
  if (s.includes("17")) return "/fleet/t17.png";
  if (s.includes("14") || s.includes("12")) return "/fleet/t14.png";
  if (v.category === "bus") return "/fleet/coach.png";
  if (v.category === "van") return "/fleet/urbania.png";
  if (v.category === "traveller") return "/fleet/t17.png";
  if (v.category === "muv") return "/fleet/innova.png";
  return "/fleet/dzire.png";
}

// v4 card order and copy. An entry applies only when both photo and seat count match,
// so a different vehicle in your data keeps its own name and description.
const V4_CARDS: [art: string, seats: number, name: string, desc: string][] = [
  ["e53", 4, "AMG E 53", "Flagship comfort for your finest occasions."],
  ["cla45", 4, "AMG CLA 45", "A sleek arrival for weddings and events."],
  ["a35", 4, "AMG A 35", "Sporty luxury for city and highway."],
  ["urbania", 12, "Urbania Luxury Van", "Refined travel for special occasions."],
  ["coach", 49, "Grand Coach 49", "Room for large groups and events."],
  ["t26", 26, "Mini Coach 26", "Ideal for college and office outings."],
  ["t20", 20, "Traveller 20", "Space for extended family tours."],
  ["t17", 17, "Traveller 17", "A comfortable fit for group trips."],
  ["t14", 14, "Traveller 14", "Easy travel for small groups."],
  ["innova", 7, "Innova Crysta", "Reliable comfort for families and airport runs."],
  ["dzire", 4, "Compact Sedan", "Everyday comfort for couples and small families."],
];

function v4IndexFor(v: Vehicle): number {
  const art = vehicleArtFor(v);
  const i = V4_CARDS.findIndex(([a, seats]) => art === `/fleet/${a}.png` && seats === v.seats);
  return i === -1 ? V4_CARDS.length : i;
}

const EASE = [0.22, 1, 0.36, 1] as const;

export function FleetCatalogueClient({ vehicles }: { vehicles: Vehicle[] }) {
  const router = useRouter();
  const { openEnquiry } = useSiteState();
  const [filter, setFilter] = useState<FilterKey>("all");

  const activeFilter = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];

  const list = useMemo(
    () =>
      vehicles
        .filter((v) => activeFilter.match(v))
        .sort((a, b) => v4IndexFor(a) - v4IndexFor(b)),
    [vehicles, activeFilter],
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("gj-theme", fleetFontVars, styles.page, "relative overflow-x-clip bg-[#EEE2D3] text-[#111C12]")}>
        <JourneyHeader
          active="vehicles"
          onFleet={() => document.getElementById("fleet")?.scrollIntoView({ behavior: "smooth", block: "start" })}
          onContact={() => router.push("/contact")}
          onEnquire={() => openEnquiry({ kind: "VEHICLE" })}
        />
        <FleetHero />

        {/* Fleet Filter Header & 3-Column Card Grid */}
        <section id="fleet" className="mx-auto max-w-[1400px] px-7 pb-10 pt-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <span className="text-[13px] tracking-[2px] text-[#3A3A2C]">
              EXPLORE THE COLLECTION
            </span>

            <div className="flex flex-wrap gap-2.5">
              {FILTERS.map((f) => {
                const active = filter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(f.key)}
                    className={cn(
                      "cursor-pointer rounded-[40px] border px-[18px] py-[11px] text-[14px] font-medium transition duration-300",
                      active
                        ? "border-[#17372A] bg-[#17372A] text-white"
                        : "border-[#DDCBA8] bg-[#F9F3E9] text-[#152017] hover:border-[#B79256]",
                    )}
                  >
                    {f.label}
                    {f.key === "all" && (
                      <span className="ml-1.5 inline-block rounded-[20px] bg-[#CDAE72] px-2 py-0.5 text-[12px] font-semibold text-[#17231B]">
                        {vehicles.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <span className="text-[13px] tracking-[2px] text-[#3A3A2C]">
              VEHICLES AVAILABLE
            </span>
          </div>

          {list.length === 0 ? (
            <div className="rounded-[24px] border border-[#FFFDF7] bg-[#F8F2E8] p-10 text-center shadow-[0_14px_34px_rgba(90,60,20,0.12)]">
              <p className="font-display text-2xl text-[#111C12]">
                No vehicles match this category
              </p>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="mt-5 inline-flex items-center rounded-[40px] bg-[#17372A] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#0F2A1D]"
              >
                Show All Vehicles
              </button>
            </div>
          ) : (
            <motion.div
              layout
              className="grid grid-cols-1 gap-[30px] md:grid-cols-2 lg:grid-cols-3"
            >
              <AnimatePresence mode="popLayout">
                {list.map((v, idx) => (
                  <motion.article
                    key={v.slug}
                    layout
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{
                      duration: 0.65,
                      delay: Math.min(idx * 0.08, 0.4),
                      ease: EASE,
                    }}
                    className={styles.vc}
                  >
                    <div className={styles.card}>
                      <svg className={styles.bg} viewBox="0 0 626 397" aria-hidden="true">
                        <path
                          d="M330 0C470 70 420 230 250 320H626V0Z"
                          fill="#e9dcc4"
                          opacity=".45"
                        />
                        <path
                          d="M626 6C560 90 540 215 300 322H360C540 270 590 150 626 90Z"
                          fill="#c4a368"
                        />
                        <path
                          d="M626 14C565 110 545 225 325 322H626Z"
                          fill="#17372a"
                        />
                        <path
                          d="M0 285C80 330 170 330 260 300L250 322H0Z"
                          fill="#fffaf0"
                          opacity=".8"
                        />
                      </svg>

                      <p className={styles.cat}>{categoryLabelFor(v)}</p>
                      <h2 className={styles.title}>{V4_CARDS[v4IndexFor(v)]?.[2] ?? v.name}</h2>
                      <p className={styles.desc}>{V4_CARDS[v4IndexFor(v)]?.[3] ?? v.summary}</p>

                      <img
                        src={vehicleArtFor(v)}
                        alt={v.name}
                        className={styles.img}
                      />

                      <div className={styles.bar}>
                        <span className={styles.barInfo}>
                          <svg viewBox="0 0 24 16" className={styles.barPeople} aria-hidden="true">
                            <path d="M8 7a3 3 0 100-6 3 3 0 000 6zm9 0a3 3 0 100-6 3 3 0 000 6zM1 15c0-8 14-8 14 0zm15 0c0-3-1-5-2-6 4-2 9 0 9 6z" />
                          </svg>
                          {v.seats} SEATER
                          <i className={styles.barDot}>•</i>
                          {v.airConditioned === false ? "NON-AC" : "❄ AC"}
                        </span>

                        <Link
                          href={`/fleet/${v.slug}`}
                          aria-label={`View details of ${v.name}`}
                          className={styles.viewLink}
                        >
                          View Details <b className={styles.viewArrow}>→</b>
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </section>

        {/* Custom Fleet Quote Section (#quote) */}
        <section id="quote" className="mx-auto mt-5 max-w-[1400px] px-7 text-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.6, ease: EASE }}
            className={cn(styles.quoteCard, "rounded-[30px] border border-[#DCC99C] bg-[#F8F2E8] px-6 py-16 shadow-[0_16px_40px_rgba(90,60,20,0.1)] outline outline-1 -outline-offset-8 outline-[#E8DABB]")}
          >
            <p className="text-[13px] font-bold tracking-[3px] text-[#93743D]">
              CUSTOM REQUIREMENTS?
            </p>
            <h2 className={cn(styles.quoteTitle, "my-3.5 text-[clamp(34px,5vw,54px)] font-medium leading-[1.15] text-[#111C12]")}>
              Need a Custom Fleet Quote?
            </h2>
            <p className="mx-auto max-w-[500px] leading-[1.6] text-[#4A544A]">
              Planning a large event or corporate gathering? We specialize in multi-vehicle
              coordination. Contact us for a customized quote.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3.5">
              <button
                type="button"
                onClick={() => openEnquiry({ kind: "VEHICLE" })}
                className="inline-flex items-center rounded-[40px] border border-[#1F362A] bg-[#1F362A] px-[30px] py-[15px] text-[15px] font-semibold tracking-[1.5px] text-[#DCC291] transition duration-300 hover:-translate-y-[3px] hover:shadow-[0_10px_20px_rgba(0,0,0,0.15)]"
              >
                ◯&nbsp; GET CUSTOM QUOTE
              </button>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-[40px] border border-[#D6C29A] px-[30px] py-[15px] text-[15px] text-[#111C12] transition duration-300 hover:-translate-y-[3px] hover:shadow-[0_10px_20px_rgba(0,0,0,0.12)]"
              >
                <span>Standard Booking Form</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </section>

        <p className="px-5 py-11 text-center text-[13px] tracking-[4px] text-[#3A3A2C]">
          TRAVEL &nbsp;•&nbsp; EXPLORE &nbsp;•&nbsp; CELEBRATE
        </p>

        <QuickContact />
      </div>
    </MotionConfig>
  );
}
