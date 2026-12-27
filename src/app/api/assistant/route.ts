import { NextResponse } from "next/server";
import { z } from "zod";
import { answer, firstTripQuestion, type AssistantReply } from "@/lib/assistant";
import { assistantLanguages, assistantHistoryLimit, assistantMessageLimit, defaultAssistantLanguage } from "@/lib/assistant-languages";
import { assistantDestinations, assistantPages, distinctAssistantSuggestions, requestedAssistantDestination } from "@/lib/assistant-context";
import { content } from "@/lib/content";
import { modelAnswer } from "@/server/assistant-model";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const dynamic = "force-dynamic";
const Body = z.object({
  message: z.string().trim().min(1).max(assistantMessageLimit),
  page: z.enum(assistantPages).default("home"),
  recentSuggestions: z.array(z.string().trim().min(1).max(120)).max(8).default([]),
  language: z.enum(Object.keys(assistantLanguages) as [keyof typeof assistantLanguages]).default(defaultAssistantLanguage),
  history: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(assistantMessageLimit),
  }).strict()).max(assistantHistoryLimit).default([]),
}).strict();
const MaxRequestBytes = 32_000;
const pageHandoff = {
  home: "The homepage introduces our tours, vehicles, and event services.",
  fleet: "Browse vehicle categories and compare seating and features.",
  services: "Explore our tours, transport, and event services.",
  booking: "The booking form takes you through trip details, vehicle selection, and review.",
  contact: "The Contact page has our phone number, email, and office directions.",
  enquiry: "Use the Contact form to share your dates and requirements with the team.",
};

export async function POST(req: Request) {
  if (!rateLimit(`assistant:${clientIp(req.headers)}`, 30, 60_000).ok) return NextResponse.json({ error: "Too many messages. Please wait a minute." }, { status: 429 });
  if (Number(req.headers.get("content-length") ?? 0) > MaxRequestBytes) return NextResponse.json({ error: "Message too long." }, { status: 413 });
  const raw = await req.text().catch(() => "");
  if (Buffer.byteLength(raw) > MaxRequestBytes) return NextResponse.json({ error: "Message too long." }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { body = null; }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: `Send a message of 1–${assistantMessageLimit} characters.` }, { status: 400 });
  const { message, language, history, page, recentSuggestions } = parsed.data;
  const send = (reply: AssistantReply, catalogueMode: boolean) => NextResponse.json({
    ...reply, speechLanguage: assistantLanguages[catalogueMode ? defaultAssistantLanguage : language].speech, catalogueMode,
  }, { headers: { "Cache-Control": "no-store" } });

  const destination = requestedAssistantDestination(message);
  if (destination) {
    const action = assistantDestinations[destination];
    return send({ text: pageHandoff[destination], links: [action], suggestions: [] }, true);
  }

  const question = language === defaultAssistantLanguage && history.length === 0 ? firstTripQuestion(message) : null;
  if (question) {
    return send({ text: question, links: [], suggestions: [] }, true);
  }

  const [settings, packages, vehicles, tiers, categories, faqs] = await Promise.all([content.getSettings(), content.listPackages(), content.listVehicles(), content.listEventTiers(), content.listEventCategories(), content.listFaqs()]);
  const data = { settings, packages, vehicles, tiers, categories, faqs };
  const model = await modelAnswer(message, history, language, data, req.signal, { page, recentSuggestions });
  const questions = history.filter((turn) => turn.role === "user").map((turn) => turn.content);
  const reply = model ?? answer(message, data, questions.at(-1), page);
  const currentPath = assistantDestinations[page].href;
  const links = reply.links.filter((link, index, all) =>
    link.href !== currentPath && all.findIndex((candidate) => candidate.href === link.href) === index);
  const suggestions = distinctAssistantSuggestions(reply.suggestions, [...recentSuggestions, ...questions, message]);
  return send({ ...reply, links, suggestions }, !model);
}
