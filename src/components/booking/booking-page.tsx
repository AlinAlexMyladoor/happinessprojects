"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, BriefcaseBusiness, Building2, CalendarDays, CarFront, Check,
  ChevronLeft, ChevronRight, ClipboardCheck, GraduationCap, Heart, Landmark, Map, MapPin, Phone, Plane, Printer,
  Route, UserRound, Users,
} from "lucide-react";
import { useEnquiry } from "@/components/forms/use-enquiry";
import { VehiclePhoto } from "@/components/fleet/vehicle-photo";
import { JourneyHeader, WhatsAppIcon } from "@/components/journey/journey-controls";
import { useSiteState } from "@/components/providers/site-state";
import type { Vehicle } from "@/lib/content/types";
import { normalisePhone } from "@/lib/phone-client";
import { inr } from "@/lib/utils";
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
  { label: "Outstation tour", icon: Map },
  { label: "Corporate trip", icon: BriefcaseBusiness },
  { label: "Wedding", icon: Heart },
  { label: "School trip", icon: GraduationCap },
  { label: "Pilgrimage", icon: Landmark },
  { label: "City transfer", icon: Building2 },
  { label: "Other", icon: Route },
];

const vehiclesPerPage = 3;
const reviewSections = ["Trip", "Contact", "Price"] as const;

const bookingDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
const displayDate = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", dateStyle: "medium" });
const formatDate = (date: string) => displayDate.format(new Date(`${date}T00:00:00Z`));

