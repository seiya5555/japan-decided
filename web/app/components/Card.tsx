"use client";

import Link from "next/link";
import { useState } from "react";
import type { CatalogItem, Engine, Urgency } from "@/lib/types";
import { CATEGORY_LABEL, CONSTRAINT_LABEL, PHONE, URGENCY_LABEL } from "@/lib/constants";
import { ALLERGENS, DIETS, SHOW_EN, buildAllergy, buildDiet, buildTaxi, type Built } from "@/lib/phrases";
import { hue } from "@/lib/theme";
import { catalogById } from "@/lib/catalog";
import { PLAN_B, SIGNS } from "@/lib/signs";
import { NEXT_STEPS } from "@/lib/next";
import { speak, SPEAK_MSG, useIsAndroid, useStore } from "@/lib/client";
import { ArrowRight, Bookmark, CATEGORY_ICON, Expand, External, Phone, Share, Speaker } from "./Icons";
import { ShowSheet } from "./ShowSheet";
import { NearbyBins } from "./NearbyBins";

const KIND = { use: "Use this", show: "Show this", call: "Call now" } as const;

const URGENCY_CLS: Record<Urgency, string> = {
  low: "bg-stone-100 text-stone-600",
  medium: "bg-amber-100 text-amber-800",
  high: "bg-orange-100 text-orange-800",
  emergency: "bg-shu text-white",
};
const URGENCY_DOT: Record<Urgency, string> = { low: "bg-stone-400", medium: "bg-amber-500", high: "bg-orange-500", emergency: "bg-white" };

export function CallButton({ kind, big }: { kind: "call_119" | "call_110"; big?: boolean }) {
  const num = kind === "call_119" ? PHONE.ambulance_fire : PHONE.police;
  const what = kind === "call_119" ? "Ambulance · Fire" : "Police";
  return (
    <a
      href={`tel:${num}`}
      className={`group flex w-full items-center gap-4 rounded-2xl bg-shu px-5 text-white active:brightness-95 ${big ? "py-5" : "py-4"}`}
    >
      <span className={`flex shrink-0 items-center justify-center rounded-full bg-white/20 ${big ? "h-14 w-14" : "h-11 w-11"}`}>
        <Phone size={big ? 26 : 20} />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className={`tnum block leading-none font-bold tracking-tight ${big ? "text-[2.6rem]" : "text-3xl"}`}>{num}</span>
        <span className="mt-1.5 block text-sm font-medium opacity-90">{what}</span>
      </span>
      <span className="rounded-full bg-white px-4 py-2 text-sm font-bold text-shu">Call</span>
    </a>
  );
}

export type CardMeta = { urgency?: Urgency; constraints?: string[]; engine?: Engine | null; ms?: number };

const ENGINE_LABEL: Record<Engine, string> = {
  model: "Answered by the Adaption-trained model",
  replay: "Recorded answer of the trained model",
  matcher: "Demo matcher · not AI",
};

