"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { catalog, catalogById } from "@/lib/catalog";
import { CATEGORIES, EXAMPLES, PHONE } from "@/lib/constants";
import { nowHHMM, useStore, useVoiceInput } from "@/lib/client";
import { ResultNudge, RightNow } from "./components/TimeNudge";
import { EngineNotice } from "./components/EngineNotice";
import { InstallPrompt } from "./components/InstallPrompt";
import type { RouteResponse } from "@/lib/types";
import { Card, CallButton, ItemRow } from "./components/Card";
import { ArrowLeft, ArrowRight, ArrowUp, CATEGORY_ICON, Check, Clock, Info, Mic, Shield } from "./components/Icons";
import { hue } from "@/lib/theme";
import { LANGS, t as tr, type Lang } from "@/lib/i18n";
import { CategorySheet } from "./components/CategorySheet";

const STAGES = ["Safety check", "Reading your message", "Picking the official service"];

export default function Home() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const [res, setRes] = useState<RouteResponse | null>(null);
  const [override, setOverride] = useState<string | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [sheet, setSheet] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const store = useStore();
  const T = tr(store.lang);
  const voice = useVoiceInput((t, final) => {
    setText(t);
    if (final) ask(t);
  });

  useEffect(() => {
    if (!loading) return;
    const a = setTimeout(() => setStage(1), 250);
    const b = setTimeout(() => setStage(2), 900);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [loading]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  async function ask(message: string) {
    const m = message.trim();
    if (!m || loading) return;
    setText(m);
    setStage(0);
    setLoading(true);
    setRes(null);
    setOverride(null);
    setSkipped([]);
    inputRef.current?.blur();
    try {
      const r = await fetch("/api/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: m, localTime: nowHHMM() }),
      });
      const data: RouteResponse = await r.json();
      setRes(data);
      store.addRecent(m, data.result?.item_id ?? null);
    } catch {
      setRes({ emergency: [], result: null, error: "offline", engine: null, alternatives: [], ms: 0 });
    } finally {
      setLoading(false);
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }

  function reset() {
    setText("");
    setRes(null);
    setOverride(null);
    setSkipped([]);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  const offline = res?.error === "offline";
  const routedId = override ?? res?.result?.item_id ?? null;
  const shownItem = routedId && !skipped.includes(routedId) ? catalogById.get(routedId) : undefined;
  const fromRouter = shownItem && !override && res?.result?.item_id === shownItem.id;
  const alternatives = (res?.alternatives ?? []).filter((id) => !skipped.includes(id) && id !== routedId).map((id) => catalogById.get(id)!).filter(Boolean);
  const active = loading || !!res;
  const callHits = (res?.emergency ?? []).filter((e): e is "call_119" | "call_110" => e !== "safety_tips");

  return (
    <main className="pb-nav mx-auto flex w-full max-w-md flex-1 flex-col px-4">
      <header className="sticky top-0 z-30 -mx-4 flex items-center justify-between bg-background/85 px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-xl">
        <button type="button" onClick={reset} className="flex items-center gap-2 text-left" aria-label="Komatta Home">
          <span className="relative flex h-8 w-8 items-center justify-center rounded-[10px] bg-ai">
            <span className="h-3.5 w-3.5 rounded-full bg-shu" />
          </span>
          <span className="text-[19px] font-bold tracking-tight text-ink">
            Komatta <span lang="ja" className="ml-0.5 text-[13px] font-bold text-ai">困った</span>
          </span>
        </button>
        <div className="flex items-center gap-1.5">
          <select
            value={store.lang}
            onChange={(e) => store.setLang(e.target.value as Lang)}
            aria-label="Language"
            className="rounded-full bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-600 ring-1 ring-stone-200 outline-none"
          >
            {LANGS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
          <Link href="/how" aria-label="How it works" className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-600 ring-1 ring-stone-200">
            <Info size={15} /> <span className="hidden min-[400px]:inline">How it works</span>
          </Link>
        </div>
      </header>

      {/* Hero: plain paper, one strong line of type, the input right under it */}
      <section className={`rise ${active ? "mt-1" : "mt-3"}`}>
        {!active ? (
          <>
            <p lang="ja" className="text-[13px] font-bold tracking-[0.12em] text-shu">
              日本で困ったら、一行打つだけ。
            </p>
            <h1 className="mt-2 text-[2.3rem] leading-[1.06] font-bold tracking-[-0.025em] text-ink">
              {T.heroA}
              <br />
              <span className="text-ai">{T.heroB}</span>
            </h1>
            <p className="mt-3 max-w-[32ch] text-[15px] leading-relaxed text-stone-600">{T.heroSub}</p>
            {T.langHint ? <p className="mt-3 max-w-[36ch] border-l-2 border-ai/40 pl-3 text-[13px] leading-relaxed text-stone-700">{T.langHint}</p> : null}
            <EngineNotice />
          </>
        ) : (
          <button type="button" onClick={reset} className="mb-2 flex items-center gap-1 px-1 text-sm font-semibold text-stone-600">
            <ArrowLeft size={16} /> New question
          </button>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(text);
          }}
          className={`${active ? "" : "mt-6"} rounded-[20px] bg-white p-1.5 ring-1 ring-stone-300 transition focus-within:ring-2 focus-within:ring-ai`}
        >
          <label htmlFor="q" className="sr-only">
            Describe your problem in one line
          </label>
          <textarea
            id="q"
            ref={inputRef}
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                ask(text);
              }
            }}
            placeholder={voice.listening ? "Listening…" : T.placeholder}
            className="block w-full resize-none bg-transparent px-3 pt-2.5 pb-1 text-[17px] leading-normal text-ink outline-none placeholder:text-stone-400"
            autoComplete="off"
            enterKeyHint="go"
            maxLength={300}
          />
          <div className="flex items-center justify-between pt-1 pl-3">
            <span className="text-xs text-stone-400">{text.length > 240 ? `${300 - text.length} left` : "Any English is fine"}</span>
            <div className="flex items-center gap-1.5">
              {voice.supported ? (
                <button
                  type="button"
                  onClick={voice.toggle}
                  aria-label={voice.listening ? "Stop listening" : "Speak instead"}
                  aria-pressed={voice.listening}
                  className={`flex h-10 w-10 items-center justify-center rounded-full ${voice.listening ? "pulse-ring bg-shu text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"}`}
                >
                  <Mic />
                </button>
              ) : null}
              <button
                type="submit"
                disabled={loading || !text.trim()}
                aria-label="Find the right service"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-ai text-white transition active:brightness-110 disabled:bg-stone-200 disabled:text-stone-400"
              >
                <ArrowUp />
              </button>
            </div>
          </div>
        </form>
      </section>

      {!active ? (
        <>
          <RightNow />
          <InstallPrompt />
          <section className="mt-7 overflow-hidden rounded-[18px] bg-white ring-1 ring-stone-200" aria-labelledby="changed">
            <div className="flex items-baseline justify-between border-b border-stone-100 px-4 pt-3.5 pb-3">
              <h2 id="changed" className="text-[13px] font-bold text-ink">
                <span className="tnum mr-2 rounded bg-ink px-1.5 py-0.5 text-[11px] text-white">2026</span>
                What changed this year
              </h2>
              <span className="text-[11px] text-stone-500">checked 2026-12-20</span>
            </div>
            {[
              { href: "/card/taxfree_refund", k: "Nov", t: "Tax-free is now a refund", d: "Pay tax in store; customs check at the airport" },
              { href: "/card/departure_tax", k: "Jul", t: "Departure tax is ¥3,000", d: "Each time you leave Japan" },
              { href: "/leaving", k: "→", t: "Leaving soon? Checklist", d: "Steps + 90-day countdown per purchase" },
            ].map((r) => (
              <Link key={r.href} href={r.href} className="flex items-center gap-3 border-b border-stone-100 px-4 py-3 last:border-b-0 active:bg-stone-50">
                <span className="tnum w-8 shrink-0 text-xs font-bold text-stone-500">{r.k}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-ink">{r.t}</span>
                  <span className="block truncate text-[13px] text-stone-500">{r.d}</span>
                </span>
                <ArrowRight size={15} className="shrink-0 text-stone-300" />
              </Link>
            ))}
          </section>

          <section className="mt-9">
            <SectionTitle>{T.tryAsking}</SectionTitle>
            <ul className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-[18px] bg-white ring-1 ring-stone-200">
              {EXAMPLES.map((ex) => {
                const h = hue(ex.cat);
                const Icon = CATEGORY_ICON[ex.cat] ?? CATEGORY_ICON.none;
                return (
                  <li key={ex.q}>
                    <button type="button" onClick={() => ask(ex.q)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-stone-50">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${h.tint} ${h.ink}`}>
                        <Icon size={16} />
                      </span>
                      <span className="min-w-0 flex-1 text-[15px] leading-snug text-stone-800">“{ex.q}”</span>
                      <ArrowUp size={15} className="shrink-0 rotate-45 text-stone-300" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="mt-9">
            <SectionTitle>{T.byTopic}</SectionTitle>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {CATEGORIES.map((c) => {
                const Icon = CATEGORY_ICON[c.id];
                const h = hue(c.id);
                const n = catalog.filter((x) => x.category === c.id).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSheet(c.id)}
                    className="group relative flex min-h-[7.25rem] flex-col justify-between overflow-hidden rounded-[18px] bg-white p-4 text-left ring-1 ring-stone-200 transition active:scale-[0.98] active:bg-stone-50"
                  >
                    <span className={`absolute inset-x-4 top-0 h-[3px] rounded-b-full ${h.bar}`} aria-hidden />
                    <span className="flex items-start justify-between">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${h.chip}`}>
                        <Icon size={19} />
                      </span>
                      <span className="tnum pt-0.5 text-xs font-semibold text-stone-400">{n}</span>
                    </span>
                    <span>
                      <span className="block text-[15px] leading-tight font-bold text-ink">{c.label}</span>
                      <span className="mt-1 block text-xs text-stone-500">{c.blurb}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {store.recent.length ? (
            <section className="mt-9">
              <div className="flex items-center justify-between">
                <SectionTitle>{T.recent}</SectionTitle>
                <button type="button" onClick={store.clearRecent} className="text-xs font-semibold text-stone-500">
                  Clear
                </button>
              </div>
              <ul className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-[18px] bg-white ring-1 ring-stone-200">
                {store.recent.map((r) => {
                  const it = r.item_id ? catalogById.get(r.item_id) : undefined;
                  const h = hue(it?.category ?? "none");
                  return (
                    <li key={r.at}>
                      <button type="button" onClick={() => ask(r.q)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-stone-50">
                        <Clock size={16} className="shrink-0 text-stone-400" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] text-stone-800">{r.q}</span>
                          {it ? <span className={`mt-0.5 block truncate text-xs font-semibold ${h.ink}`}>{it.title}</span> : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <Link href="/how" className="mt-9 flex items-start gap-3 rounded-[18px] p-4 ring-1 ring-stone-200">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ai-soft text-ai">
              <Shield size={18} />
            </span>
            <span className="text-[13px] leading-relaxed text-stone-600">
              <span className="block font-semibold text-ink">Picks, never invents</span>
              Chooses from {catalog.length} checked official services. No made-up places, prices or phone numbers. No location sent.
            </span>
            <ArrowRight size={15} className="mt-1 shrink-0 text-stone-300" />
          </Link>
        </>
      ) : null}

      <div ref={resultRef} className="scroll-mt-20">
        {loading ? (
          <div className="rise mt-4 overflow-hidden rounded-[22px] bg-white ring-1 ring-stone-200" aria-live="polite">
            <div className="h-1 w-full overflow-hidden bg-stone-100">
              <div className="h-full bg-ai transition-all duration-700" style={{ width: `${(stage + 1) * 33}%` }} />
            </div>
            <ol className="flex flex-col gap-3 p-5">
              {STAGES.map((s, i) => (
                <li key={s} className={`flex items-center gap-3 text-[15px] ${i <= stage ? "font-medium text-ink" : "text-stone-400"}`}>
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full ${i < stage ? "bg-ink text-white" : i === stage ? "bg-ai-soft text-ai" : "bg-stone-100"}`}>
                    {i < stage ? (
                      <Check size={15} />
                    ) : i === stage ? (
                      <span className="flex gap-0.5">
                        <span className="dot h-1 w-1 rounded-full bg-current" />
                        <span className="dot h-1 w-1 rounded-full bg-current" />
                        <span className="dot h-1 w-1 rounded-full bg-current" />
                      </span>
                    ) : null}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        ) : null}
        {res ? (
          <div className="mt-4 flex flex-col gap-4" aria-live="polite">

            {/* ① Fixed rule layer: shown first, never waits for the model */}
            {callHits.length ? (
              <section className="rise flex flex-col gap-2 rounded-3xl bg-shu-soft p-4 ring-1 ring-shu/20">
                <p className="flex items-center gap-2 px-1 text-sm font-bold text-shu">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-shu" /> Don&apos;t wait. Call now.
                </p>
                {callHits.map((k) => (
                  <CallButton key={k} kind={k} big />
                ))}
                <Link href="/sos" className="px-1 pt-1 text-sm font-medium text-shu underline underline-offset-2">
                  Lines to show people nearby →
                </Link>
              </section>
            ) : null}
            {res.emergency.includes("safety_tips") && shownItem?.id !== "safety_tips" && catalogById.get("safety_tips") ? <Card item={catalogById.get("safety_tips")!} /> : null}

            {shownItem ? <ResultNudge id={shownItem.id} /> : null}
            {shownItem && !(shownItem.card === "call" && callHits.includes(shownItem.id as "call_119" | "call_110")) ? (
              <Card
                key={shownItem.id}
                item={shownItem}
                say={fromRouter ? res.result?.say : undefined}
                meta={fromRouter ? { urgency: res.result?.urgency, constraints: res.result?.constraints, engine: res.engine, ms: res.ms } : undefined}
                onNotThis={() => setSkipped((s) => [...s, shownItem.id])}
              />
            ) : null}

            {!shownItem && !offline ? (
              <section className="rise flex flex-col gap-3">
                <p className="px-1 text-[17px] font-bold text-ink">
                  {skipped.length ? "Sorry. Is it one of these?" : res.result?.item_id === "none" ? "Sounds like you're OK. Need something? Which is closest?" : "Which is closest?"}
                </p>
                {alternatives.length ? (
                  <ul className="divide-y divide-stone-100 overflow-hidden rounded-[18px] bg-white ring-1 ring-stone-200">
                    {alternatives.map((a) => (
                      <li key={a.id}>
                        <ItemRow item={a} onClick={() => setOverride(a.id)} />
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((c) => (
                    <button key={c.id} type="button" onClick={() => setSheet(c.id)} className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-ink ring-1 ring-stone-200 active:bg-stone-50">
                      <span className={`h-1.5 w-1.5 rounded-full ${hue(c.id).dot}`} />
                      {c.label}
                    </button>
                  ))}
                </div>
                {catalogById.get("fallback") ? <Card item={catalogById.get("fallback")!} /> : null}
              </section>
            ) : null}

            {offline ? (
              <section className="rise flex flex-col gap-3">
                <p className="px-1 text-[15px] font-medium text-ink">You seem to be offline. These still work:</p>
                <CallButton kind="call_119" />
                <CallButton kind="call_110" />
                <a href={`tel:${PHONE.jnto_hotline}`} className="block rounded-2xl bg-ai px-5 py-4 text-center font-semibold text-white">
                  Visitor hotline (24h, English) {PHONE.jnto_hotline}
                </a>
              </section>
            ) : null}
          </div>
        ) : null}
      </div>

      {sheet ? (
        <CategorySheet
          category={sheet}
          onClose={() => setSheet(null)}
          onPick={
            res
              ? (id) => {
                  setOverride(id);
                  setSkipped((s) => s.filter((x) => x !== id));
                  setSheet(null);
                }
              : undefined
          }
        />
      ) : null}
    </main>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="px-1 text-[13px] font-bold tracking-[0.06em] text-stone-500 uppercase">{children}</h2>;
}
