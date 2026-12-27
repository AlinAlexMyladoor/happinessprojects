import { NextResponse } from "next/server";
import { z } from "zod";
import { answer, firstTripQuestion } from "@/lib/assistant";
import { assistantLanguages, assistantHistoryLimit, assistantMessageLimit, defaultAssistantLanguage } from "@/lib/assistant-languages";
import { content } from "@/lib/content";
import { modelAnswer } from "@/server/assistant-model";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const dynamic = "force-dynamic";
const Body = z.object({
  message: z.string().trim().min(1).max(assistantMessageLimit),
  language: z.enum(Object.keys(assistantLanguages) as [keyof typeof assistantLanguages]).default(defaultAssistantLanguage),
  history: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(assistantMessageLimit),
  }).strict()).max(assistantHistoryLimit).default([]),
}).strict();
const MaxRequestBytes = 32_000;

export async function POST(req: Request) {
  if (!rateLimit(`assistant:${clientIp(req.headers)}`, 30, 60_000).ok) return NextResponse.json({ error: "Too many messages. Please wait a minute." }, { status: 429 });
  if (Number(req.headers.get("content-length") ?? 0) > MaxRequestBytes) return NextResponse.json({ error: "Message too long." }, { status: 413 });
  const raw = await req.text().catch(() => "");
  if (Buffer.byteLength(raw) > MaxRequestBytes) return NextResponse.json({ error: "Message too long." }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { body = null; }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: `Send a message of 1–${assistantMessageLimit} characters.` }, { status: 400 });
  const [settings, packages, vehicles, tiers, categories, faqs] = await Promise.all([content.getSettings(), content.listPackages(), content.listVehicles(), content.listEventTiers(), content.listEventCategories(), content.listFaqs()]);
  const { message, language, history } = parsed.data;
  const question = language === defaultAssistantLanguage && history.length === 0 ? firstTripQuestion(message) : null;
  if (question) {
    return NextResponse.json({ text: question, links: [], suggestions: [], speechLanguage: "en-IN", catalogueMode: true }, { headers: { "Cache-Control": "no-store" } });
  }
  const data = { settings, packages, vehicles, tiers, categories, faqs };
  const model = await modelAnswer(message, history, language, data, req.signal);
  const previous = history.findLast((turn) => turn.role === "user")?.content;
  const reply = model ?? answer(message, data, previous);
  return NextResponse.json({ ...reply, speechLanguage: assistantLanguages[model ? language : defaultAssistantLanguage].speech, catalogueMode: !model }, { headers: { "Cache-Control": "no-store" } });
}
