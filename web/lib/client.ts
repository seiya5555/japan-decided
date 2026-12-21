"use client";

// Browser-only helpers: saved cards + recent questions (localStorage, never sent anywhere),
// text-to-speech for the Japanese line, and voice input.
import type { Lang } from "./i18n";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

// ---------- localStorage store ----------
type Recent = { q: string; item_id: string | null; at: number };
export type Purchase = { id: string; shop: string; date: string }; // date: YYYY-MM-DD
// "My cards": filled once, reused on the taxi, allergy and diet cards. Never leaves the phone.
export type Profile = { hotel: string; allergies: string[]; severe: boolean; diet: string | null };
export const EMPTY_PROFILE: Profile = { hotel: "", allergies: [], severe: false, diet: null };
type State = { saved: string[]; recent: Recent[]; purchases: Purchase[]; done: string[]; lang: Lang; profile: Profile };
const KEY = "jd:v1";
const EMPTY: State = { saved: [], recent: [], purchases: [], done: [], lang: "en", profile: EMPTY_PROFILE };
let cache: State | null = null;
const listeners = new Set<() => void>();

function read(): State {
  if (cache) return cache;
  try {
    cache = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    cache = EMPTY;
  }
  return cache!;
}
function write(next: State) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore() {
  const state = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggleSaved = useCallback((id: string) => {
    const s = read();
    write({ ...s, saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [id, ...s.saved] });
  }, []);
  const addRecent = useCallback((q: string, item_id: string | null) => {
    const s = read();
    const recent = [{ q, item_id, at: Date.now() }, ...s.recent.filter((r) => r.q.toLowerCase() !== q.toLowerCase())].slice(0, 6);
    write({ ...s, recent });
  }, []);
  const clearRecent = useCallback(() => write({ ...read(), recent: [] }), []);
  const addPurchase = useCallback((shop: string, date: string) => {
    const s = read();
    const p = { id: `${Date.now()}`, shop: shop.trim() || "Tax-free shop", date };
    write({ ...s, purchases: [...s.purchases, p].sort((a, b) => a.date.localeCompare(b.date)) });
  }, []);
  const removePurchase = useCallback((id: string) => {
    const s = read();
    write({ ...s, purchases: s.purchases.filter((p) => p.id !== id) });
  }, []);
  const toggleDone = useCallback((id: string) => {
    const s = read();
    write({ ...s, done: s.done.includes(id) ? s.done.filter((x) => x !== id) : [...s.done, id] });
  }, []);
  const setLang = useCallback((lang: Lang) => write({ ...read(), lang }), []);
  const setProfile = useCallback((patch: Partial<Profile>) => {
    const s = read();
    write({ ...s, profile: { ...EMPTY_PROFILE, ...s.profile, ...patch } });
  }, []);
  return { ...state, profile: { ...EMPTY_PROFILE, ...state.profile }, setLang, setProfile, toggleSaved, addRecent, clearRecent, addPurchase, removePurchase, toggleDone };
}

// ---------- speech out ----------
// Returns "ok", "no_voice" (the device has no voice for this language, e.g. Windows without
// the Japanese pack) or "unsupported", so the UI can say so instead of failing silently.
export type SpeakResult = "ok" | "no_voice" | "unsupported";
export function speak(text: string, lang = "ja-JP"): SpeakResult {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return "unsupported";
  const synth = window.speechSynthesis;
  synth.cancel();
  const voices = synth.getVoices();
  const voice = voices.find((v) => v.lang.replace("_", "-").toLowerCase().startsWith(lang.slice(0, 2)));
  // Voices load lazily; an empty list means "not known yet", so try anyway.
  if (voices.length && !voice) return "no_voice";
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.9;
  if (voice) u.voice = voice;
  synth.speak(u);
  return "ok";
}

export const SPEAK_MSG: Record<Exclude<SpeakResult, "ok">, string> = {
  no_voice: "This device has no Japanese voice. Show the screen instead.",
  unsupported: "Audio isn't available in this browser. Show the screen instead.",
};

// ---------- speech in ----------
type Rec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

export function useVoiceInput(onText: (t: string, final: boolean) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Rec | null>(null);
  const cb = useRef(onText);
  useEffect(() => {
    cb.current = onText;
  });

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "en-US";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      let text = "";
      let final = false;
      for (let i = 0; i < e.results.length; i++) {
        text += e.results[i][0].transcript;
        if (e.results[i].isFinal) final = true;
      }
      cb.current(text, final);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection runs once on mount
    setSupported(true);
  }, []);

  const toggle = useCallback(() => {
    const r = rec.current;
    if (!r) return;
    if (listening) {
      r.stop();
      setListening(false);
    } else {
      try {
        r.start();
        setListening(true);
      } catch {
        setListening(false);
      }
    }
  }, [listening]);

  return { supported, listening, toggle };
}

export function nowHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

// Android or not, read once on the client (false during server render, so the iPhone link is the default).
const noop = () => () => {};
export function useIsAndroid(): boolean {
  return useSyncExternalStore(noop, () => /Android/i.test(navigator.userAgent), () => false);
}
