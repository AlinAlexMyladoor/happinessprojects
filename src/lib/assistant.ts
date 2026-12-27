/**
 * Travel Assistant — deterministic, read-only retrieval over the business content.
 * It answers from the supplied data and sends pricing and availability questions to the team.
 */
import type { BusinessSettings, EventCategory, EventPackageTier, Faq, TourPackage, Vehicle } from "./content/types";
import { assistantMessageLimit, assistantSuggestions } from "./assistant-languages";

export interface AssistantData { settings: BusinessSettings; packages: TourPackage[]; vehicles: Vehicle[]; tiers: EventPackageTier[]; categories: EventCategory[]; faqs: Faq[] }
export interface AssistantReply { text: string; links: { label: string; href: string }[]; suggestions: string[] }

const STOP = new Set(["the", "a", "an", "is", "are", "to", "for", "of", "in", "on", "and", "or", "do", "you", "i", "we", "me", "my", "can", "what", "how", "with", "have", "any", "your", "about", "please", "need", "want", "get", "it", "there"]);
const tokens = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((t) => t && !STOP.has(t));
const has = (q: string, ...words: string[]) => words.some((w) => new RegExp(`\\b${w}`, "i").test(q));
export const hasMonetaryAmount = (text: string) => /(?:₹|\b(?:INR|Rs\.?|rupees?))\s*\p{Nd}|\p{Nd}\s*(?:₹|\b(?:INR|Rs\.?|rupees?)\b)|\p{Nd}\s*\/−|\p{Nd}\s*\/-/iu.test(text);
const ENQUIRE = { label: "Send an enquiry", href: "/contact#enquiry" };

export function firstTripQuestion(message: string): string | null {
  if (!/\b(?:plan(?:ning)?|help|arrange|organis[ez]|itinerary)\b/i.test(message) || !/\b(?:trip|travel|tour|holiday|outing|itinerary)\b/i.test(message)) return null;
  if (/\b(?:price|cost|quotation|quote|charges)\b/i.test(message)) return null;
  const group = /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|a couple|both)\s+(?:people|passengers?|persons?|adults?|children|travell?ers?|guests?|of us)\b|\b(?:solo|alone|myself)\b/i.test(message);
  const duration = /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|a|half)\s*[- ]?\s*(?:days?|nights?|weeks?)\b|\bweekend\b/i.test(message);
  if (!group && !duration) return "How many people are travelling, and how many days would you like the trip to last?";
  if (!group) return "How many people will be travelling?";
  if (!duration) return "How many days would you like the trip to last?";
  return null;
}

