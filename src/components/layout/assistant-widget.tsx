"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Bot, BriefcaseBusiness, Car, ChevronDown, Globe2, LoaderCircle, Mail, Mic, Pause, Play, Send, Square, UserRound, Volume2, VolumeX, X } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import type { AssistantReply } from "@/lib/assistant";
import { assistantHistoryLimit, assistantLanguages, assistantMessageLimit, assistantWelcome, defaultAssistantLanguage, type AssistantLanguage } from "@/lib/assistant-languages";
import { assistantDestinations, assistantPageFromPath, assistantPageGuides, type AssistantPage } from "@/lib/assistant-context";
import { useAssistantVoice } from "./use-assistant-voice";
import { translate } from "./assistant-translation";

interface Reply extends AssistantReply {
  speechLanguage: string;
  catalogueMode: boolean;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  lang: string;
  links?: AssistantReply["links"];
  original: Pick<Message, "content" | "links"> & { language?: AssistantLanguage };
  voiceLanguage?: AssistantLanguage;
}

const english = {
  title: "Travel Concierge", language: "Choose language", close: "Close Travel Concierge",
  mute: "Mute spoken replies", unmute: "Unmute spoken replies", log: "Conversation",
  play: "Play reply", pause: "Pause reply", loading: "Loading audio",
  microphone: "Use microphone", stop: "Stop listening", send: "Send",
  message: "Your message", write: "Write a message…", thinking: "Preparing your reply…",
  catalogue: "The catalogue assistant is replying in English for now.",
  unavailable: "The concierge is temporarily unavailable. Please try again.",
  translating: "Updating the conversation language…",
  translationFailed: "The language could not be updated. Please try again.",
};
const voiceCopy = [
  "Spoken replies are unavailable in this browser.",
  "Audio is temporarily unavailable for this language.",
  "Audio could not play. Use the play button to try again.",
  "Audio could not play. Select Play to try again.",
  "Voice input is unavailable in this browser. You can type your message.",
  "Review or edit your message before sending.",
  "Allow microphone access in your browser, or type your message.",
  "No speech detected. Try again.",
  "Voice input could not start for this language. Try typing your message.",
  "The microphone could not start. You can type your message.",
  "Listening…",
];
const copyKeys = Object.keys(english) as (keyof typeof english)[];
const pageCopy = [...new Set(Object.values(assistantPageGuides).flatMap(({ prompts, links }) =>
  [...prompts, ...links.map((link) => assistantDestinations[link].label)]))];

const roundControl = "grid h-11 w-11 shrink-0 place-items-center rounded-full sm:h-9 sm:w-9 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";
const linkClass = "inline-flex items-center gap-1.5 rounded-full border border-gold bg-ivory-50 px-3 py-1.5 text-xs font-semibold text-emerald hover:bg-emerald/5 focus-visible:outline focus-visible:outline-2";
const replyAvatar = "mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold/40 bg-ivory text-emerald";
const replyBubble = "w-fit rounded-2xl border border-navy/15 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-navy shadow-sm";
const preferenceKey = "hp-concierge-language";

