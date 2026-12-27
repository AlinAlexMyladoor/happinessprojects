"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Calendar, Car, Check, ChevronDown, Compass, Loader2, Minus, PartyPopper, Plus, User, X } from "lucide-react";
import Link from "next/link";
import { useSiteState } from "@/components/providers/site-state";
import { useEnquiry } from "@/components/forms/use-enquiry";
import { getPublicFleet } from "@/lib/content/fleet";
import { imageUrl } from "@/lib/content/media";
import type { MediaAsset } from "@/lib/content/types";
import { whatsappLink, waMessages } from "@/lib/whatsapp";
import { normalisePhone } from "@/lib/phone-client";
import type { Service } from "./timeline";

export type PanelRequest =
  | { type: "tours"; destination?: string }
  | { type: "vehicles" | "events" | "contact" | "estimator" };

const headings = {
  tours: ["Find your", "journey"],
  vehicles: ["Find a", "vehicle"],
  events: ["Plan an", "event"],
  contact: ["Let’s", "talk"],
  estimator: ["Estimate your", "fare"],
};

const labels = { tours: "Tour packages", vehicles: "Vehicle booking", events: "Event management" };
const serviceIcons = { tours: Compass, vehicles: Car, events: PartyPopper };
const vehicleCategories = { car: "Car", muv: "MUV", traveller: "Traveller", van: "Van", bus: "Bus" } as const;
const otherDestination = ":other";
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function dateRange(start: string, end: string) {
  if (!start) return "";
  const first = new Date(start);
  if (end && end >= start) return dateFormat.formatRange(first, new Date(end));
  return dateFormat.format(first);
}

function Field({ name, label, error, children }: { name: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className={`gj-field${["email", "destinationFilter", "customDestination", "eventCategory", "eventLocation"].includes(name) ? " gj-wide" : ""}`}>
      <label htmlFor={`gj-field-${name}`}>{label}</label>
      {children}
      {error && <span className="gj-field-error" id={`gj-error-${name}`}>{error}</span>}
    </div>
  );
}

const suggestions = {
  tours: ["Flexible dates", "Family trip", "Local guide"],
  vehicles: ["Airport pickup", "Extra luggage", "Multiple stops"],
  events: ["Floral décor", "Photography", "Guest transport"],
};

function Requirements({ type, error }: { type: Service; error?: string }) {
  const [message, setMessage] = useState("");
  const lines = message.split("\n");
  return (
    <div className="gj-wide">
      <Field name="message" label="Additional requirements" error={error}>
        <div className="gj-suggestions">
          {suggestions[type].map((idea) => {
            const selected = lines.includes(idea);
            const next = selected
              ? lines.filter((line) => line !== idea).join("\n")
              : [message, idea].filter(Boolean).join("\n");
            return (
              <button key={idea} type="button" aria-pressed={selected} disabled={next.length > 1500}
                onClick={() => setMessage(next)}>
                {selected ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
                {idea}
              </button>
            );
          })}
        </div>
        <textarea name="message" id="gj-field-message" maxLength={1500} rows={3}
          value={message} onChange={(event) => setMessage(event.target.value)}
          aria-invalid={!!error} aria-describedby={error ? "gj-error-message" : undefined} />
      </Field>
    </div>
  );
}

function PreviewPhoto({ image }: { image: MediaAsset }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!image.src || failed) return null;

  return (
    <figure className="gj-preview-figure">
      <div className="gj-preview-image">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl(image.src, 960)} alt={loaded ? image.alt : ""} decoding="async"
          onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
          style={{ opacity: loaded ? 1 : 0 }} />
      </div>
      {loaded && (image.representative || image.credit) && (
        <figcaption className="gj-image-label">
          {image.representative ? "Representative image" : "Editorial image"}
          {image.credit && <> · <a href={image.credit.url}>{image.credit.name}</a></>}
        </figcaption>
      )}
    </figure>
  );
}

