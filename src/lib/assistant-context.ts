export const assistantBusinessName = "Happiness Project";

export const assistantPages = ["home", "fleet", "services", "booking", "contact"] as const;
export type AssistantPage = typeof assistantPages[number];

export const assistantDestinationKeys = ["home", "fleet", "services", "booking", "contact", "enquiry"] as const;
export type AssistantDestination = typeof assistantDestinationKeys[number];

export const assistantDestinations: Record<AssistantDestination, { label: string; href: string }> = {
  home: { label: `Explore ${assistantBusinessName}`, href: "/" },
  fleet: { label: "View the fleet", href: "/fleet" },
  services: { label: "Explore services", href: "/services" },
  booking: { label: "Open vehicle booking", href: "/booking" },
  contact: { label: "Contact our team", href: "/contact" },
  enquiry: { label: "Open the enquiry form", href: "/contact#enquiry" },
};

export const assistantPageGuides: Record<AssistantPage, {
  context: string;
  prompts: string[];
  links: AssistantDestination[];
}> = {
  home: {
    context: "Home. The visitor may be exploring destinations, transport, or events.",
    prompts: ["Suggest a Kerala weekend trip", "Help me choose a vehicle", "What events can you organise?"],
    links: ["services", "fleet"],
  },
  fleet: {
    context: "Fleet. Help compare vehicle capacity, luggage needs, and trip suitability.",
    prompts: ["Which vehicle fits 12 passengers?", "Compare options for a family with luggage", "What should I check before choosing a vehicle?"],
    links: ["booking"],
  },
  services: {
    context: "Services. Help the visitor understand or choose a tour, transport, or event service.",
    prompts: ["Compare Kerala tour options", "Help me plan guest transport", "What can you arrange for a wedding?"],
    links: ["enquiry"],
  },
  booking: {
    context: "Vehicle booking form. Help with trip details, vehicle selection, and what happens after submitting a request.",
    prompts: ["What details do I need to book a vehicle?", "How do I choose the right vehicle?", "What happens after I send my booking request?"],
    links: ["fleet"],
  },
  contact: {
    context: "Contact. Help the visitor prepare an enquiry or contact the team.",
    prompts: ["What should I include in my enquiry?", "How do I request a callback?", "How can I reach your office?"],
    links: ["enquiry"],
  },
};

export function assistantPageFromPath(path: string): AssistantPage {
  const segment = path.split("/")[1];
  return assistantPages.find((page) => page === segment) ?? "home";
}

const suggestionKey = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

export function distinctAssistantSuggestions(options: string[], recent: string[]): string[] {
  const used = new Set(recent.map(suggestionKey));
  const suggestions: string[] = [];
  for (const option of options) {
    const key = suggestionKey(option);
    if (!key || used.has(key)) continue;
    used.add(key);
    suggestions.push(option);
    if (suggestions.length === 3) break;
  }
  return suggestions;
}

export function requestedAssistantDestination(message: string): AssistantDestination | undefined {
  const path = message.trim().toLowerCase().match(/^(?:please\s+)?(?:open|show(?:\s+me)?|take\s+me\s+to|go\s+to|visit)\s+(?:the\s+|your\s+)?(.+?)\s*[.!?]*$/)?.[1];
  if (!path) return undefined;
  if (/^(?:vehicle\s+)?booking(?: form| page)?$/.test(path)) return "booking";
  if (/^(?:vehicle\s+)?fleet(?: page)?$/.test(path)) return "fleet";
  if (/^(?:(?:tour|travel|event)\s+)?services(?: page)?$/.test(path)) return "services";
  if (/^(?:contact(?: us)?(?: page)?|office contact details)$/.test(path)) return "contact";
  if (/^(?:an?\s+)?(?:enquiry|inquiry)(?: form| page)?$/.test(path)) return "enquiry";
  if (/^home(?:\s?page)?$/.test(path)) return "home";
  return undefined;
}
