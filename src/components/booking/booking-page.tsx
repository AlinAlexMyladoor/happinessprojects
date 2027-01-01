"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, BriefcaseBusiness, Building2, CalendarDays, CarFront, Check,
  ChevronLeft, ChevronRight, ClipboardCheck, GraduationCap, Clock3, Flag, Heart, Landmark, Luggage, Mail, MapPin, MoreHorizontal, Phone, Plane, Printer,
  Snowflake, UserRound, Users,
} from "lucide-react";
import { useEnquiry } from "@/components/forms/use-enquiry";
import { VehiclePhoto } from "@/components/fleet/vehicle-photo";
import { JourneyHeader, QuickContact, WhatsAppIcon } from "@/components/journey/journey-controls";
import { useSiteState } from "@/components/providers/site-state";
import type { Vehicle } from "@/lib/content/types";
import { normalisePhone } from "@/lib/phone-client";
import { inr } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import type { EstimateResult } from "@/server/estimate";
import styles from "./booking.module.css";

const steps = [
  { label: "Trip details", title: "Tell us about your trip", icon: MapPin },
  { label: "Choose vehicle", title: "Select your vehicle", icon: CarFront },
  { label: "Your details", title: "Your contact details", icon: UserRound },
  { label: "Review", title: "Review your request", icon: ClipboardCheck },
];

const tripTypes = [
  { label: "Airport transfer", icon: Plane },
  { label: "Outstation tour", icon: Luggage },
  { label: "Corporate trip", icon: BriefcaseBusiness },
  { label: "Wedding", icon: Heart },
  { label: "School trip", icon: GraduationCap },
  { label: "Pilgrimage", icon: Landmark },
  { label: "City transfer", icon: Building2 },
  { label: "Other", icon: MoreHorizontal },
];

const vehiclesPerPage = 3;
const bookingDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
const displayDate = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", dateStyle: "medium" });
const formatDate = (date: string) => displayDate.format(new Date(`${date}T00:00:00Z`));

function Field({ label, children, optional, icon: Icon }: { label: string; children: ReactNode; optional?: boolean; icon?: typeof MapPin }) {
  return (
    <label className={styles.field}>
      <span>{Icon && <Icon aria-hidden="true" />}{label}{optional && <small>Optional</small>}</span>
      {children}
    </label>
  );
}

function DetailRows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className={styles.details}>
      {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}

function VehicleChoice({ vehicle, checked, choose }: { vehicle: Vehicle; checked: boolean; choose: () => void }) {
  const details = useRef<HTMLDialogElement>(null);
  const title = useId();
  const amenities = [...new Set(vehicle.amenities.map((amenity) => amenity.trim()).filter(Boolean))];
  const airConditioning = vehicle.airConditioned == null
    ? "Confirm with our team"
    : vehicle.airConditioned ? "Air-conditioned cabin" : "Non-air-conditioned cabin";
  const luggage = vehicle.luggage?.trim();
  const idealFor = vehicle.suitableFor[0];

  const rate = vehicle.startingPrice && !vehicle.startingPrice.illustrative
    ? `From ${inr(vehicle.startingPrice.amount)}`
    : "Price on request";
  return (
    <div className={styles.vehicleCard}>
      <label className={styles.vehicleChoice}>
        <input type="checkbox" name="vehicle" checked={checked} onChange={choose} aria-label={vehicle.name} />
        <span className={styles.vehiclePhoto}><VehiclePhoto vehicle={vehicle} /></span>
        <span className={styles.choiceCheck} aria-hidden="true"><Check /></span>
        <span className={styles.vehicleInfo}>
          <strong>{vehicle.name}</strong>
          <span className={styles.vehicleSeats}><Users aria-hidden="true" /> {vehicle.seats} passengers</span>
          <span className={styles.vehicleHighlights}>
            {amenities.slice(0, 2).map((amenity) => <span key={amenity}>{amenity}</span>)}
            {idealFor && <span className={styles.vehicleUse}>Ideal for · {idealFor}</span>}
            {!amenities.length && !idealFor && <span>{airConditioning}</span>}
          </span>
          <span className={styles.vehicleFacts}>
            <span><Snowflake aria-hidden="true" /><span>{vehicle.airConditioned == null ? "Confirm A/C" : vehicle.airConditioned ? "Air-conditioned" : "Non-A/C"}</span></span>
            <span><Luggage aria-hidden="true" /><span>{luggage || "Share your bag count"}</span></span>
          </span>
          <span className={styles.rate}>{rate}</span>
        </span>
      </label>
      <button type="button" className={styles.vehicleDetails} aria-label={`View specs for ${vehicle.name}`} onClick={() => details.current?.showModal()}>Specs</button>
      <dialog className={styles.vehicleDialog} ref={details} aria-labelledby={title}>
        <h3 id={title}>{vehicle.name}</h3>
        <DetailRows rows={[
          ["Passengers", String(vehicle.seats)],
          ["Air conditioning", airConditioning],
          ["Luggage", luggage || "Share your bag count"],
          ...(vehicle.suitableFor.length ? [["Ideal for", vehicle.suitableFor.join(", ")] as [string, string]] : []),
          ...(amenities.length ? [["Amenities", amenities.join(", ")] as [string, string]] : []),
          ["Rate", rate],
        ]} />
        <button type="button" className={styles.secondary} onClick={() => details.current?.close()}>Close</button>
      </dialog>
    </div>
  );
}

