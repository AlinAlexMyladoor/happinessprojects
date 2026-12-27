"use client";

import { useRef, type FormEvent } from "react";
import { Send } from "lucide-react";
import { useEnquiry } from "@/components/forms/use-enquiry";
import { WhatsAppIcon } from "@/components/journey/journey-controls";
import { useSiteState } from "@/components/providers/site-state";
import styles from "./contact.module.css";

const fields = [
  { name: "name", label: "Full name", autoComplete: "name", placeholder: "Your name", maxLength: 80, required: true },
  { name: "phone", label: "Phone number", autoComplete: "tel", type: "tel", placeholder: "+91", maxLength: 25, required: true },
  { name: "email", label: "Email address", autoComplete: "email", type: "email", placeholder: "you@example.com", maxLength: 120, required: true, wide: true },
  { name: "subject", label: "Subject or vehicle type", placeholder: "e.g. Tour packages", maxLength: 100, required: true, wide: true },
] as const;

export function ContactForm({ whatsappAvailable }: { whatsappAvailable: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const pending = useRef(false);
  const { openWhatsappPreview } = useSiteState();
  const { state, submit, reset } = useEnquiry();
  const sending = state.status === "sending";
  const complete = state.status === "done";
  const errors = state.status === "error" ? state.fields : {};

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || complete) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    pending.current = true;
    try {
      await submit({ kind: "CONTACT", ...values });
    } finally {
      pending.current = false;
    }
  }

  function previewWhatsapp() {
    if (!form.current) return;
    const values = new FormData(form.current);
    const draft = [...fields, { name: "message", label: "Message" }].flatMap(({ name, label }) => {
      const value = String(values.get(name) ?? "").trim();
      return value ? [`${label}: ${value}`] : [];
    });
    openWhatsappPreview(["Hello Happiness Projects, I’d like to make an enquiry.", ...draft].join("\n"), "Contact enquiry");
  }

  return (
    <form ref={form} className={styles.form} onSubmit={handleSubmit} onChange={() => { if (complete) reset(); }} aria-busy={sending}>
      <div className={styles.fields}>
        {fields.map(({ label, ...field }) => (
          <label key={field.name} className={"wide" in field ? styles.wide : undefined}>
            <span>{label}{"required" in field ? null : <small>Optional</small>}</span>
            <input name={field.name} autoComplete={"autoComplete" in field ? field.autoComplete : undefined}
              type={"type" in field ? field.type : "text"} required={"required" in field}
              placeholder={field.placeholder} maxLength={field.maxLength}
              minLength={field.name === "name" || field.name === "subject" ? 2 : undefined}
              aria-invalid={!!errors[field.name]} aria-describedby={errors[field.name] ? `contact-error-${field.name}` : undefined} />
            {errors[field.name] && <small className={styles.fieldError} id={`contact-error-${field.name}`}>{errors[field.name]}</small>}
          </label>
        ))}
        <label className={styles.wide}>
          <span>Message</span>
          <textarea name="message" rows={2} minLength={2} maxLength={1500} required placeholder="Tell us about your plans"
            aria-invalid={!!errors.message} aria-describedby={errors.message ? "contact-error-message" : undefined} />
          {errors.message && <small className={styles.fieldError} id="contact-error-message">{errors.message}</small>}
        </label>
        <div hidden><label>Website <input name="website" autoComplete="off" tabIndex={-1} /></label></div>
      </div>
      <div className={styles.actions}>
        {state.status === "done" ? (
          <p className={styles.feedback} role="status">Enquiry sent. Reference <strong>{state.ref}</strong>.</p>
        ) : (
          <button type="submit" disabled={sending}><Send aria-hidden="true" />{sending ? "Sending…" : "Send enquiry"}</button>
        )}
        {whatsappAvailable && <button type="button" onClick={previewWhatsapp}><WhatsAppIcon />WhatsApp</button>}
      </div>
      {state.status === "error" && <p className={`${styles.feedback} ${styles.fieldError}`} role="alert">{state.message}</p>}
    </form>
  );
}