export function AssistantWidget() {
  const { assistantOpen, setAssistantOpen } = useSiteState();
  const page = assistantPageFromPath(usePathname() ?? "/");
  const [ui, setUi] = useState(english);
  const [voiceLabels, setVoiceLabels] = useState(voiceCopy);
  const [pageLabels, setPageLabels] = useState<Record<string, string>>({});
  const [pendingLanguage, setPendingLanguage] = useState<AssistantLanguage | null>(null);
  const translating = pendingLanguage !== null;
  const [language, setLanguage] = useState<AssistantLanguage>(defaultAssistantLanguage);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [chips, setChips] = useState<string[]>([]);
  const [chipPage, setChipPage] = useState<AssistantPage | null>(null);
  const [error, setError] = useState("");
  const [catalogueNotice, setCatalogueNotice] = useState(false);
  const thread = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const request = useRef<AbortController | null>(null);
  const languageRequest = useRef<AbortController | null>(null);
  const fallbackTranslations = useRef(new Set<AbortController>());
  const translations = useRef(new Map<string, string>());
  const savedLanguageRead = useRef(false);
  const offered = useRef<string[]>([]);
  const originalChips = useRef<{ language: AssistantLanguage; strings: string[] }>({ language: defaultAssistantLanguage, strings: [] });
  const voice = useAssistantVoice(assistantOpen);
  const reducedMotion = useReducedMotion();
  const locale = assistantLanguages[language].speech;
  const showPageGuide = !busy && (!messages.length || (chipPage !== null && chipPage !== page));
  const guide = assistantPageGuides[page];
  const suggestions = showPageGuide ? guide.prompts.map((prompt) => pageLabels[prompt] ?? prompt) : chips;
  const pageLinks = showPageGuide ? guide.links : [];

  useEffect(() => () => {
    request.current?.abort();
    languageRequest.current?.abort();
    fallbackTranslations.current.forEach((controller) => controller.abort());
  }, []);

  useEffect(() => {
    if (!assistantOpen || savedLanguageRead.current) return;
    savedLanguageRead.current = true;
    try {
      const stored = localStorage.getItem(preferenceKey);
      if (stored && stored !== defaultAssistantLanguage && Object.hasOwn(assistantLanguages, stored)) void changeLanguage(stored as AssistantLanguage);
    } catch {
      // The conversation still works when storage is unavailable.
    }
  }, [assistantOpen]);

  useEffect(() => {
    if (!assistantOpen) return;
    const opener = document.activeElement;
    closeButton.current?.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [assistantOpen]);

  useEffect(() => {
    if (assistantOpen && thread.current) thread.current.scrollTop = messages.length ? thread.current.scrollHeight : 0;
  }, [messages, assistantOpen, busy]);

  async function changeLanguage(next: AssistantLanguage) {
    if (request.current || next === pendingLanguage) return;
    languageRequest.current?.abort();
    if (next === language) {
      languageRequest.current = null;
      setPendingLanguage(null);
      return;
    }
    const controller = new AbortController();
    languageRequest.current = controller;
    voice.resetVoice();
    setPendingLanguage(next);
    setError("");
    const controls = next === defaultAssistantLanguage ? [] : [
      ...copyKeys.map((key) => english[key]), ...voiceCopy, ...pageCopy,
    ];
    const sourceChips = originalChips.current;
    const strings = [
      ...controls,
      ...messages.flatMap(({ original }) => original.language === next ? [] : [
        original.content, ...(original.links ?? []).map(({ label }) => label),
      ]),
      ...(sourceChips.language === next ? [] : sourceChips.strings),
    ];
    try {
      const translated = await translate(strings, next, controller.signal, translations.current);
      if (languageRequest.current !== controller) return;
      let index = controls.length;
      setMessages(messages.map((item) => {
        const { original } = item;
        const content = original.language === next ? original.content : translated[index++];
        const links = original.language === next ? original.links : original.links?.map((link) => ({ ...link, label: translated[index++] }));
        return { ...item, content, links, lang: assistantLanguages[next].speech, voiceLanguage: next };
      }));
      fallbackTranslations.current.forEach((pending) => pending.abort());
      setUi(controls.length ? Object.fromEntries(copyKeys.map((key, i) => [key, translated[i]])) as typeof english : english);
      setVoiceLabels(controls.length ? translated.slice(copyKeys.length, copyKeys.length + voiceCopy.length) : voiceCopy);
      setPageLabels(controls.length
        ? Object.fromEntries(pageCopy.map((label, i) => [label, translated[copyKeys.length + voiceCopy.length + i]]))
        : {});
      setLanguage(next);
      setCatalogueNotice(false);
      setChips(sourceChips.language === next ? sourceChips.strings : translated.slice(index));
      try { localStorage.setItem(preferenceKey, next); } catch { /* Storage is optional. */ }
    } catch {
      if (!controller.signal.aborted) {
        controller.abort();
        setError(ui.translationFailed);
      }
    } finally {
      if (languageRequest.current === controller) {
        languageRequest.current = null;
        setPendingLanguage(null);
      }
    }
  }

  async function translateFallback(item: Message, sourceChips: typeof originalChips.current, index: number) {
    const controller = new AbortController();
    fallbackTranslations.current.add(controller);
    const links = item.links ?? [];
    try {
      const translated = await translate([item.content, ...links.map(({ label }) => label), ...sourceChips.strings],
        language, controller.signal, translations.current);
      if (controller.signal.aborted) return;
      setMessages((items) => items.map((entry) => entry === item ? {
        ...entry,
        content: translated[0],
        links: links.map((link, i) => ({ ...link, label: translated[i + 1] })),
        lang: assistantLanguages[language].speech,
        voiceLanguage: language,
      } : entry));
      if (originalChips.current === sourceChips && !languageRequest.current) {
        setChips(translated.slice(links.length + 1));
        setCatalogueNotice(false);
        void voice.speak(translated[0], language, index);
      }
    } catch { /* Keep the catalogue answer visible if translation is unavailable. */ }
    finally {
      fallbackTranslations.current.delete(controller);
    }
  }

  async function send(value: string) {
    const message = value.trim().slice(0, assistantMessageLimit);
    if (!message || request.current || languageRequest.current || voice.listening) return;
    const controller = new AbortController();
    request.current = controller;
    const contextMessages = messages.length > assistantHistoryLimit
      ? [messages[0], ...messages.slice(-(assistantHistoryLimit - 1))]
      : messages;
    const history = contextMessages.map(({ role, original }) =>
      ({ role, content: original.content.slice(0, assistantMessageLimit) }));
    const recentSuggestions = [...new Set([...offered.current, ...suggestions].map((item) => item.slice(0, 120)))].slice(-8);
    voice.resetVoice();
    setError("");
    setText("");
    setBusy(true);
    setChips([]);
    setCatalogueNotice(false);
    originalChips.current = { language, strings: [] };
    setChipPage(page);
    setMessages((items) => [...items, { role: "user", content: message, lang: locale, original: { content: message } }]);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history, language, page, recentSuggestions }),
        signal: controller.signal,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result) throw new Error(result?.error || "");
      const reply: Reply = result;
      offered.current = recentSuggestions;
      const replyLanguage = reply.catalogueMode ? defaultAssistantLanguage : language;
      const original = { content: reply.text, links: reply.links, language: replyLanguage };
      const item: Message = {
        role: "assistant", content: reply.text, links: reply.links,
        lang: assistantLanguages[replyLanguage].speech, voiceLanguage: replyLanguage, original,
      };
      const sourceChips = { language: replyLanguage, strings: reply.suggestions };
      originalChips.current = sourceChips;
      setMessages((items) => [...items, item]);
      setChips(reply.suggestions);
      const needsTranslation = replyLanguage !== language;
      setCatalogueNotice(needsTranslation);
      if (needsTranslation) void translateFallback(item, sourceChips, messages.length + 1);
      else void voice.speak(reply.text, replyLanguage, messages.length + 1);
    } catch (failure) {
      if (!controller.signal.aborted) {
        setMessages((items) => items.slice(0, -1));
        setError(language === defaultAssistantLanguage && failure instanceof Error && failure.message && failure.name !== "TypeError"
          ? failure.message : ui.unavailable);
        setText((draft) => draft || message);
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <AnimatePresence>
      {assistantOpen && (
        <motion.section
          id="assistant-panel"
          role="dialog"
          aria-label={ui.title}
          onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); setAssistantOpen(false); } }}
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? undefined : { opacity: 0, y: 8 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-[78px] left-3 right-3 z-50 flex h-[min(39rem,calc(100dvh-6rem))] flex-col overflow-hidden rounded-[1.5rem] border border-gold/40 bg-ivory-50 text-navy shadow-lift lg:bottom-20 lg:left-auto lg:right-6 lg:w-[450px]"
        >
          <header className="flex shrink-0 items-center gap-2.5 bg-gradient-to-r from-[#072c20] to-[#0e3c2c] px-4 py-3.5 text-ivory">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold text-gold">
              <BriefcaseBusiness aria-hidden="true" className="h-5 w-5" />
            </span>
            <p className="min-w-0 flex-1 border-l border-gold/60 pl-3 font-display text-xl leading-tight">{ui.title}</p>
            <button type="button" onClick={() => voice.setAudioMuted(!voice.muted)}
              aria-label={voice.muted ? ui.unmute : ui.mute}
              title={voice.muted ? ui.unmute : ui.mute}
              className={`${roundControl} ${voice.muted ? "bg-white/10" : "bg-gold text-navy"} hover:ring-1 hover:ring-ivory`}>
              {voice.muted ? <VolumeX aria-hidden="true" className="h-4 w-4" /> : <Volume2 aria-hidden="true" className="h-4 w-4" />}
            </button>
            <button ref={closeButton} type="button" onClick={() => setAssistantOpen(false)} aria-label={ui.close}
              className={`${roundControl} bg-white/10 hover:bg-white/20`}>
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </header>

          <label className="grid shrink-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-2 border-b border-gold/20 bg-white/70 px-3 py-2.5 sm:gap-4 sm:px-4">
            <span className="flex min-w-0 items-center gap-2 text-xs font-semibold leading-tight text-emerald">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald/5">
                <Globe2 aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="[overflow-wrap:anywhere]">{ui.language}</span>
            </span>
            <span className="relative min-w-0">
              <select value={pendingLanguage ?? language} disabled={busy} onChange={(event) => changeLanguage(event.target.value as AssistantLanguage)}
                className="h-10 w-full min-w-0 appearance-none truncate rounded-xl border border-gold/60 bg-ivory-50 py-1 pl-3 pr-8 text-sm font-medium text-navy shadow-sm hover:border-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald disabled:opacity-60">
                {Object.entries(assistantLanguages).map(([id, option]) => <option key={id} value={id} lang={option.speech}>{option.label}</option>)}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald" />
            </span>
          </label>

          <div ref={thread} role="log" aria-label={ui.log} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-gradient-to-b from-ivory to-ivory-50 px-3 py-4 sm:px-4">
            <div className="flex items-start gap-2">
              <span aria-hidden="true" className={replyAvatar}><Bot className="h-4 w-4" /></span>
              <p lang={locale} className={replyBubble}>{assistantWelcome[locale]}</p>
            </div>
            {messages.map((message, i) => (
              <div key={i} className={`flex items-start gap-2 ${message.role === "user" ? "justify-end" : ""}`}>
                {message.role === "assistant" && <span aria-hidden="true" className={replyAvatar}><Bot className="h-4 w-4" /></span>}
                <div className={`min-w-0 ${message.role === "user" ? "max-w-[84%]" : "max-w-[calc(100%-2.25rem)]"}`}>
                  <p lang={message.lang} className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${message.role === "user"
                    ? "w-fit rounded-2xl bg-[#093626] px-3.5 py-2.5 text-sm leading-relaxed text-ivory shadow-sm"
                    : replyBubble}`}>
                    {message.content}
                  </p>
                  {message.role === "assistant" && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {message.links?.map((link, index) => link.href.startsWith("https://")
                        ? <a key={index} href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>{link.label}</a>
                        : <Link key={index} href={link.href} onClick={() => setAssistantOpen(false)} className={linkClass}>{link.href === "/fleet" && <Car className="h-3.5 w-3.5" aria-hidden="true" />}{link.href === "/contact#enquiry" && <Mail className="h-3.5 w-3.5" aria-hidden="true" />}{link.label}</Link>)}
                      <button type="button" disabled={translating} aria-label={voice.playback?.id === i && voice.playback.state === "playing" ? ui.pause : voice.playback?.id === i && voice.playback.state === "loading" ? ui.loading : ui.play}
                        onClick={() => void voice.speak(message.content, message.voiceLanguage ?? language, i, true)}
                        className="grid h-8 w-8 place-items-center rounded-full border border-gold bg-ivory-50 text-emerald hover:bg-ivory">
                        {voice.playback?.id === i && voice.playback.state === "loading" ? <LoaderCircle aria-hidden="true" className="h-3.5 w-3.5 motion-safe:animate-spin" />
                          : voice.playback?.id === i && voice.playback.state === "playing" ? <Pause aria-hidden="true" className="h-3.5 w-3.5" />
                          : <Play aria-hidden="true" className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  )}
                </div>
                {message.role === "user" && <span aria-hidden="true" className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#093626] text-ivory"><UserRound className="h-4 w-4" /></span>}
              </div>
            ))}
            {(busy || translating) && (
              <div className="flex items-start gap-2">
                <span aria-hidden="true" className={replyAvatar}><Bot className="h-4 w-4" /></span>
                <p className={replyBubble}>{translating ? ui.translating : ui.thinking}</p>
              </div>
            )}
            {(suggestions.length > 0 || pageLinks.length > 0) && (
              <div className="flex flex-wrap items-start gap-1.5 border-t border-navy/10 pt-3">
                {suggestions.map((suggestion, index) => (
                  <button key={index} type="button" onClick={() => send(suggestion)} disabled={busy || translating || voice.listening}
                    className="min-h-10 max-w-full rounded-2xl bg-white px-2.5 py-1.5 text-left text-xs font-medium text-emerald ring-1 ring-navy/15 hover:bg-ivory disabled:opacity-50">
                    {suggestion}
                  </button>
                ))}
                {pageLinks.map((destination) => {
                  const { href, label } = assistantDestinations[destination];
                  return (
                    <Link key={destination} href={href} onClick={() => setAssistantOpen(false)} className={linkClass}>
                      {pageLabels[label] ?? label}
                      <ArrowUpRight aria-hidden="true" className="h-3 w-3 shrink-0" />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <form onSubmit={(event) => { event.preventDefault(); void send(text); }} className="shrink-0 border-t border-navy/10 bg-white p-3">
            <div className="flex items-end gap-2 rounded-full border border-gold bg-ivory-50 p-1.5 focus-within:border-emerald">
              <button type="button" disabled={busy || translating} aria-label={voice.listening ? ui.stop : ui.microphone}
                title={voice.listening ? ui.stop : ui.microphone}
                onClick={() => voice.toggleMicrophone(locale, (transcript) => {
                  if (transcript) setText((draft) => [draft.trim(), transcript].filter(Boolean).join(" ").slice(0, assistantMessageLimit));
                  input.current?.focus({ preventScroll: true });
                })}
                className={`${roundControl} ${voice.listening ? "bg-emerald text-ivory" : "bg-ivory-50 text-emerald ring-1 ring-navy/15"} disabled:opacity-50`}>
                {voice.listening ? <Square aria-hidden="true" className="h-3.5 w-3.5" /> : <Mic aria-hidden="true" className="h-4 w-4" />}
              </button>
              <textarea ref={input} value={text} onChange={(event) => setText(event.target.value)} lang={locale}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }}
                rows={1} maxLength={assistantMessageLimit} placeholder={ui.write} aria-label={ui.message}
                className="min-h-9 max-h-24 min-w-0 flex-1 resize-none bg-transparent px-1 py-2 text-base leading-5 outline-none [field-sizing:content] sm:text-sm" />
              <button type="submit" disabled={busy || translating || voice.listening || !text.trim()} aria-label={ui.send}
                className={`${roundControl} bg-emerald text-ivory disabled:opacity-50`}>
                <Send aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
            {error && <p role="alert" className="mt-2 text-xs text-coral-600">{error}</p>}
            {voice.status && <p role="status" className="mt-2 text-xs text-navy/75">{voiceLabels[voiceCopy.indexOf(voice.status)] ?? voice.status}</p>}
            {catalogueNotice && <p role="status" className="mt-2 text-xs text-navy/75">{ui.catalogue}</p>}
          </form>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
