"use client";

import { useEffect, useRef, useState } from "react";

import { assistantLanguages, type AssistantLanguage } from "@/lib/assistant-languages";

type Recognition = {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

// The browser does not expose voice gender. Match known female voices and explicit provider labels.
const femaleVoice = /\bfemale\b|\b(?:heera|neerja|sangeeta|lekha|veena|swara|shreya|sobhana|pallavi|shruti|sapna|kaveri|banhi|aarohi)\b/i;

export function useAssistantVoice(open: boolean) {
  const [muted, setMuted] = useState(true);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState("");
  const [playback, setPlayback] = useState<{ id: number; state: "loading" | "playing" | "paused" } | null>(null);
  const sound = useRef<{ id: number; request: AbortController; audio?: HTMLAudioElement; url?: string; paused?: boolean } | null>(null);
  const audioCache = useRef(new Map<string, Blob>());
  const recognition = useRef<Recognition | null>(null);
  const currentUtterance = useRef<SpeechSynthesisUtterance | null>(null);
  const isMuted = useRef(true);
  const isOpen = useRef(open);

  function stopSpeaking() {
    const active = sound.current;
    sound.current = null;
    if (active) {
      active.request.abort();
      active.audio?.pause();
      if (active.url) URL.revokeObjectURL(active.url);
    }
    setPlayback(null);
    if (!currentUtterance.current) return;
    currentUtterance.current = null;
    window.speechSynthesis.cancel();
  }

  function stopListening() {
    const active = recognition.current;
    if (!active) return;
    recognition.current = null;
    active.abort();
    setListening(false);
  }

  useEffect(() => {
    isOpen.current = open;
    if (!open) {
      stopListening();
      stopSpeaking();
      setStatus("");
    }
    return () => {
      isOpen.current = false;
      stopListening();
      stopSpeaking();
    };
  }, [open]);

  function setAudioMuted(value: boolean) {
    isMuted.current = value;
    setMuted(value);
    if (value) stopSpeaking();
    setStatus("");
  }

  function speakInBrowser(text: string, language: string, active: NonNullable<typeof sound.current>) {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      stopSpeaking();
      setStatus("Spoken replies are unavailable in this browser.");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    const voices = window.speechSynthesis.getVoices();
    const locale = language.toLowerCase();
    const base = locale.split("-")[0];
    const matchingVoices = voices.filter((item) => item.lang.toLowerCase().split("-")[0] === base);
    const exact = (item: SpeechSynthesisVoice) => item.lang.toLowerCase() === locale;
    const female = matchingVoices.filter((item) => femaleVoice.test(item.name));
    const voice = female.find(exact) ?? female[0] ?? matchingVoices.find(exact) ?? matchingVoices[0];
    if (voice) utterance.voice = voice;
    if (voices.length && !voice) {
      stopSpeaking();
      setStatus("Audio is temporarily unavailable for this language.");
      return;
    }
    utterance.onend = () => { if (sound.current === active) stopSpeaking(); };
    utterance.onerror = () => {
      if (currentUtterance.current !== utterance) return;
      stopSpeaking();
      setStatus("Audio could not play. Use the play button to try again.");
    };
    currentUtterance.current = utterance;
    try {
      window.speechSynthesis.speak(utterance);
      setPlayback({ id: active.id, state: "playing" });
    } catch {
      stopSpeaking();
      setStatus("Audio could not play. Use the play button to try again.");
    }
  }

  async function speak(text: string, language: AssistantLanguage, id: number, manual = false) {
    if (!isOpen.current || (!manual && isMuted.current) || recognition.current) return;
    if (manual && isMuted.current) setAudioMuted(false);
    const previous = sound.current;
    if (previous?.id === id) {
      if (playback?.state === "loading") { stopSpeaking(); return; }
      const paused = !previous.paused;
      previous.paused = paused;
      try {
        if (previous.audio) {
          if (paused) previous.audio.pause();
          else await previous.audio.play();
        } else if (paused) window.speechSynthesis.pause();
        else window.speechSynthesis.resume();
        if (sound.current === previous) setPlayback({ id, state: paused ? "paused" : "playing" });
      } catch { stopSpeaking(); setStatus("Audio could not play. Select Play to try again."); }
      return;
    }
    stopSpeaking();
    setStatus("");
    const active: NonNullable<typeof sound.current> = { id, request: new AbortController() };
    sound.current = active;
    setPlayback({ id, state: "loading" });
    try {
      const clip = text.slice(0, 2200);
      const key = `${language}:${clip}`;
      let blob = audioCache.current.get(key);
      if (!blob) {
        const response = await fetch("/api/assistant/speech", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: clip, language }),
          signal: active.request.signal,
        });
        if (!response.ok) throw new Error("Speech unavailable");
        blob = await response.blob();
        if (audioCache.current.size >= 8) {
          const oldest = audioCache.current.keys().next().value;
          if (oldest) audioCache.current.delete(oldest);
        }
        audioCache.current.set(key, blob);
      }
      if (sound.current !== active) return;
      active.url = URL.createObjectURL(blob);
      active.audio = new Audio(active.url);
      active.audio.onended = () => { if (sound.current === active) stopSpeaking(); };
      await active.audio.play();
      if (sound.current === active) setPlayback({ id, state: "playing" });
    } catch (error) {
      if (sound.current !== active) return;
      if (active.audio && error instanceof DOMException && error.name === "NotAllowedError") {
        active.paused = true;
        setPlayback({ id, state: "paused" });
        return;
      }
      active.audio = undefined;
      speakInBrowser(text, assistantLanguages[language].speech, active);
    }
  }

  function toggleMicrophone(language: string, onText: (text: string) => void) {
    if (recognition.current) {
      recognition.current.stop();
      return;
    }
    const browser = window as SpeechWindow;
    const Recognizer = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Recognizer) {
      setStatus("Voice input is unavailable in this browser. You can type your message.");
      return;
    }
    stopSpeaking();
    const active = new Recognizer();
    active.lang = language;
    recognition.current = active;
    active.onresult = (event) => {
      if (recognition.current !== active) return;
      onText(Array.from(event.results, (result) => result[0]?.transcript ?? "").join(" ").trim());
      setStatus("Review or edit your message before sending.");
    };
    active.onerror = ({ error }) => {
      if (recognition.current !== active) return;
      if (error === "not-allowed" || error === "service-not-allowed") setStatus("Allow microphone access in your browser, or type your message.");
      else if (error === "no-speech") setStatus("No speech detected. Try again.");
      else setStatus("Voice input could not start for this language. Try typing your message.");
    };
    active.onend = () => {
      if (recognition.current !== active) return;
      recognition.current = null;
      setListening(false);
      setStatus((previous) => previous === "Listening…" ? "" : previous);
    };
    try {
      active.start();
      setListening(true);
      setStatus("Listening…");
    } catch {
      recognition.current = null;
      setStatus("The microphone could not start. You can type your message.");
    }
  }

  function resetVoice() {
    stopListening();
    stopSpeaking();
    setStatus("");
  }

  return { playback, muted, setAudioMuted, listening, status, speak, toggleMicrophone, resetVoice };
}
