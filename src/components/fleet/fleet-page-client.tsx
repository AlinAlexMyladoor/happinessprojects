"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Minus, Pause, Play, Plus, X } from "lucide-react";
import { JourneyHeader, QuickContact } from "@/components/journey/journey-controls";
import { useSiteState } from "@/components/providers/site-state";
import type { Vehicle } from "@/lib/content/types";
import { suggestVehicle } from "@/server/estimate";
import { groups, layers, mountRoad, type Group } from "./road-scene";
import { VehicleCard } from "./vehicle-card";
import { fleetHeading, fleetScript } from "./fleet-fonts";
import styles from "./fleet-page.module.css";

function position(group: Group) {
  const [x,y,w,h] = layers[group].box;
  return {
    "--x": x / 15.36 + "cqw",
    "--y": y / 10.24 + "cqh",
    width: w / 15.36 + "cqw",
    height: h / 10.24 + "cqh",
  } as CSSProperties;
}

function groupFor(vehicle: Vehicle): Group {
  const model = vehicle.slug + " " + vehicle.name;
  if (/mercedes/i.test(model)) return "Mercedes";
  if (/urbania/i.test(model)) return "Urbania";
  if (/coach|bharatbenz/i.test(model)) return "Bus";
  switch (vehicle.category) {
    case "muv": return "Innova";
    case "bus": return "Bus";
    case "traveller": return "Travellers";
    case "van": return "Urbania";
    default: return "Cars";
  }
}

function Benefits() {
  return (
    <ul className={styles.features}>
      <li>
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M20 1Q28 7 36 8v10q0 14-16 21Q4 32 4 18V8Q12 7 20 1Z"/>
          <path d="M20 5Q26 9 32 10v8q0 11-12 17Q8 29 8 18v-8Q14 9 20 5Z" fill="none" stroke="ivory"/>
          <path d="m12 19 6 6 11-12" fill="none" stroke="ivory" strokeWidth="3.5"/>
        </svg>
        Safe &amp;<br /> Reliable
      </li>
      <li>
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="12" r="6.5"/><circle cx="6.5" cy="15" r="4.5"/><circle cx="33.5" cy="15" r="4.5"/>
          <path d="M0 31v-5Q1 19 11 22Q7 25 7 31ZM40 31v-5q-1-7-11-4 4 3 4 9ZM9 33v-5c2-10 20-10 22 0v5Z"/>
        </svg>
        Spacious<br /> for Groups
      </li>
      <li>
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="m2 15 7-9h22l7 9-18 21Z"/>
          <path d="M1 15h38M9 6l11 30L31 6M12 15l8-9 8 9" fill="none" stroke="ivory" strokeWidth="1.6"/>
        </svg>
        Premium<br /> Comfort
      </li>
      <li>
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M5 18C5-2 35-2 35 18v6q0 12-15 12" fill="none" stroke="currentColor" strokeWidth="3"/>
          <rect x="2" y="15" width="9" height="13" rx="4"/><rect x="29" y="15" width="9" height="13" rx="4"/>
          <rect x="16" y="33" width="10" height="6" rx="3"/><path d="M14 21q6 6 12 0-1 9-6 9t-6-9Z"/>
        </svg>
        24/7<br /> Support
      </li>
    </ul>
  );
}

function passengerCount(value: string) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 200 ? n : undefined;
}

function VehicleArt({ group }: { group: Group }) {
  return <img className={styles.art} src={`/journey/fleet/reference/${layers[group].image}.webp`} alt="" />;
}