function Overline({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-[11px] font-bold tracking-[0.08em] uppercase ${className}`}>{children}</p>;
}

export function Card({ item, say, meta, onNotThis, h1 }: { item: CatalogItem; say?: string; meta?: CardMeta; onNotThis?: () => void; h1?: boolean }) {
  // The iPhone-only app can't open on Android: lead with the alt link (Google Maps) there instead.
  const android = useIsAndroid();
  const appOnly = item.source.includes("App Store") && !!item.alt_url;
  const main = android && appOnly ? { url: item.alt_url!, source: item.alt_source ?? "Map" } : { url: item.url, source: item.source };
  const firstStep = android && appOnly ? `Open ${main.source} to find the nearest one.` : item.first_step;
  const second = android && appOnly ? null : item.alt_url ? { url: item.alt_url, source: item.alt_source } : null;
  const Title = h1 ? "h1" : "h2";
  const [showing, setShowing] = useState(false);
  const [shared, setShared] = useState(false);
  const { saved, toggleSaved } = useStore();
  const isSaved = saved.includes(item.id);
  const isCall = item.card === "call";
  const callKind = item.id === "call_110" ? "call_110" : "call_119";
  const Icon = CATEGORY_ICON[item.category] ?? CATEGORY_ICON.none;
  const h = hue(item.category);
  const [taxiBuilt, setBuilt] = useState<Built | null>(null);
  const { profile } = useStore();
  // Allergy and diet come from "My cards" so they are remembered; the taxi destination is per ride.
  const built = item.id === "allergy" ? buildAllergy(profile.allergies, profile.severe) : item.id === "diet" ? (profile.diet ? buildDiet(profile.diet) : null) : taxiBuilt;
  const [notice, setNotice] = useState<string | null>(null);
  const ja = built?.ja ?? item.show_ja;
  const en = built?.en ?? SHOW_EN[item.id];
  const big = built?.big;

  function play() {
    if (!ja) return;
    const r = speak(big ? `${big}。${ja}` : ja);
    if (r !== "ok") {
      setNotice(SPEAK_MSG[r]);
      setTimeout(() => setNotice(null), 3500);
    }
  }

  async function share() {
    const url = `${location.origin}/card/${item.id}`;
    try {
      if (navigator.share) await navigator.share({ title: item.title, text: item.first_step, url });
      else {
        await navigator.clipboard.writeText(url);
        setShared(true);
        setTimeout(() => setShared(false), 1500);
      }
    } catch {}
  }

  return (
    <article className="rise overflow-hidden rounded-[22px] bg-white ring-1 ring-stone-200">
      {/* A thin rule in the topic's colour, like a line colour on a station sign */}
      <div className={`h-1 ${h.bar}`} aria-hidden />
      <header className="border-b border-stone-100 px-5 pt-4 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${h.chip}`}>
              <Icon size={21} />
            </span>
            <div>
              <Overline className={h.ink}>{CATEGORY_LABEL[item.category]}</Overline>
              <p className="mt-0.5 text-xs font-medium text-stone-500">{KIND[item.card]}</p>
            </div>
          </div>
          {!isCall ? (
            <div className="flex gap-1.5">
              <button type="button" onClick={share} aria-label="Share this card" className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-stone-600 ring-1 ring-stone-200 active:bg-stone-50">
                {shared ? <span className="text-[9px] font-bold">Copied</span> : <Share size={17} />}
              </button>
              <button
                type="button"
                onClick={() => toggleSaved(item.id)}
                aria-label={isSaved ? "Remove from saved" : "Save this card"}
                aria-pressed={isSaved}
                className={`flex h-9 w-9 items-center justify-center rounded-full ring-1 ${isSaved ? "bg-ink text-white ring-ink" : "bg-white text-stone-600 ring-stone-200 active:bg-stone-50"}`}
              >
                <Bookmark size={17} filled={isSaved} />
              </button>
            </div>
          ) : null}
        </div>
        <Title className="mt-3.5 text-[1.65rem] leading-[1.18] font-bold tracking-[-0.015em] text-balance text-ink">{item.title}</Title>
        {meta && (meta.urgency || meta.constraints?.length) ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {meta.urgency ? (
              <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${URGENCY_CLS[meta.urgency]}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${URGENCY_DOT[meta.urgency]}`} />
                {URGENCY_LABEL[meta.urgency]}
              </span>
            ) : null}
            {meta.constraints?.map((c) => (
              <span key={c} className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-stone-700 ring-1 ring-stone-200">
                {CONSTRAINT_LABEL[c] ?? c}
              </span>
            ))}
          </div>
        ) : null}
      </header>

      <div className="px-5 pt-4 pb-5">
        {say ? (
          <p className="border-l-2 border-stone-300 pl-3 text-[15px] leading-relaxed text-stone-700">{say}</p>
        ) : null}

        <div className={say ? "mt-5" : ""}>
          <Overline className="text-stone-400">What to do</Overline>
          <div className="mt-2 flex gap-3">
            <span className="tnum flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">1</span>
            <p className="pt-0.5 text-[16px] leading-relaxed font-medium text-ink">{firstStep}</p>
          </div>
          {NEXT_STEPS[item.id] ? (
            <>
              <p className="mt-4 text-[11px] font-semibold tracking-wide text-stone-500 uppercase">Then</p>
              <ol className="mt-1.5 space-y-2">
                {NEXT_STEPS[item.id].map((s, i) => (
                  <li key={s} className="flex gap-3">
                    <span className="tnum flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold text-stone-600 ring-1 ring-stone-300">{i + 2}</span>
                    <p className="pt-0.5 text-[15px] leading-relaxed text-stone-700">{s}</p>
                  </li>
                ))}
              </ol>
            </>
          ) : null}
        </div>

        {ja ? (
          <div className="mt-5 overflow-hidden rounded-2xl bg-kin ring-1 ring-amber-200/70">
            <div className="flex items-center justify-between px-4 pt-3.5">
              <Overline className="text-amber-800">Show staff · 日本語</Overline>
            </div>
            <Builder id={item.id} onChange={setBuilt} />
            {big ? <p className="mx-4 mt-2 rounded-xl bg-white px-3 py-2 text-2xl font-bold break-words text-ink">{big}</p> : null}
            <p lang="ja" className="px-4 pt-2 text-[1.35rem] leading-[1.55] font-bold text-ink">
              {ja}
            </p>
            {en ? <p className="px-4 pt-1.5 text-sm leading-relaxed text-stone-600">{en}</p> : null}
            {notice ? (
              <p role="status" className="mx-4 mt-2 rounded-lg bg-ink px-3 py-2 text-xs text-white">
                {notice}
              </p>
            ) : null}
            <div className="mt-3.5 grid grid-cols-[1fr_auto] gap-2 border-t border-amber-200/70 bg-amber-50/60 p-2.5">
              <button type="button" onClick={() => setShowing(true)} className="flex items-center justify-center gap-2 rounded-xl bg-ink py-2.5 text-sm font-semibold text-white active:bg-black">
                <Expand size={17} /> Show full screen
              </button>
              <button type="button" onClick={play} className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-amber-200 active:bg-amber-50" aria-label="Play the Japanese aloud">
                <Speaker size={17} /> Play
              </button>
            </div>
          </div>
        ) : null}

        {item.id === "trash" ? <NearbyBins /> : null}

        {SIGNS[item.id] ? <SignTable id={item.id} /> : null}

        {["taxfree_refund", "taxfree_airport", "departure_tax"].includes(item.id) ? (
          <Link href="/leaving" className="mt-5 flex items-center justify-between rounded-2xl bg-stone-50 px-4 py-3 text-sm font-semibold text-ink ring-1 ring-stone-200 active:bg-stone-100">
            <span>Leaving Japan checklist + 90-day tracker</span>
            <ArrowRight size={15} />
          </Link>
        ) : null}

        <div className="mt-5">
          {isCall ? (
            <CallButton kind={callKind} />
          ) : item.id === "hotline" || item.id === "fallback" ? (
            <a href={`tel:${PHONE.jnto_hotline}`} className={`flex w-full items-center justify-between rounded-2xl ${h.cta} px-5 py-4 font-semibold text-white active:brightness-95`}>
              <span className="flex items-center gap-2.5">
                <Phone size={18} /> <span className="tnum">{PHONE.jnto_hotline}</span>
              </span>
              <span className="text-sm opacity-90">24h · English</span>
            </a>
          ) : main.url ? (
            <a href={main.url} target="_blank" rel="noopener noreferrer" className={`flex w-full items-center justify-between gap-3 rounded-2xl ${h.cta} px-5 py-4 text-white active:brightness-95`}>
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold tracking-wide text-white/75 uppercase">{main.source.includes("App Store") ? "Get the app · free" : MAP_SOURCES.has(main.source) ? "Open map" : "Official site"}</span>
                <span className="block truncate font-semibold">{main.source}</span>
              </span>
              <External size={18} className="shrink-0" />
            </a>
          ) : null}
        </div>

        {second ? (
          <a href={second.url} target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center justify-between rounded-2xl px-5 py-3 text-sm font-semibold text-ink ring-1 ring-stone-200 active:bg-stone-50">
            <span>Or open {second.source}</span>
            <External size={16} className="shrink-0 text-stone-500" />
          </a>
        ) : null}

        {PLAN_B[item.id] && catalogById.get(PLAN_B[item.id].to) ? (
          <Link href={`/card/${PLAN_B[item.id].to}`} className="mt-3 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm ring-1 ring-stone-200 active:bg-stone-50">
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold tracking-wide text-stone-400 uppercase">If that doesn&apos;t work</span>
              <span className="block font-semibold text-ink">{PLAN_B[item.id].text}</span>
            </span>
            <ArrowRight size={15} className="shrink-0 text-stone-500" />
          </Link>
        ) : null}
      </div>

      <footer className="flex items-center justify-between gap-3 border-t border-stone-100 px-5 py-3 text-xs text-stone-500">
        <span className="min-w-0 truncate">
          {isCall ? "Number fixed in code · shown without waiting for AI" : `${item.source === "none" ? "Written by us" : item.source} · checked ${item.checked_at}`}
        </span>
        {onNotThis ? (
          <button type="button" onClick={onNotThis} className="shrink-0 rounded-full bg-stone-100 px-3 py-1.5 font-semibold text-stone-700 active:bg-stone-200">
            Not this?
          </button>
        ) : (
          <Link href={`/card/${item.id}`} className="flex shrink-0 items-center gap-1 font-semibold text-stone-700">
            Open <ArrowRight size={13} />
          </Link>
        )}
      </footer>

      {meta?.engine ? (
        <div className={`flex items-center justify-between px-5 py-2 text-[11px] font-medium ${meta.engine === "model" ? "bg-ai text-white" : "bg-stone-100 text-stone-600"}`}>
          <span>{ENGINE_LABEL[meta.engine]}</span>
          {typeof meta.ms === "number" ? <span className="tnum">{(meta.ms / 1000).toFixed(2)} s</span> : null}
        </div>
      ) : null}

      {showing && ja ? <ShowSheet ja={ja} en={en} big={big} context={item.title} onClose={() => setShowing(false)} /> : null}
    </article>
  );
}

const MAP_SOURCES = new Set(["Google Maps", "Coin Locker Navi"]);

// Decodes the Japanese the traveller will see on the spot (panel buttons, bin labels).
function SignTable({ id }: { id: string }) {
  const t = SIGNS[id];
  return (
    <section className="mt-5">
      <Overline className="text-stone-400">What the signs say · {t.title}</Overline>
      <dl className="mt-2 divide-y divide-stone-100 overflow-hidden rounded-2xl ring-1 ring-stone-200">
        {t.rows.map((r) => (
          <div key={r.ja} className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-3 px-4 py-2.5 ${r.warn ? "bg-red-50" : "bg-white"}`}>
            <dt lang="ja" className="text-[17px] font-bold text-ink">{r.ja}</dt>
            <dd className={`text-sm ${r.warn ? "font-semibold text-red-700" : "text-stone-600"}`}>{r.en}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// Lets the traveller fill in the blank in the Japanese: which allergen, which diet, where to go.
function Builder({ id, onChange }: { id: string; onChange: (b: Built | null) => void }) {
  const { profile, setProfile } = useStore();
  const [dest, setDest] = useState("");
  const setDestAndBuild = (v: string) => {
    setDest(v);
    onChange(buildTaxi(v));
  };

  if (id === "allergy") {
    const picked = profile.allergies;
    return (
      <div className="px-4 pt-2">
        <p className="text-xs font-semibold text-stone-600">Tap what you can&apos;t eat. The Japanese updates and is remembered:</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {ALLERGENS.map((a) => {
            const on = picked.includes(a.id);
            return (
              <button
                key={a.id}
                type="button"
                aria-pressed={on}
                onClick={() => setProfile({ allergies: on ? picked.filter((x) => x !== a.id) : [...picked, a.id] })}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${on ? "bg-ink text-white ring-ink" : "bg-white text-stone-700 ring-amber-200"}`}
              >
                {a.en}
              </button>
            );
          })}
        </div>
        <label className="mt-2.5 flex items-center gap-2 text-xs font-semibold text-stone-700">
          <input type="checkbox" checked={profile.severe} onChange={(e) => setProfile({ severe: e.target.checked })} className="h-4 w-4 accent-shu" />
          Severe — even a trace is dangerous
        </label>
      </div>
    );
  }
  if (id === "diet") {
    return (
      <div className="flex gap-1.5 px-4 pt-2" role="radiogroup" aria-label="Your diet">
        {DIETS.map((d) => (
          <button
            key={d.id}
            type="button"
            role="radio"
            aria-checked={profile.diet === d.id}
            onClick={() => setProfile({ diet: profile.diet === d.id ? null : d.id })}
            className={`flex-1 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ring-1 ${profile.diet === d.id ? "bg-ink text-white ring-ink" : "bg-white text-stone-700 ring-amber-200"}`}
          >
            {d.id}
          </button>
        ))}
      </div>
    );
  }
  if (id === "taxi") {
    const canSave = dest.trim() && dest.trim() !== profile.hotel;
    return (
      <div className="px-4 pt-2">
        <label htmlFor="taxi-dest" className="text-xs font-semibold text-stone-600">
          Paste where you&apos;re going (Japanese works best):
        </label>
        <input
          id="taxi-dest"
          value={dest}
          onChange={(e) => setDestAndBuild(e.target.value)}
          placeholder="e.g. 東京都台東区浅草2-3-1"
          className="mt-1.5 w-full rounded-xl bg-white px-3 py-2.5 text-base ring-1 ring-amber-200 outline-none focus:ring-2 focus:ring-ai"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {profile.hotel && dest !== profile.hotel ? (
            <button type="button" onClick={() => setDestAndBuild(profile.hotel)} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink ring-1 ring-amber-200">
              To my hotel
            </button>
          ) : null}
          {canSave ? (
            <button type="button" onClick={() => setProfile({ hotel: dest.trim() })} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 ring-1 ring-amber-200">
              Save as my hotel
            </button>
          ) : null}
        </div>
      </div>
    );
  }
  return null;
}

export function ItemRow({ item, onClick }: { item: CatalogItem; onClick?: () => void }) {
  const Icon = CATEGORY_ICON[item.category] ?? CATEGORY_ICON.none;
  const h = hue(item.category);
  const inner = (
    <>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${h.tint} ${h.ink}`}>
        <Icon size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 block text-[15px] leading-snug font-semibold text-ink">{item.title}</span>
        <span className="mt-0.5 block truncate text-[13px] text-stone-500">{item.first_step}</span>
      </span>
      {item.show_ja ? (
        <span lang="ja" className="shrink-0 rounded-md bg-kin px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
          日本語
        </span>
      ) : null}
      <ArrowRight size={15} className="shrink-0 text-stone-300" />
    </>
  );
  const cls = "flex w-full items-center gap-3 px-4 py-3 text-left transition active:bg-stone-50";
  return onClick ? (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  ) : (
    <Link href={`/card/${item.id}`} className={cls}>
      {inner}
    </Link>
  );
}