function ServiceForm({ request }: { request: { type: Service; destination?: string } }) {
  const { catalog } = useSiteState();
  const { state, submit } = useEnquiry();
  const pending = useRef(false);
  const feedback = useRef<HTMLDivElement>(null);
  const tripFields = useRef<HTMLDivElement>(null);
  const continueButton = useRef<HTMLButtonElement>(null);
  const stepHeadings = useRef<{ trip: HTMLHeadingElement | null; contact: HTMLHeadingElement | null }>({ trip: null, contact: null });
  const [stage, setStage] = useState<"trip" | "contact">("trip");
  const [firstName, setFirstName] = useState("");
  const [phoneReady, setPhoneReady] = useState(false);
  const [place, setPlace] = useState(request.destination ?? "");
  const [vehicleType, setVehicleType] = useState("");
  const [chosenVehicle, setChosenVehicle] = useState("");
  const [chosenEvent, setChosenEvent] = useState(catalog.eventCategories[0]?.slug ?? "");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [count, setCount] = useState(request.type === "vehicles" ? "1" : "");
  const type = request.type;
  const countName = type === "events" ? "guests" : "passengers";
  const countLabel = type === "events" ? "Guest count" : type === "tours" ? "Travellers" : "Passengers";
  const person = type === "events" ? "guest" : type === "vehicles" ? "passenger" : "traveller";
  const limit = type === "events" ? 20000 : 200;
  const Icon = serviceIcons[type];
  const destination = catalog.destinations.find((item) => item.slug === place);
  const fleet = getPublicFleet(catalog.vehicles);
  const categories = Object.entries(vehicleCategories).filter(([category]) => fleet.some((item) => item.category === category));
  const matchingFleet = fleet.filter((item) => !vehicleType || item.category === vehicleType);
  const vehicle = matchingFleet.find((item) => item.slug === chosenVehicle);
  const occasion = catalog.eventCategories.find((item) => item.slug === chosenEvent);
  const preview = type === "tours" ? destination : type === "vehicles" ? vehicle : undefined;
  const dates = dateRange(startDate, endDate);
  const seatsNeeded = vehicle ? Number(count) - vehicle.seats : 0;
  const details = type === "vehicles" && vehicle
    ? [vehicle.seats + " seats", vehicle.airConditioned ? "Air-conditioned" : "", vehicle.luggage, ...vehicle.amenities.slice(0, 3)]
    : [];
  const errors = state.status === "error" ? state.fields : {};
  const sending = state.status === "sending";

  useEffect(() => {
    if (state.status === "done" || state.status === "error") feedback.current?.focus();
  }, [state.status]);

  function attrs(name: string) {
    return { name, id: `gj-field-${name}`, "aria-invalid": errors[name] ? true : undefined, "aria-describedby": errors[name] ? `gj-error-${name}` : undefined };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    if (continueButton.current?.getClientRects().length) {
      for (const field of tripFields.current?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select") ?? []) {
        if (!field.reportValidity()) return;
      }
      setStage("contact");
      requestAnimationFrame(() => stepHeadings.current.contact?.focus());
      return;
    }
    if (!event.currentTarget.reportValidity()) return;
    const form = new FormData(event.currentTarget);
    const read = (key: string) => String(form.get(key) ?? "").trim();
    const number = (key: string) => read(key) ? Number(read(key)) : undefined;
    const contact = { name: read("name"), phone: read("phone"), email: read("email"), message: read("message"), website: read("website") };
    let payload: Record<string, unknown>;
    if (type === "tours") {
      const preferredDestination = place === otherDestination ? read("customDestination") : destination?.name;
      payload = { kind: "TOUR", packageSlug: "custom-kerala-journey",
        startDate, passengers: number("passengers"),
        message: [preferredDestination && `Preferred destination: ${preferredDestination}`, contact.message].filter(Boolean).join("\n").slice(0, 1500) };
    } else if (type === "vehicles") {
      payload = { kind: "VEHICLE", vehicleSlug: vehicle?.slug, pickup: read("pickup"), destination: read("destination"),
        startDate, endDate: read("endDate"), passengers: number("passengers"),
        message: vehicleType && !vehicle ? [`Preferred category: ${vehicleType}`, contact.message].filter(Boolean).join("\n").slice(0, 1500) : contact.message };
    } else {
      payload = { kind: "EVENT", eventCategory: occasion?.name, startDate, eventLocation: read("eventLocation"), guests: number("guests") };
    }
    pending.current = true;
    try {
      await submit({ ...contact, ...payload });
    } finally {
      pending.current = false;
    }
  }

  if (state.status === "done") {
    return <div className="gj-feedback" role="status" tabIndex={-1} ref={feedback}>
      <Check aria-hidden="true" />
      <h3>Enquiry received{firstName && `, ${firstName}`}</h3>
      <p>Your reference is <strong>{state.ref}</strong>. The team will follow up to discuss your request.</p>
    </div>;
  }

  return (
    <form className="gj-form" data-service={type} data-stage={stage} onSubmit={handleSubmit} noValidate>
      <fieldset disabled={sending} className="gj-fields">
        <legend className="sr-only">Plan your {type === "tours" ? "journey" : type === "vehicles" ? "ride" : "event"}</legend>
        <div className="gj-form-stage gj-form-trip" ref={tripFields}>
        <h3 className="gj-section-title gj-wide" tabIndex={-1} ref={(node) => { stepHeadings.current.trip = node; }}><Icon size={19} aria-hidden="true" />{type === "events" ? "Event details" : "Trip details"}</h3>
        {type === "tours" && <>
          <Field name="destinationFilter" label="Destination">
            <select {...attrs("destinationFilter")} value={place} onChange={(event) => setPlace(event.target.value)}>
              <option value="">No preference</option>
              {catalog.destinations.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
              <option value={otherDestination}>Other</option>
            </select>
          </Field>
          {place === otherDestination && <Field name="customDestination" label="Enter your destination">
            <input {...attrs("customDestination")} placeholder="City or region" maxLength={120} pattern=".*\S.*" required />
          </Field>}
        </>}
        {type === "vehicles" && <>
          <Link className="gj-fleet-link gj-wide" href="/fleet">
            <Car size={22} aria-hidden="true" />
            <span>View the fleet</span>
            <ArrowUpRight size={19} aria-hidden="true" />
          </Link>
          <Field name="vehicleCategory" label="Vehicle category">
            <select id="gj-field-vehicleCategory" value={vehicleType} onChange={(event) => { setVehicleType(event.target.value); setChosenVehicle(""); }}>
              <option value="">All categories</option>
              {categories.map(([category, label]) => <option key={category} value={category}>{label}</option>)}
            </select>
          </Field>
          <Field name="vehicleSlug" label="Vehicle preference" error={errors.vehicleSlug}>
            <select {...attrs("vehicleSlug")} value={vehicle?.slug ?? ""} onChange={(event) => setChosenVehicle(event.target.value)}>
              <option value="">Suggest a vehicle</option>
              {matchingFleet.map((item) => <option key={item.slug} value={item.slug}>{item.name} · {item.seats} seats</option>)}
            </select>
          </Field>
        </>}
        {type === "events" && <Field name="eventCategory" label="Occasion" error={errors.eventCategory}>
          <select {...attrs("eventCategory")} value={chosenEvent} onChange={(event) => setChosenEvent(event.target.value)} required>
            <option value="" disabled>Choose an occasion</option>
            {catalog.eventCategories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
        </Field>}

        {preview && (
          <div key={preview.slug} className="gj-preview gj-wide">
            {type === "vehicles" && vehicle?.image.src && <PreviewPhoto image={vehicle.image} />}
            <div>
              <h3>{preview.name}</h3>
              {details.length > 0 && <p>{details.filter(Boolean).join(" · ")}</p>}
              {preview.summary && <details>
                <summary><span>View details</span><span>Hide details</span><ChevronDown size={15} aria-hidden="true" /></summary>
                <p>{preview.summary}</p>
              </details>}
            </div>
          </div>
        )}

        {type === "vehicles" && <>
          <Field name="pickup" label="Pickup location" error={errors.pickup}>
            <input {...attrs("pickup")} required minLength={2} maxLength={120} />
          </Field>
          <Field name="destination" label="Destination" error={errors.destination}>
            <input {...attrs("destination")} required minLength={2} maxLength={120} />
          </Field>
        </>}
        <Field name="startDate" label={type === "events" ? "Preferred event date" : type === "vehicles" ? "Travel date" : "Preferred travel date"} error={errors.startDate}>
          <input {...attrs("startDate")} type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required={type === "vehicles"} />
        </Field>
        {type === "vehicles" && <Field name="endDate" label="Return date (optional)" error={errors.endDate}>
          <input {...attrs("endDate")} type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} min={startDate || undefined} />
        </Field>}
        <Field name={countName} label={countLabel} error={errors[countName]}>
          <div className="gj-stepper">
            <button type="button" aria-label={`Remove one ${person}`} disabled={Number(count) <= 1}
              onClick={() => setCount(String(Math.max(1, Number(count) - 1)))}><Minus size={16} /></button>
            <input {...attrs(countName)} type="number" inputMode="numeric" min={1} max={limit}
              value={count} onChange={(event) => setCount(event.target.value)} placeholder="—" required={type === "vehicles"} />
            <button type="button" aria-label={`Add one ${person}`} disabled={Number(count) >= limit}
              onClick={() => setCount(String(Number(count) + 1))}><Plus size={16} /></button>
          </div>
        </Field>
        {type === "events" && <Field name="eventLocation" label="Event location" error={errors.eventLocation}>
          <input {...attrs("eventLocation")} maxLength={160} />
        </Field>}
        <div className="gj-plan-line gj-wide" aria-live="polite">
          {seatsNeeded > 0 ? <span key="capacity">This vehicle seats {vehicle?.seats}. You’ll need {seatsNeeded} more {seatsNeeded === 1 ? "seat" : "seats"}.</span>
            : dates && <span key={`dates-${dates}`}><Calendar size={15} aria-hidden="true" />{dates}</span>}
          {seatsNeeded <= 0 && Number(count) > 0 && <span key={count}>{count} {person}{Number(count) !== 1 && "s"}</span>}
        </div>
        </div>
        <div className="gj-form-stage gj-form-contact">
        <h3 className="gj-section-title gj-wide" tabIndex={-1} ref={(node) => { stepHeadings.current.contact = node; }}><User size={19} aria-hidden="true" />Your details</h3>
        <Field name="name" label="Your name" error={errors.name}>
          <input {...attrs("name")} autoComplete="name" onBlur={(event) => setFirstName(event.target.value.trim().split(/\s+/)[0])} minLength={2} maxLength={80} required />
        </Field>
        <Field name="phone" label="Mobile number" error={errors.phone}>
          {phoneReady && !errors.phone && <Check className="gj-phone-check" size={17} aria-hidden="true" />}
          <input {...attrs("phone")} type="tel" autoComplete="tel" onChange={(event) => setPhoneReady(!!normalisePhone(event.target.value))} maxLength={25} required />
        </Field>
        <Field name="email" label="Email (optional)" error={errors.email}>
          <input {...attrs("email")} type="email" autoComplete="email" maxLength={120} />
        </Field>
        <Requirements type={type} error={errors.message} />
        </div>
        <div className="gj-honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      </fieldset>
      {state.status === "error" && <div className="gj-feedback gj-feedback-error" role="alert" ref={feedback} tabIndex={-1}>{state.message}</div>}
      <button ref={continueButton} className="gj-button gj-stage-next" type="submit">Your details <ArrowRight size={17} aria-hidden="true" /></button>
      <button className="gj-stage-back" type="button" disabled={sending} onClick={() => {
        setStage("trip");
        requestAnimationFrame(() => stepHeadings.current.trip?.focus());
      }}>Back to {type === "events" ? "event" : "trip"} details</button>
      <button className="gj-button gj-stage-submit" type="submit" disabled={sending || (type === "events" && !occasion)}>
        {sending ? <><Loader2 className="gj-sending" size={17} aria-hidden="true" /> Sending enquiry…</>
          : <>Send enquiry <ArrowRight size={17} aria-hidden="true" /></>}
      </button>
      <p className="gj-form-note">{firstName && <span key={firstName}>Thanks, {firstName}. </span>}The team will follow up to discuss your request.</p>
    </form>
  );
}

export function ServicePanel({ request, onClose, estimator }: { request: PanelRequest; onClose: () => void; estimator: ReactNode }) {
  const { catalog } = useSiteState();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const type = request.type;
  const [service, setService] = useState<Service | null>(null);
  const current = service ?? type;
  const settings = catalog.settings;
  const scene = current === "estimator" ? "vehicles" : current === "contact" ? "backwaters" : current;
  const [heading, accent] = headings[current];

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    const scroll = window.scrollY;
    element.showModal();
    root.style.overflow = "hidden";
    return () => {
      element.close();
      root.style.overflow = before;
      window.scrollTo({ top: scroll, behavior: "instant" });
    };
  }, []);

  return (
    <dialog ref={dialog} className="gj-dialog" data-fixed-shell={current !== "estimator" && current !== "contact" ? current : undefined} aria-labelledby={title} onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="gj-drawer">
        <div className="gj-drawer-top" data-scene="true" key={current}>
          <div className="gj-panel-scene" aria-hidden="true" style={{ backgroundImage: `url(/journey/services/${scene}.webp)` }} />
          <div className="gj-panel-lights" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          <div>
            <p className="gj-kicker">{current === "contact" || current === "estimator" ? "Happiness Projects" : labels[current]}</p>
            <h2 id={title}>{heading} <span>{accent}</span></h2>
          </div>
          <button className="gj-close" type="button" onClick={onClose} aria-label="Close panel" autoFocus><X aria-hidden="true" size={22} /></button>
        </div>
        {current === "estimator" ? estimator : current === "contact" ? <div className="gj-panel-contact">
          <div className="gj-contact-options" aria-label="Enquire about a service">
            {(Object.keys(labels) as Service[]).map((item) => (
              <button type="button" key={item} onClick={() => { setService(item); dialog.current?.querySelector<HTMLElement>(".gj-close")?.focus(); }}>
                {labels[item]} <ArrowRight size={17} aria-hidden="true" />
              </button>
            ))}
          </div>
          <p>{settings.city}, {settings.region}</p>
          <a href={`tel:${settings.phoneE164}`}>{settings.phoneDisplay}</a>
          <a href={`mailto:${settings.email}`}>{settings.email}</a>
          <a href={whatsappLink(settings.whatsappE164, waMessages.general())}>WhatsApp <ArrowUpRight size={15} aria-hidden="true" /></a>
        </div> : <div className="gj-drawer-content">
          <ServiceForm request={{ type: current, destination: request.type === "tours" ? request.destination : undefined }} />
        </div>}
      </div>
    </dialog>
  );
}
