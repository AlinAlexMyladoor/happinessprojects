import type { AssistantLanguage } from "@/lib/assistant-languages";

const batchSize = 28;
const batchCharacters = 5600;
const cacheSize = 384;

export async function translate(
  strings: string[],
  language: AssistantLanguage,
  signal: AbortSignal,
  cache: Map<string, string>,
): Promise<string[]> {
  const keyFor = (source: string) => `${language}\0${source}`;
  const translated = new Map<string, string>();
  const batches: string[][] = [];
  let batch: string[] = [];
  let length = 0;
  for (const source of new Set(strings)) {
    const cached = cache.get(keyFor(source));
    if (cached !== undefined) {
      translated.set(source, cached);
      continue;
    }
    if (batch.length === batchSize || length + source.length > batchCharacters) {
      batches.push(batch);
      batch = [];
      length = 0;
    }
    batch.push(source);
    length += source.length;
  }
  if (batch.length) batches.push(batch);

  for (let offset = 0; offset < batches.length; offset += 3) {
    await Promise.all(batches.slice(offset, offset + 3).map(async (strings) => {
      const response = await fetch("/api/assistant/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language, strings }),
        signal,
      });
      if (!response.ok) throw new Error("Translation unavailable");
      const payload: { strings?: unknown } = await response.json();
      const values = payload.strings;
      if (!Array.isArray(values) || values.length !== strings.length || values.some((value) => typeof value !== "string" || !value)) {
        throw new Error("Incomplete translation");
      }
      signal.throwIfAborted();
      strings.forEach((source, index) => {
        translated.set(source, values[index]);
        cache.set(keyFor(source), values[index]);
      });
      while (cache.size > cacheSize) cache.delete(cache.keys().next().value!);
    }));
  }

  return strings.map((source) => translated.get(source) ?? source);
}
