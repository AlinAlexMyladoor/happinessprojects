import { z } from "zod";
import { assistantLanguages, type AssistantLanguage } from "@/lib/assistant-languages";
import { clientIp, rateLimit } from "@/server/rate-limit";

const Body = z.object({ text: z.string().trim().min(1).max(2200), language: z.string().refine((value) => Object.hasOwn(assistantLanguages, value)) });

export async function POST(req: Request) {
  if (!rateLimit(`concierge-speech:${clientIp(req.headers)}`, 20, 60_000).ok) return new Response(null, { status: 429 });
  const data = Body.safeParse(await req.json().catch(() => null));
  if (!data.success) return new Response(null, { status: 400 });
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return new Response(null, { status: 503 });
  try {
    const locale = assistantLanguages[data.data.language as AssistantLanguage];
    const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(20_000)]),
      body: JSON.stringify({
        model: "gemini-3.8-flash-tts",
        store: false,
        input: [{ type: "user_input", content: [{ type: "text", text: data.data.text, annotations: [{ type: "speech_metadata", style: `Clear, warm travel adviser speaking ${locale.style}.` }] }] }],
        response_format: { type: "audio", mime_type: "audio/wav" },
        generation_config: { speech_config: [{ voice: "Kore" }] },
      }),
    });
    if (!upstream.ok) return new Response(null, { status: 502 });
    const result = await upstream.json();
    const audio = result.output_audio?.data ?? result.steps?.flatMap((step: { content?: { type: string; data?: string }[] }) => step.content ?? []).find((part: { type: string }) => part.type === "audio")?.data;
    if (typeof audio !== "string") return new Response(null, { status: 502 });
    const wav = Uint8Array.from(Buffer.from(audio, "base64"));
    if (Buffer.from(wav.subarray(0, 4)).toString() !== "RIFF") return new Response(null, { status: 502 });
    return new Response(wav, { headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