export function answer(raw: string, d: AssistantData, previousQuestion = ""): AssistantReply {
  const message = raw.trim().slice(0, assistantMessageLimit);
  const followUp = /^(?:and |what about |how about |for |make it |instead\b|\d)/i.test(message);
  const q = followUp && previousQuestion ? `${message} ${previousQuestion.slice(0, 300)}` : message;
  const t = new Set(tokens(q));
  const reply = (text: string, links: AssistantReply["links"] = [], suggestions: string[] = []): AssistantReply => ({ text, links, suggestions });
  if (!q) return reply("Ask me about our tour packages, vehicles or events.");

  if (has(q, "hi\\b", "hello", "hey", "namaste", "good (morning|evening)") && t.size <= 3)
    return reply("Hello! Are you planning a trip, looking for a vehicle, or organising an event?", [], assistantSuggestions);

  if (has(message, "price", "pricing", "cost", "rates?\\b", "charges", "how much", "cheap", "quotes?\\b", "quotation", "estimate", "tariff")) {
    const phone = d.settings.phoneDisplay?.trim();
    return reply(phone
      ? `Please call our team on ${phone} for a quotation based on your dates and requirements.`
      : "Please call our team for a quotation based on your dates and requirements.",
      [{ label: "Contact our team", href: "/contact" }, ENQUIRE]);
  }

  if (has(q, "pay", "payment", "advance", "upi", "card", "online"))
    return reply("We don't take payments on the website. Once the team confirms your trip by phone, advance and balance are paid directly to us (cash, UPI or bank transfer) and recorded with a receipt.", [ENQUIRE]);

  if (has(q, "phone", "call", "contact", "whatsapp", "email", "address", "office location", "where are you", "reach"))
    return reply(`You can call ${d.settings.phoneDisplay}, WhatsApp us, or email ${d.settings.email}. We're based in ${d.settings.city}, ${d.settings.region}.`, [{ label: "Contact page", href: "/contact" }, { label: "WhatsApp", href: `https://wa.me/${d.settings.whatsappE164.replace(/\D/g, "")}` }]);

  if (has(q, "availab", "book", "reserve", "free on", "confirm"))
    return reply("I can't see live availability and I can't confirm a booking. Send an enquiry with your dates and our team will check and confirm with you directly — an enquiry is not a confirmed booking.", [ENQUIRE, { label: "Explore our services", href: "/services" }]);

  if (has(q, "enquir", "inquir"))
    return reply("Send an enquiry with your dates and what you need. Our team will follow up with availability and a quotation.", [ENQUIRE]);

  // Vehicle by group size
  const size = (value: string) => value.match(/(\d{1,3})\s*(people|persons?|pax|passengers?|members?|seats?|adults?|guests?|of us)/i) ?? value.match(/\bfor\s+(\d{1,3})\b/i);
  const n = size(message) ?? (followUp && previousQuestion ? size(q) : null);
  if (n && (has(q, "vehicle", "bus", "van", "car", "traveller", "travel", "seat", "people", "persons", "pax", "passenger", "group", "members", "adults", "guests", "trip") )) {
    const need = Number(n[1]); const ok = d.vehicles.filter((v) => v.status === "active" && v.seats >= need).sort((a, b) => a.seats - b.seats);
    if (need < 1 || need > 200) return reply("Please tell me a group size between 1 and 200.");
    if (ok.length === 0) return reply(`For ${need} passengers we'd arrange more than one vehicle. Tell us your plan and the team will suggest a combination.`, [ENQUIRE]);
    const v = ok[0];
    return reply(`The ${v.name} fits your group of ${need} with ${v.seats} seats. What's your pickup point and destination?`,
      [{ label: "View the fleet", href: "/fleet" }, ENQUIRE]);
  }

  // Events
  const cat = d.categories.find((c) => tokens(c.name).some((w) => t.has(w)) || has(q, c.slug.replace(/-/g, " ")));
  if (cat) return reply(
    has(q, "plan", "checklist", "organis", "organiz", "detailed")
      ? `For ${cat.name.toLowerCase()}, start with the date, venue and guest count.\n1. Set your budget and confirm the venue.\n2. Decide which services you need: ${cat.services.slice(0, 4).join(", ")}.\n3. Share your priorities with our team for a tailored proposal.\nDo you have a date in mind?`
      : `${cat.summary} What's your event date and approximate guest count?`,
    [{ label: "Event services", href: "/services" }, ENQUIRE]);
  if (has(q, "event", "wedding", "decor", "stage", "catering", "sadya", "party", "birthday", "reception", "engagement"))
    return reply(`We plan ${d.categories.map((c) => c.name.toLowerCase()).slice(0, 8).join(", ")} and more, including decoration, catering and guest transport.${d.tiers.length ? ` Planning tiers: ${d.tiers.map((x) => x.name).join(", ")}.` : ""}`, [{ label: "Event services", href: "/services" }, ENQUIRE]);

  // Packages by destination/title words
  const scored = d.packages.map((p) => ({ p, s: tokens(`${p.title} ${p.locationLabel} ${p.categories.join(" ")}`).filter((w) => t.has(w) && w.length > 3).length })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3);
  if (scored.length && has(q, "plan", "itinerary", "schedule", "day.by.day", "detailed")) {
    const days = message.match(/\b(\d{1,2})\s*[- ]?days?\b/i)?.[1];
    const best = (days && scored.find(({ p }) => p.days === Number(days)) || scored[0]).p;
    const itinerary = best.itinerary.slice(0, 7).map((day) => `Day ${day.day}: ${day.title}`).join("\n");
    const introduction = `A starting point is ${best.title}, a ${best.days}-day itinerary.`;
    return reply(`${introduction}${itinerary ? `\n${itinerary}` : ""}\nWhere will you start the trip, and how many people are travelling?`, [{ label: "Tour services", href: "/services" }, ENQUIRE]);
  }
  if (scored.length) return reply(`Here's what we have: ${scored.map(({ p }) => `${p.title} (${p.days}D/${p.nights}N)`).join("; ")}. Every itinerary can be customised.`, [{ label: "Tour services", href: "/services" }, ENQUIRE]);
  if (has(q, "package", "tour", "trip", "itinerary", "honeymoon", "family", "holiday", "weekend", "destination", "kerala", "india"))
    return reply(`We have ${d.packages.length} published packages, e.g. ${d.packages.slice(0, 3).map((p) => p.title).join(", ")}. Our team can also plan a custom itinerary.`, [{ label: "Tour services", href: "/services" }, ENQUIRE]);
  if (has(q, "fleet", "vehicle", "bus", "traveller", "innova", "urbania", "taxi", "cab", "car"))
    return reply(`Our fleet: ${d.vehicles.filter((v) => v.status === "active").map((v) => `${v.name} (${v.seats})`).join(", ")}. Tell me your group size and I'll suggest one.`, [{ label: "Fleet", href: "/fleet" }]);

  // FAQ fallback by word overlap
  const best = d.faqs.map((f) => ({ f, s: tokens(`${f.q} ${f.a}`).filter((w) => t.has(w)).length })).sort((a, b) => b.s - a.s)[0];
  if (best && best.s >= 2 && !hasMonetaryAmount(best.f.a)) return reply(best.f.a, [ENQUIRE]);

  return reply("I'm not sure about that one, and I'd rather not guess. Our team can answer directly — send an enquiry or call us.", [ENQUIRE, { label: "Contact", href: "/contact" }]);
}