function JourneyRouteIcon() {
  return (
    <svg className={styles.previewIcon} viewBox="5 3 38 41" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M13 16a7 7 0 0 0-7 7c0 4.5 5 11.5 6.3 13a.9.9 0 0 0 1.4 0C15 34.5 20 27.5 20 23a7 7 0 0 0-7-7Zm0 3.2a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6ZM37 4a5 5 0 0 0-5 5c0 3.2 3.5 8.2 4.4 9.3a.8.8 0 0 0 1.2 0C38.5 17.2 42 12.2 42 9a5 5 0 0 0-5-5Zm0 2.3a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4Z" />
      <path d="M14 39c3.2 5.8 8.8 4.1 12.2.5 4.2-4.5 1.3-11.3 3.3-16.3 1-2.6 3.4-3.7 5-4.1" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function BookingPage({ preferredVehicle }: { preferredVehicle: string }) {
  const { catalog } = useSiteState();
  const { settings } = catalog;
  const { state, submit, reset } = useEnquiry();
  const [step, setStep] = useState(0);
  const [vehiclePage, setVehiclePage] = useState(0);
  const [trip, setTrip] = useState({ tripType: tripTypes[0].label, pickup: "", destination: "", startDate: "", endDate: "", passengers: "" });
  const [contact, setContact] = useState({ name: "", phone: "", email: "", message: "", website: "" });
  const [selectedSlug, setSelectedSlug] = useState<string | null>(preferredVehicle || null);
  const [estimateResponse, setEstimateResponse] = useState<{ request: string; estimate: EstimateResult | null }>();
  const heading = useRef<HTMLHeadingElement>(null);
  const recommendation = useRef<HTMLInputElement>(null);
  const focusHeading = useRef(false);
  const inFlight = useRef(false);
  const sending = state.status === "sending";
  const done = state.status === "done" || state.status === "preview";

  const passengers = Number(trip.passengers);
  const vehicles = catalog.vehicles.filter((v) => v.status === "active" && v.seats >= passengers)
    .sort((a, b) => a.seats - b.seats || a.name.localeCompare(b.name));
  const vehicle = vehicles.find((v) => v.slug === selectedSlug);
  const pageCount = Math.ceil(vehicles.length / vehiclesPerPage);
  const firstVehicle = Math.min(vehiclePage * vehiclesPerPage, Math.max(0, vehicles.length - vehiclesPerPage));
  const displayedVehicles = vehicles.slice(firstVehicle, firstVehicle + vehiclesPerPage);
  const chosen = selectedSlug === "" || !!vehicle;
  const normalizedDestination = trip.destination.trim().toLowerCase();
  const destination = catalog.destinations.find((d) => d.name.toLowerCase() === normalizedDestination || d.slug === normalizedDestination);
  const days = trip.endDate ? Math.max(1, (Date.parse(trip.endDate) - Date.parse(trip.startDate)) / 86_400_000) : 1;
  // The estimator measures distances from Thrissur and only supports listed destinations.
  const estimateRequest = step === 3 && !done && vehicle && destination && trip.pickup.trim().toLowerCase() === "thrissur"
    && days <= 30 && passengers <= 60
    ? JSON.stringify({ destination: destination.slug, vehicle: vehicle.slug, days, passengers, roundTrip: !!trip.endDate })
    : "";
  const estimate = estimateResponse?.request === estimateRequest ? estimateResponse.estimate : undefined;

  useEffect(() => {
    if (!estimateRequest) return;
    const controller = new AbortController();
    async function loadEstimate() {
      try {
        const response = await fetch("/api/estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: estimateRequest,
          signal: controller.signal,
        });
        const result = response.ok ? await response.json() as EstimateResult : null;
        if (!controller.signal.aborted) {
          setEstimateResponse({ request: estimateRequest, estimate: result?.ok && !result.demoRates ? result : null });
        }
      } catch {
        if (!controller.signal.aborted) setEstimateResponse({ request: estimateRequest, estimate: null });
      }
    }
    void loadEstimate();
    return () => controller.abort();
  }, [estimateRequest]);

  useEffect(() => {
    if (!focusHeading.current && !done) return;
    focusHeading.current = false;
    heading.current?.focus();
  }, [step, done]);

  function goTo(next: number) {
    if (inFlight.current || next === step) return;
    reset();
    if (next === 1) {
      const index = vehicles.findIndex((option) => option.slug === selectedSlug);
      setVehiclePage(Math.floor(Math.max(0, index) / vehiclesPerPage));
    }
    focusHeading.current = true;
    setStep(next);
  }

  function updateTrip(key: keyof typeof trip, value: string) {
    setTrip((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || done) return;
    const form = event.currentTarget;

    function reportError(input: HTMLInputElement | HTMLSelectElement | null, error: string) {
      if (!input) return;
      input.setCustomValidity(error);
      input.reportValidity();
      input.setCustomValidity("");
    }

    function validate(name: string, error: string) {
      const input = form.elements.namedItem(name);
      if (input instanceof HTMLInputElement) reportError(input, error);
    }

    if (step === 0) {
      if (trip.pickup.trim().length < 2) return validate("pickup", "Enter your pickup location.");
      if (trip.destination.trim().length < 2) return validate("destination", "Enter your destination.");
      if (trip.endDate && trip.endDate < trip.startDate) return validate("endDate", "Choose a return date on or after pickup.");
    }
    if (step === 1 && !chosen) {
      return reportError(recommendation.current, "Choose a vehicle or ask our team to help.");
    }
    if (step === 2) {
      if (contact.name.trim().length < 2) return validate("name", "Enter your full name.");
      if (!normalisePhone(contact.phone)) return validate("phone", "Enter a valid Indian mobile number.");
      if (contact.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) {
        return validate("email", "Enter a valid email address.");
      }
    }
    if (step < 3) return goTo(step + 1);

    inFlight.current = true;
    void submit({
      kind: "VEHICLE",
      source: "booking",
      ...trip,
      pickup: trip.pickup.trim(),
      destination: trip.destination.trim(),
      passengers,
      vehicleSlug: vehicle?.slug,
      name: contact.name.trim(),
      phone: contact.phone.trim(),
      email: contact.email.trim(),
      message: contact.message.trim(),
      website: contact.website,
      estimateTotal: estimate?.total,
    }).finally(() => { inFlight.current = false; });
  }

  const tripRows: [string, string][] = [
    ["Trip type", trip.tripType],
    ["Pickup", trip.pickup.trim()],
    ["Destination", trip.destination.trim()],
    ["Pickup date", trip.startDate ? formatDate(trip.startDate) : "To be selected"],
    ...(trip.endDate ? [["Return date", formatDate(trip.endDate)] as [string, string]] : []),
    ["Passengers", trip.passengers],
  ];
  const StepIcon = step === 0 ? Plane : steps[step].icon;
  const routeReady = trip.pickup.trim() && trip.destination.trim();
  const vehicleName = vehicle?.name ?? "Help me choose";
  const reference = state.status === "done" ? state.ref : undefined;
  const acknowledgementRows: [string, string][] = [
    ["Customer name", contact.name.trim()],
    ["Phone number", contact.phone.trim()],
    ["Trip type", trip.tripType],
    ["Vehicle", vehicleName],
    ["Pickup location", trip.pickup.trim()],
    ["Destination", trip.destination.trim()],
    ["Pickup date", trip.startDate ? formatDate(trip.startDate) : ""],
    ["Return date", trip.endDate ? formatDate(trip.endDate) : "One way"],
    ["Passengers", trip.passengers],
    ...(contact.email.trim() ? [["Email", contact.email.trim()] as [string, string]] : []),
  ];
  const whatsappMessage = [
    "Hello Happiness Project, I’d like a quote for this trip.",
    ...(reference ? [`Request reference: ${reference}`] : []),
    ...acknowledgementRows.map(([label, value]) => `${label}: ${value}`),
    ...(contact.message.trim() ? [`Notes: ${contact.message.trim()}`] : []),
  ].join("\n");

  return (
    <div className={`gj-theme ${styles.page}`} data-vehicle-step={step === 1 && !done ? "" : undefined}>
      <JourneyHeader disableHover />
      <section className={styles.hero} aria-labelledby="booking-title">
        <div className={styles.heroInner}>
          <div className={styles.heroTitle}>
            <span className={styles.flight} aria-hidden="true"><Plane /></span>
            <h1 id="booking-title">Book your <em>journey</em></h1>
          </div>
          <p>Choose a vehicle for your trip and request a personalised quote.</p>
          <Link href="/fleet" className={styles.backLink} aria-label="Explore the fleet" title="Explore the fleet"><ArrowLeft aria-hidden="true" /> <span>Explore the fleet</span></Link>
        </div>
      </section>

      <div className={styles.container}>
        {state.status === "done" || state.status === "preview" ? (
          <section className={styles.receipt} aria-labelledby="request-title">
            <img className={styles.letterhead} src="/journey/booking/letterhead.webp" alt="Happiness Project letterhead" />
            <div className={styles.letterheadContact}>
              {settings.phoneE164 && <a href={`tel:${settings.phoneE164}`}><Phone aria-hidden="true" /> {settings.phoneDisplay}</a>}
              {settings.email && <a href={`mailto:${settings.email}`}><Mail aria-hidden="true" /> {settings.email}</a>}
            </div>
            <div className={styles.receiptBody}>
              <div className={styles.receiptHeading}>
                <h2 ref={heading} tabIndex={-1} id="request-title">Booking acknowledgement</h2>
                {reference && <p className={styles.reference}>Request reference <strong>{reference}</strong></p>}
              </div>
              <p className={styles.receiptStatus} role="status">{state.status === "preview" ? "Booking preview complete" : "Request received"}</p>
              <DetailRows rows={acknowledgementRows} />
              <p className={styles.receiptNote}>
                {state.status === "preview" && <span className={styles.previewReceiptNotice}>This is a local preview. Your request was neither saved nor sent. </span>}
                Your trip will be confirmed only after our team calls you and confirms availability and the final quote.
              </p>
            </div>
            <div className={styles.receiptActions}>
              <button type="button" className={styles.primary} onClick={() => window.print()}><Printer aria-hidden="true" /> Print acknowledgement</button>
              {settings.whatsappE164 && (
                <a className={styles.secondary} href={whatsappLink(settings.whatsappE164, whatsappMessage)} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon /> WhatsApp enquiry
                </a>
              )}
              <Link href="/fleet" className={styles.secondary}>Back to fleet <ArrowRight aria-hidden="true" /></Link>
            </div>
          </section>
        ) : (
          <>
            <ol className={styles.steps} aria-label="Booking progress">
              {steps.map(({ label, icon: Icon }, index) => (
                <li key={label} aria-current={index === step ? "step" : undefined} data-complete={index < step}>
                  <span className={styles.stepIcon}>{index < step ? <Check aria-hidden="true" /> : <Icon aria-hidden="true" />}</span>
                  {label}
                </li>
              ))}
            </ol>

            <div className={styles.layout}>
              <form id="booking-form" className={styles.panel} aria-labelledby="booking-step-heading" onSubmit={handleSubmit} aria-busy={sending}>
                <div className={styles.panelHeading}>
                  <span className={styles.headingIcon}><StepIcon aria-hidden="true" /></span>
                  <h2 id="booking-step-heading" tabIndex={-1} ref={heading}>{steps[step].title}</h2>
                </div>

                <div className={styles.stepContent} key={step}>
                  {step === 0 && (
                    <>
                      <fieldset className={`${styles.choices} ${styles.tripOptions}`}>
                        <legend><Luggage aria-hidden="true" /> Trip type</legend>
                        <div className={styles.tripTypes}>
                          {tripTypes.map(({ label, icon: Icon }) => (
                            <label key={label} className={styles.tripChoice}>
                              <input type="radio" name="tripType" checked={trip.tripType === label} onChange={() => updateTrip("tripType", label)} />
                              <Icon aria-hidden="true" />
                              {label}
                              <span className={styles.tripCheck} aria-hidden="true"><Check /></span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <div className={styles.tripSelect}>
                        <Field label="Trip type" icon={Luggage}>
                          <select aria-label="Trip type" value={trip.tripType} onChange={(e) => updateTrip("tripType", e.target.value)}>
                            {tripTypes.map(({ label }) => <option key={label}>{label}</option>)}
                          </select>
                        </Field>
                      </div>
                      <div className={`${styles.fields} ${styles.routeFields}`}>
                        <Field label="Pickup location" icon={MapPin}>
                          <input name="pickup" required minLength={2} maxLength={120} placeholder="e.g. Thrissur" value={trip.pickup} onChange={(e) => updateTrip("pickup", e.target.value)} />
                        </Field>
                        <Field label="Destination" icon={Flag}>
                          <input name="destination" list="booking-destinations" required minLength={2} maxLength={120} placeholder="e.g. Munnar" value={trip.destination} onChange={(e) => updateTrip("destination", e.target.value)} />
                          <datalist id="booking-destinations">
                            {catalog.destinations.map(({ slug, name }) => <option key={slug} value={name} />)}
                          </datalist>
                        </Field>
                        <Field label="Passengers" icon={Users}>
                          <input name="passengers" type="number" inputMode="numeric" required min={1} max={200} placeholder="e.g. 4" value={trip.passengers} onChange={(e) => updateTrip("passengers", e.target.value)} />
                        </Field>
                      </div>
                      <div className={styles.dates}>
                        <Field label="Pickup date" icon={CalendarDays}>
                          <input name="startDate" type="date" min={bookingDate.format(new Date())} max="9999-12-31" required value={trip.startDate} onChange={(e) => updateTrip("startDate", e.target.value)} />
                        </Field>
                        <Field label="Return date" icon={Clock3} optional>
                          <input name="endDate" type="date" min={trip.startDate || bookingDate.format(new Date())} max="9999-12-31" value={trip.endDate} onChange={(e) => updateTrip("endDate", e.target.value)} />
                        </Field>
                      </div>
                    </>
                  )}

                  {step === 1 && (
                    <>
                      <fieldset className={`${styles.choices} ${styles.vehiclePicker}`}>
                        <legend className="sr-only">Vehicle preference</legend>
                        {pageCount > 1 && (
                          <div className={styles.pager} role="group" aria-label="Browse vehicles">
                            <button type="button" aria-label="Previous vehicles" aria-disabled={vehiclePage === 0}
                              onClick={() => setVehiclePage((current) => Math.max(0, current - 1))}><ChevronLeft aria-hidden="true" /></button>
                            <span aria-live="polite">{firstVehicle + 1}–{firstVehicle + displayedVehicles.length} of {vehicles.length}</span>
                            <button type="button" aria-label="Next vehicles" aria-disabled={vehiclePage >= pageCount - 1}
                              onClick={() => setVehiclePage((current) => Math.min(pageCount - 1, current + 1))}><ChevronRight aria-hidden="true" /></button>
                          </div>
                        )}
                        {displayedVehicles.length ? (
                          <div className={styles.vehicleGrid}>
                            {displayedVehicles.map((option) => (
                              <VehicleChoice key={option.slug} vehicle={option} checked={selectedSlug === option.slug}
                                choose={() => setSelectedSlug((current) => current === option.slug ? null : option.slug)} />
                            ))}
                          </div>
                        ) : <p className={styles.intro}>Ask our team to suggest a vehicle for your group.</p>}
                        <div className={styles.vehicleOptions}>
                          <label className={styles.recommend}>
                            <input ref={recommendation} type="checkbox" name="vehicle" checked={selectedSlug === ""} onChange={() => setSelectedSlug((current) => current === "" ? null : "")} />
                            <CarFront aria-hidden="true" />
                            <strong>Help me choose</strong>
                            <span className={styles.choiceCheck} aria-hidden="true"><Check /></span>
                          </label>
                          {displayedVehicles.length > 0 && (
                            <button type="button" className={styles.clearVehicle} disabled={!vehicle} onClick={() => setSelectedSlug(null)}>Clear selection</button>
                          )}
                        </div>
                      </fieldset>
                    </>
                  )}

                  {step === 2 && (
                    <>
                      <div className={styles.fields}>
                        <Field label="Full name">
                          <input name="name" autoComplete="name" required minLength={2} maxLength={80} value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
                        </Field>
                        <Field label="Mobile number">
                          <input name="phone" type="tel" autoComplete="tel" required maxLength={32} placeholder="+91" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
                        </Field>
                      </div>
                      <Field label="Email address" optional>
                        <input name="email" type="email" autoComplete="email" maxLength={120} placeholder="you@example.com" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
                      </Field>
                      <Field label="Special requests or notes" optional>
                        <textarea name="message" rows={3} maxLength={1500} placeholder="Pickup time, luggage, additional stops or accessibility needs" value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} />
                      </Field>
                      <input hidden name="website" tabIndex={-1} autoComplete="off" value={contact.website} onChange={(e) => setContact({ ...contact, website: e.target.value })} />
                    </>
                  )}

                  {step === 3 && (
                    <>
                      <div className={styles.review}>
                        <section>
                          <h3>Trip summary</h3>
                          <DetailRows rows={tripRows} />
                        </section>
                        <section>
                          <h3>Vehicle and contact</h3>
                          <div className={styles.reviewVehicle}>
                            {vehicle ? <VehiclePhoto vehicle={vehicle} /> : <CarFront aria-hidden="true" />}
                            <div><strong>{vehicleName}</strong>{vehicle && <small>{vehicle.seats} passengers</small>}</div>
                          </div>
                          <DetailRows rows={[
                            ["Name", contact.name.trim()],
                            ["Mobile", contact.phone.trim()],
                            ...(contact.email.trim() ? [["Email", contact.email.trim()] as [string, string]] : []),
                            ...(contact.message.trim() ? [["Notes", contact.message.trim()] as [string, string]] : []),
                          ]} />
                        </section>
                      </div>
                      <section className={styles.quote} aria-labelledby="quote-heading">
                        <h3 id="quote-heading">Estimated price</h3>
                        {estimate ? (
                          <>
                            <p className={styles.total}>Estimated total <strong>{inr(estimate.total)}</strong></p>
                            <details className={styles.breakdown}>
                              <summary>Price breakdown</summary>
                              <DetailRows rows={estimate.lines.map(({ label, amount }) => [label, inr(amount)])} />
                              <p className={styles.intro}>Our team will confirm the final quote. Tolls, parking, permits and other applicable costs may be extra.</p>
                            </details>
                          </>
                        ) : (
                          <p role="status">{estimateRequest && estimate === undefined
                            ? "Checking the rate for your trip…"
                            : "Price on request. Our team will confirm the fare and vehicle availability."}</p>
                        )}
                      </section>
                      {state.status === "error" && (
                        <div className={styles.error} role="alert">
                          <p>{state.message}</p>
                          {Object.values(state.fields).map((error, index) => <p key={index}>{error}</p>)}
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className={styles.actions}>
                  {step > 0 && <button type="button" className={styles.secondary} disabled={sending} onClick={() => goTo(step - 1)}><ArrowLeft aria-hidden="true" /> Back</button>}
                  {step < 3 ? (
                    <button key={step} type="submit" className={styles.primary}>
                      {["Choose vehicle", "Your details", "Review request"][step]}
                      <span className={styles.actionIcon}><ArrowRight aria-hidden="true" /></span>
                    </button>
                  ) : (
                    <button key="send" type="submit" className={styles.primary} disabled={sending}>
                      {sending ? "Sending request…" : "Send booking request"} <Check aria-hidden="true" />
                    </button>
                  )}
                </div>
              </form>

              <aside className={styles.sidebar} aria-labelledby="trip-preview-title">
                <div className={styles.preview}>
                  <div className={styles.previewHeading}>
                    <JourneyRouteIcon />
                    <h2 id="trip-preview-title">Your journey</h2>
                  </div>
                  {routeReady ? (
                    <>
                      <div className={styles.route}><span>{trip.pickup.trim()}</span><span>{trip.destination.trim()}</span></div>
                      <div className={styles.previewMeta}>
                        {trip.startDate && <p><CalendarDays aria-hidden="true" /> {formatDate(trip.startDate)}{trip.endDate && trip.endDate >= trip.startDate ? ` – ${formatDate(trip.endDate)}` : ""}</p>}
                        {passengers > 0 && <p><Users aria-hidden="true" /> {passengers} {passengers === 1 ? "passenger" : "passengers"}</p>}
                      </div>
                    </>
                  ) : <p className={styles.routeHint}>Add your pickup and destination to see your route here.</p>}
                  <div className={styles.previewVehicle}>
                    <CarFront aria-hidden="true" />
                    <span><small>Vehicle preference</small><strong>{vehicle || selectedSlug === "" ? vehicleName : "Choose a vehicle"}</strong></span>
                    {step === 0 && (
                      <button type="submit" form="booking-form" aria-label="Continue to vehicle preference">
                        <ChevronRight aria-hidden="true" />
                      </button>
                    )}
                    {step > 1 && (
                      <button type="button" aria-label="Change vehicle preference" disabled={sending} onClick={() => goTo(1)}>
                        <ChevronRight aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
                <div className={styles.support}>
                  <h3>Need a hand?</h3>
                  {settings.phoneE164 && <a href={`tel:${settings.phoneE164}`}><Phone aria-hidden="true" /> {settings.phoneDisplay || "Call our team"}</a>}
                  {settings.whatsappE164 && (
                    <a href={whatsappLink(settings.whatsappE164, step === 3 ? whatsappMessage : "Hello Happiness Projects, I’d like help planning a vehicle booking.")}
                      target="_blank" rel="noopener noreferrer">
                      <WhatsAppIcon /> <span>{step === 3 ? "Send enquiry on WhatsApp" : "Chat on WhatsApp"}</span><ChevronRight aria-hidden="true" />
                    </a>
                  )}
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
      <QuickContact />
    </div>
  );
}
