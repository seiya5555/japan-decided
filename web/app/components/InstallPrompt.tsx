"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { X } from "./Icons";

// "Add to Home Screen": one tap on Android/Chrome (beforeinstallprompt), short steps on iPhone Safari.
// Hidden once installed or dismissed. Installed, the SOS screen and every card open without signal.
type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const KEY = "jd-install-dismissed";
const noop = () => () => {};

export function InstallPrompt() {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [gone, setGone] = useState(false);
  const env = useSyncExternalStore(
    noop,
    () => {
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (standalone || localStorage.getItem(KEY)) return "hide";
      return /iPhone|iPad|iPod/i.test(navigator.userAgent) ? "ios" : "other";
    },
    () => "hide",
  );
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIP);
    };
    window.addEventListener("beforeinstallprompt", on);
    return () => window.removeEventListener("beforeinstallprompt", on);
  }, []);

  if (gone || env === "hide" || (env === "other" && !evt)) return null;
  const close = () => {
    localStorage.setItem(KEY, "1");
    setGone(true);
  };
  return (
    <section className="rise mt-5 flex items-start gap-3 rounded-3xl bg-white p-4 ring-1 ring-stone-200/80">
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">Add Komatta to your home screen</p>
        <p className="mt-0.5 text-sm text-stone-600">Opens in one tap, and SOS and every card work without signal.</p>
        {env === "ios" ? (
          <p className="mt-2 text-sm text-stone-700">
            In Safari, tap <span className="font-semibold">Share</span> <span aria-hidden>⎋</span>, then <span className="font-semibold">Add to Home Screen</span>.
          </p>
        ) : (
          <button
            type="button"
            onClick={async () => {
              await evt!.prompt();
              await evt!.userChoice;
              close();
            }}
            className="mt-3 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white active:brightness-95"
          >
            Add to home screen
          </button>
        )}
      </div>
      <button type="button" onClick={close} aria-label="Not now" className="rounded-full p-1.5 text-stone-400 active:bg-stone-100">
        <X size={16} />
      </button>
    </section>
  );
}