export function FleetPageClient() {
  const { catalog } = useSiteState();
  const vehicles = catalog.vehicles.filter((v) => v.status !== "archived").sort((a, b) => a.seats - b.seats);
  const categories = groups.map((group) => ({
    group,
    entries: vehicles.filter((vehicle) => groupFor(vehicle) === group),
  })).filter(({ group, entries }) => entries.length > 0 || group === "Mercedes");

  const [hovered, setHovered] = useState<Group | null>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const animation = useRef<ReturnType<typeof mountRoad>>(undefined);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function update() {
      setReduced(motion.matches);
      animation.current?.dispose();
      animation.current = !motion.matches && canvas.current ? mountRoad(canvas.current) : undefined;
    }
    update();
    motion.addEventListener("change", update);
    return () => {
      motion.removeEventListener("change", update);
      animation.current?.dispose();
    };
  }, []);

  useEffect(() => { animation.current?.pause(paused); }, [paused, reduced]);

  const [slug, setSlug] = useState("");
  const [party, setParty] = useState("");
  const strip = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const passengers = passengerCount(party);
  const invalidParty = party !== "" && !passengers;
  const current = vehicles.find((v) => v.slug === slug) ?? vehicles[0];
  const recommended = passengers ? suggestVehicle(vehicles, passengers) : null;
  const [featured, setFeatured] = useState<Group | null>(null);
  const active = featured ?? (current && groupFor(current));
  const activeIndex = categories.findIndex(({ group }) => group === active);

  useEffect(() => {
    const list = strip.current;
    const item = list?.children[activeIndex] as HTMLElement | undefined;
    if (list && item) list.scrollLeft = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
  }, [activeIndex]);

  function select(vehicle: Vehicle) {
    if (invalidParty) setParty("");
    setFeatured(null);
    setSlug(vehicle.slug);
  }

  function openDetails(opener: HTMLElement, group?: Group, vehicle?: Vehicle) {
    if (vehicle) select(vehicle);
    else if (group) setFeatured(group);
    trigger.current = opener;
    dialog.current?.showModal();
    closeButton.current?.focus({ preventScroll: true });
  }

  function closeDetails() {
    dialog.current?.close();
    trigger.current?.focus({ preventScroll: true });
    trigger.current = null;
  }

  useEffect(() => {
    if (window.location.hash === "#explore") {
      dialog.current?.showModal();
      closeButton.current?.focus({ preventScroll: true });
    }
  }, []);

  function findRide(value: string) {
    setFeatured(null);
    setParty(value);
    const size = passengerCount(value);
    if (!size) return;
    const match = suggestVehicle(vehicles, size);
    const largest = vehicles.filter((v) => v.status === "active").at(-1);
    setSlug(match?.slug ?? largest?.slug ?? "");
  }

  function browse(step: number) {
    const index = vehicles.indexOf(current);
    select(vehicles[(index + step + vehicles.length) % vehicles.length]);
  }

  function highlight(group: Group) {
    return {
      onPointerEnter: () => setHovered(group),
      onPointerLeave: () => setHovered(null),
      onFocus: () => setHovered(group),
      onBlur: () => setHovered(null),
    };
  }

  function changeGroup(step: number, focus = false) {
    const index = (Math.max(0, activeIndex) + step + categories.length) % categories.length;
    const vehicle = categories[index].entries[0];
    if (vehicle) select(vehicle);
    else setFeatured(categories[index].group);
    if (focus) (strip.current?.children[index] as HTMLButtonElement)?.focus({ preventScroll: true });
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    changeGroup(event.key === "ArrowRight" ? 1 : -1, true);
  }

  return (
    <div data-paused={paused || reduced} className={`gj-theme ${fleetScript.variable} ${fleetHeading.variable} ${styles.page}`}>
      <section className={styles.hero} aria-labelledby="fleet-title">
        <JourneyHeader />
        <p className={styles.motto}>Travel Together...<br /><span>Create Memories...</span></p>
        <div className={styles.copy}>
          <p className={styles.kicker}>Our Fleet</p>
          <h1 id="fleet-title" className={styles.title}>
            <span className={styles.titleMain}>Premium Fleet</span>{" "}
            <span className={styles.titleLine}>
              <span className={styles.titleItalic}>for Your</span>{" "}
              <span className={styles.titleScript}>Journey</span>
              <span className={styles.flourish} aria-hidden="true" />
            </span>
          </h1>
          <p className={styles.lead}>
            From comfortable rides to luxury travel,<br />we have the perfect fleet for every occasion.
          </p>
          <Benefits />
          <div className={styles.heroActions}>
            <button className={styles.btn} type="button" aria-haspopup="dialog" aria-controls="explore"
              onClick={(event) => openDetails(event.currentTarget)}>
              Explore Our Vehicles <span><ChevronRight aria-hidden="true" /></span>
            </button>
            <button className={styles.motion} type="button" onClick={() => setPaused(!paused)}
              aria-label={paused ? "Resume fleet animation" : "Pause fleet animation"}
              title={paused ? "Resume motion" : "Pause motion"}>
              {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className={styles.road} role="group" aria-label="Explore vehicles on the Kerala hill road"
          data-highlight={hovered ?? (slug ? active : undefined)}>
          <canvas className={styles.light} ref={canvas} aria-hidden="true" />
          {categories.map(({ group, entries }) => (
            <button key={group} type="button" data-group={group} style={position(group)}
              aria-haspopup="dialog" aria-controls="explore"
              aria-label={entries.length ? group : `Ask about ${group} availability`}
              {...highlight(group)} onClick={(event) => openDetails(event.currentTarget, group, entries[0])}>
              <VehicleArt group={group} />
              <span className={styles.badge}>{group}</span>
            </button>
          ))}
        </div>

        {categories.length > 0 && (
          <div className={styles.selector} role="group" aria-label="Vehicle categories" onKeyDown={onKey}>
            <button className={styles.arrow} aria-label="Previous category" onClick={() => changeGroup(-1)}>
              <ChevronLeft aria-hidden="true" />
            </button>
            <div className={styles.strip} ref={strip}>
              {categories.map(({ group, entries }) => (
                <button key={group} type="button" data-group={group} aria-pressed={group === active}
                  aria-haspopup="dialog" aria-controls="explore"
                  aria-label={entries.length ? undefined : `Ask about ${group} availability`}
                  {...highlight(group)} onClick={(event) => openDetails(event.currentTarget, group, entries[0])}>
                  <VehicleArt group={group} />
                  <span>{group}</span>
                </button>
              ))}
            </div>
            <button className={styles.arrow} aria-label="Next category" onClick={() => changeGroup(1)}>
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
        )}
        <p className={styles.tagline}>The right ride for every journey</p>
      </section>

      <QuickContact />

      <dialog className={styles.explore} id="explore" ref={dialog} aria-labelledby="explore-title"
        onCancel={(event) => { event.preventDefault(); closeDetails(); }}
        onClick={(event) => { if (event.currentTarget === event.target) closeDetails(); }}>
        <div className={styles.dialogInner}>
          <div className={styles.dialogHeader}>
            <h2 id="explore-title" className={styles.kicker}>Explore our vehicles</h2>
            <button className={styles.dialogClose} ref={closeButton} type="button"
              onClick={closeDetails} aria-label="Close vehicle card"><X aria-hidden="true" /></button>
          </div>
          {featured === "Mercedes" ? (
            <div className={styles.requestedVehicle}>
              <VehicleArt group="Mercedes" />
              <h3>Mercedes</h3>
              <p>Ask our team about availability for your trip.</p>
              <Link href="/contact" className={styles.btn}>Contact us <span><ChevronRight aria-hidden="true" /></span></Link>
            </div>
          ) : current ? (
            <VehicleCard vehicle={current} passengers={passengers} invalidParty={invalidParty}
              browse={browse} paused={paused || reduced} recommended={recommended} onSelect={select}
              onContact={closeDetails}
              controls={
                <div className={styles.dialogControls}>
                  <div className={styles.vehiclePicker}>
                    <label htmlFor="fleet-vehicle">Vehicle</label>
                    <select id="fleet-vehicle" value={current.slug} onChange={(event) => {
                      const vehicle = vehicles.find((entry) => entry.slug === event.target.value);
                      if (vehicle) select(vehicle);
                    }}>
                      {vehicles.map((vehicle) => (
                        <option key={vehicle.slug} value={vehicle.slug}>{vehicle.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.party}>
                    <label htmlFor="fleet-passengers">Travellers</label>
                    <div className={styles.stepper}>
                      <button type="button" aria-label="One fewer traveller" disabled={!passengers || passengers <= 1}
                        onClick={() => findRide(String((passengers ?? 2) - 1))}><Minus aria-hidden="true" /></button>
                      <input id="fleet-passengers" type="number" min={1} max={200} inputMode="numeric" placeholder="e.g. 16"
                        value={party} aria-invalid={invalidParty} aria-describedby={invalidParty ? "party-error" : undefined}
                        onChange={(event) => findRide(event.target.value)} />
                      <button type="button" aria-label="One more traveller" disabled={passengers === 200}
                        onClick={() => findRide(String((passengers ?? 0) + 1))}><Plus aria-hidden="true" /></button>
                    </div>
                  </div>
                  {invalidParty && <p id="party-error" role="alert">Enter a whole number between 1 and 200.</p>}
                </div>
              }
            />
          ) : (
            <p className={styles.requestedVehicle}>Our fleet catalogue is being updated. <Link href="/contact">Contact us for availability.</Link></p>
          )}
        </div>
      </dialog>
    </div>
  );
}