function Field({ label, children, optional }: { label: string; children: ReactNode; optional?: boolean }) {
  return (
    <label className={styles.field}>
      <span>{label}{optional && <small>Optional</small>}</span>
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
  const amenities = [...new Set([
    ...(vehicle.airConditioned ? ["Air conditioning"] : []),
    ...vehicle.amenities,
  ])].slice(0, 3);

  return (
    <label className={styles.vehicleChoice}>
      <input type="radio" name="vehicle" checked={checked} onChange={choose} aria-label={vehicle.name} />
      <span className={styles.vehiclePhoto}><VehiclePhoto vehicle={vehicle} /></span>
      <span className={styles.choiceCheck} aria-hidden="true"><Check /></span>
      <span className={styles.vehicleInfo}>
        <strong>{vehicle.name}</strong>
        <span className={styles.vehicleSeats}><Users aria-hidden="true" /> {vehicle.seats} passengers</span>
        {!!amenities.length && <span className={styles.amenities}>{amenities.map((amenity) => <span key={amenity}>{amenity}</span>)}</span>}
        <span className={styles.rate}>{vehicle.startingPrice && !vehicle.startingPrice.illustrative
          ? `From ${inr(vehicle.startingPrice.amount)}`
          : "Price on request"}</span>
      </span>
    </label>
  );
}

export function BookingPage({ preferredVehicle }: { preferredVehicle: string }) {
  const { catalog, openWhatsappPreview } = useSiteState();
  const { settings } = catalog;
  const { state, submit, reset } = useEnquiry();
  const [step, setStep] = useState(0);
  const [vehiclePage, setVehiclePage] = useState(0);
  const [reviewSection, setReviewSection] = useState<(typeof reviewSections)[number]>("Trip");
  const [trip, setTrip] = useState({ tripType: "", pickup: "", destination: "", startDate: "", endDate: "", passengers: "" });
  const [contact, setContact] = useState({ name: "", phone: "", email: "", message: "", website: "" });
  const [selectedSlug, setSelectedSlug] = useState<string | null>(preferredVehicle || null);
  const [estimateResponse, setEstimateResponse] = useState<{ request: string; estimate: EstimateResult | null }>();
  const heading = useRef<HTMLHeadingElement>(null);
  const tripPicker = useRef<HTMLSelectElement>(null);
  const firstTripType = useRef<HTMLInputElement>(null);
  const recommendation = useRef<HTMLInputElement>(null);
  const focusHeading = useRef(false);
  const inFlight = useRef(false);
  const sending = state.status === "sending";
  const done = state.status === "done";

  const passengers = Number(trip.passengers);
  const vehicles = catalog.vehicles.filter((v) => v.status === "active" && v.seats >= passengers)
    .sort((a, b) => a.seats - b.seats || a.name.localeCompare(b.name));
  const vehicle = vehicles.find((v) => v.slug === selectedSlug);
  const pageCount = Math.ceil(vehicles.length / vehiclesPerPage);
  const visibleVehicles = vehicles.slice(vehiclePage * vehiclesPerPage, (vehiclePage + 1) * vehiclesPerPage);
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
    heading.current?.focus({ preventScroll: true });
  }, [step, done]);

  function goTo(next: number) {
    if (inFlight.current || next === step) return;
    reset();
    if (next === 1) {
      const index = vehicles.findIndex((option) => option.slug === selectedSlug);
      setVehiclePage(Math.floor(Math.max(0, index) / vehiclesPerPage));
    }
    if (next === 3) setReviewSection("Trip");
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
      if (!trip.tripType) {
        const control = tripPicker.current?.getClientRects().length ? tripPicker.current : firstTripType.current;
        return reportError(control, "Choose your trip type.");
      }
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
  const routeReady = trip.pickup.trim() && trip.destination.trim();
  const vehicleName = vehicle?.name ?? "Help me choose";
  const whatsappMessage = [
    "Hello Happiness Projects, I’d like a quote for this trip.",
    ...tripRows.map(([label, value]) => `${label}: ${value}`),
    `Vehicle: ${vehicleName}`,
    ...(contact.message.trim() ? [`Notes: ${contact.message.trim()}`] : []),
  ].join("\n");

  return (
    <div className={`gj-theme ${styles.page}`}>
      <JourneyHeader />
      <section className={styles.hero} aria-labelledby="booking-title">
        <div className={styles.heroInner}>
          <Link href="/fleet" className={styles.backLink}><ArrowLeft aria-hidden="true" /> Explore the fleet</Link>
          <h1 id="booking-title">Book your <em>journey</em></h1>
          <p>Choose a vehicle for your trip and request a personalised quote.</p>
        </div>
      </section>

      <div className={styles.container}>
        {state.status === "done" ? (
          <section className={styles.receipt} aria-labelledby="request-title">
            <span className={styles.successIcon}><Check aria-hidden="true" /></span>
            <h2 ref={heading} tabIndex={-1} id="request-title">Booking request received</h2>
            <p>Our team will contact you to confirm availability and share your quote.</p>
            <p className={styles.reference} role="status">Request reference <strong>{state.ref}</strong></p>
            <DetailRows rows={[...tripRows, ["Vehicle preference", vehicleName]]} />
            <div className={styles.receiptActions}>
              <button type="button" className={styles.primary} onClick={() => window.print()}><Printer aria-hidden="true" /> Print <span className={styles.printLabel}>acknowledgement</span></button>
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
              <form className={styles.panel} aria-labelledby="booking-step-heading" onSubmit={handleSubmit} aria-busy={sending}>
                <h2 id="booking-step-heading" tabIndex={-1} ref={heading}>{steps[step].title}</h2>

                <div className={styles.stepContent} key={step}>
                  {step === 0 && (
                    <>
                      <fieldset className={`${styles.choices} ${styles.tripTypeCards}`}>
                        <legend>Trip type</legend>
                        <div className={styles.tripTypes}>
                          {tripTypes.map(({ label, icon: Icon }, index) => (
                            <label key={label} className={styles.tripChoice}>
                              <input ref={index === 0 ? firstTripType : undefined} type="radio" name="tripType" checked={trip.tripType === label} onChange={() => updateTrip("tripType", label)} />
                              <Icon aria-hidden="true" />
                              {label}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <div className={styles.tripTypeSelect}>
                        <Field label="Trip type">
                          <select ref={tripPicker} value={trip.tripType} onChange={(e) => updateTrip("tripType", e.target.value)}>
                            <option value="">Choose a trip type</option>
                            {tripTypes.map(({ label }) => <option key={label}>{label}</option>)}
                          </select>
                        </Field>
                      </div>
                      <div className={`${styles.fields} ${styles.routeFields}`}>
                        <Field label="Pickup location">
                          <input name="pickup" required minLength={2} maxLength={120} placeholder="e.g. Thrissur" value={trip.pickup} onChange={(e) => updateTrip("pickup", e.target.value)} />
                        </Field>
                        <Field label="Destination">
                          <input name="destination" list="booking-destinations" required minLength={2} maxLength={120} placeholder="e.g. Munnar" value={trip.destination} onChange={(e) => updateTrip("destination", e.target.value)} />
                          <datalist id="booking-destinations">
                            {catalog.destinations.map(({ slug, name }) => <option key={slug} value={name} />)}
                          </datalist>
                        </Field>
                        <Field label="Passengers">
                          <input name="passengers" type="number" inputMode="numeric" required min={1} max={200} placeholder="e.g. 4" value={trip.passengers} onChange={(e) => updateTrip("passengers", e.target.value)} />
                        </Field>
                      </div>
                      <div className={styles.dates}>
                        <Field label="Pickup date">
                          <input name="startDate" type="date" min={bookingDate.format(new Date())} max="9999-12-31" required value={trip.startDate} onChange={(e) => updateTrip("startDate", e.target.value)} />
                        </Field>
                        <Field label="Return date" optional>
                          <input name="endDate" type="date" min={trip.startDate || bookingDate.format(new Date())} max="9999-12-31" value={trip.endDate} onChange={(e) => updateTrip("endDate", e.target.value)} />
                        </Field>
                      </div>
                    </>
                  )}

                  {step === 1 && (
                    <>
                      <fieldset className={styles.choices}>
                        <legend className="sr-only">Vehicle preference</legend>
                        {pageCount > 1 && (
                          <div className={styles.pager} role="group" aria-label="Browse vehicles">
                            <button type="button" aria-label="Previous vehicles" aria-disabled={vehiclePage === 0}
                              onClick={() => setVehiclePage((current) => Math.max(0, current - 1))}><ChevronLeft aria-hidden="true" /></button>
                            <span aria-live="polite">Page {vehiclePage + 1} of {pageCount}</span>
                            <button type="button" aria-label="Next vehicles" aria-disabled={vehiclePage >= pageCount - 1}
                              onClick={() => setVehiclePage((current) => Math.min(pageCount - 1, current + 1))}><ChevronRight aria-hidden="true" /></button>
                          </div>
                        )}
                        {!!visibleVehicles.length && (
                          <div className={styles.vehicles}>
                            {visibleVehicles.map((option) => (
                              <VehicleChoice key={option.slug} vehicle={option} checked={selectedSlug === option.slug} choose={() => setSelectedSlug(option.slug)} />
                            ))}
                          </div>
                        )}
                        <label className={styles.recommend}>
                          <input ref={recommendation} type="radio" name="vehicle" checked={selectedSlug === ""} onChange={() => setSelectedSlug("")} />
                          <CarFront aria-hidden="true" />
                          <span><strong>Help me choose</strong><small>Ask our team to suggest a vehicle.</small></span>
                          <span className={styles.choiceCheck} aria-hidden="true"><Check /></span>
                        </label>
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
                      <div className={styles.reviewSections} role="group" aria-label="Review sections">
                        {reviewSections.map((section) => (
                          <button key={section} type="button" aria-pressed={reviewSection === section}
                            onClick={() => setReviewSection(section)}>{section}</button>
                        ))}
                      </div>
                      <div className={styles.review}>
                        <section data-review-active={reviewSection === "Trip"}>
                          <h3>Trip summary</h3>
                          <DetailRows rows={tripRows} />
                        </section>
                        <section data-review-active={reviewSection === "Contact"}>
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
                      <section className={styles.quote} aria-labelledby="quote-heading" data-review-active={reviewSection === "Price"}>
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
                      {["Choose vehicle", "Your details", "Review request"][step]} <ArrowRight aria-hidden="true" />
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
                  <span className={styles.previewIcon}><Route aria-hidden="true" /></span>
                  <h2 id="trip-preview-title">Your journey</h2>
                  {routeReady ? (
                    <>
                      <div className={styles.route}><span>{trip.pickup.trim()}</span><span>{trip.destination.trim()}</span></div>
                      <div className={styles.previewMeta}>
                        {trip.startDate && <p><CalendarDays aria-hidden="true" /> {formatDate(trip.startDate)}{trip.endDate && trip.endDate >= trip.startDate ? ` – ${formatDate(trip.endDate)}` : ""}</p>}
                        {passengers > 0 && <p><Users aria-hidden="true" /> {passengers} {passengers === 1 ? "passenger" : "passengers"}</p>}
                      </div>
                    </>
                  ) : <p>Add your pickup and destination to see your route here.</p>}
                  {vehicle && (
                    <div className={styles.previewVehicle}><CarFront aria-hidden="true" /><span><small>Vehicle preference</small><strong>{vehicle.name}</strong></span></div>
                  )}
                </div>
                <div className={styles.support}>
                  <h3>Need a hand?</h3>
                  {settings.phoneE164 && <a href={`tel:${settings.phoneE164}`}><Phone aria-hidden="true" /> {settings.phoneDisplay || "Call our team"}</a>}
                  {settings.whatsappE164 && (
                    <button type="button" onClick={() => openWhatsappPreview(step === 3 ? whatsappMessage : "Hello Happiness Projects, I’d like help planning a vehicle booking.", "Vehicle booking")}>
                      <WhatsAppIcon /> <span>{step === 3 ? "Send enquiry on WhatsApp" : "Chat on WhatsApp"}</span>
                    </button>
                  )}
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
