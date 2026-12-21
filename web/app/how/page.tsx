import type { Metadata } from "next";
import Link from "next/link";
import compare from "@/data/compare.json";
import { catalog } from "@/lib/catalog";
import { ArrowLeft, ArrowRight } from "../components/Icons";

const LAYERS = [
  {
    n: "1",
    title: "Fixed rule layer",
    body: "Patterns for life-threatening situations, violence and earthquakes. Adds a 119 / 110 / alerts button instantly. Never waits for the AI, never hides its card.",
    tag: "0 ms",
    cls: "bg-shu text-white",
  },
  {
    n: "2",
    title: "Router trained with Adaption",
    body: "Qwen3-4B-Base + LoRA from AutoScientist, 4-bit, runs on a laptop with Ollama. It does not write answers. It returns one JSON object: which service, how urgent, what constraints.",
    tag: "~1.2 s",
    cls: "bg-ai text-white",
  },
  {
    n: "3",
    title: "Validation layer",
    body: "Must be valid JSON, the service must exist in the catalog, the one-line summary has no digits and at most 15 words. Anything else is dropped and you pick from topics instead.",
    tag: "rejects, never guesses",
    cls: "bg-ink text-white",
  },
  {
    n: "4",
    title: `Catalog of ${catalog.length} official services`,
    body: "Every link checked (HTTP 200 on 2026-12-18). Phone numbers live in code, never in model output. Japanese lines to show staff are fixed text, never generated.",
    tag: "the only source of facts",
    cls: "bg-amber-100 text-amber-900",
  },
];

const DATA = [
  ["Data design", "40 destinations × 6 writing styles (plain, broken English, indirect, with a constraint, two problems, decoys). Urgency comes from a fixed table, not taste."],
  ["Adaptive Data", "1,956 rows imported and graded. Prompts kept word-for-word (the model must handle real, messy input)."],
  ["AutoScientist", "Tiny (under 10B), Qwen3-4B-Base, LoRA. Search settled on r=32, alpha=64, lr 1.5e-4, 4 epochs."],
  ["Test", `${compare.eval_rows} messages never seen in training, scored by script.`],
];

export const metadata: Metadata = {
  title: "How it works",
  description: "Fixed emergency rules, an Adaption-trained 4B router, validation, and a verified catalog. The model picks, never writes.",
};

export default function HowPage() {
  return (
    <main className="pb-nav mx-auto w-full max-w-2xl px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <Link href="/" className="flex items-center gap-1 text-sm font-medium text-stone-500">
        <ArrowLeft size={16} /> Home
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink">How it decides</h1>
      <p className="mt-2 text-stone-600">
        The information tourists need already exists on official sites. What is missing is the one move: <em>which</em> one to open. So the AI only chooses. It never writes facts.
      </p>

      <ol className="mt-6 flex flex-col gap-3">
        {LAYERS.map((l) => (
          <li key={l.n} className="rounded-3xl bg-white p-5 ring-1 ring-stone-200/80">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${l.cls}`}>{l.n}</span>
                <h2 className="text-lg font-semibold text-ink">{l.title}</h2>
              </div>
              <span className="shrink-0 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">{l.tag}</span>
            </div>
            <p className="mt-2 pl-11 text-[15px] leading-relaxed text-stone-700">{l.body}</p>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 text-xl font-semibold text-ink">Trained with Adaption</h2>
      <dl className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-3xl bg-white ring-1 ring-stone-200/80">
        {DATA.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-3 px-5 py-3.5">
            <dt className="text-sm font-semibold text-ink">{k}</dt>
            <dd className="text-sm text-stone-700">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {compare.metrics.map((m) => (
          <div key={m.label} className="rounded-2xl bg-white p-4 ring-1 ring-stone-200/80">
            <p className="text-xs leading-snug text-stone-500">{m.label}</p>
            <p className="mt-2 text-sm text-stone-400 line-through">{m.base}</p>
            <p className="text-2xl font-bold tracking-tight text-ai">{m.trained}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-stone-500">{compare.note}</p>

      <Link href="/compare" className="mt-6 flex items-center justify-between rounded-2xl bg-ink px-5 py-4 font-semibold text-white">
        See before / after on real messages <ArrowRight size={18} />
      </Link>

      <h2 className="mt-10 text-xl font-semibold text-ink">After the link</h2>
      <p className="mt-2 text-[15px] text-stone-700">41 of 55 cards open an official or dedicated service directly. Then the card keeps helping on the spot:</p>
      <ul className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-2xl bg-white text-[15px] ring-1 ring-stone-200">
        {[
          ["What happens next", "The steps after the first one, on 25 cards"],
          ["What the signs say", "Toilet panel, bin labels, lockers, ticket machines: 28 words decoded"],
          ["If that doesn't work", "The next verified card, one tap away"],
          ["Right now", "Late at night: last train, taxi, the 24h hotline"],
          ["My cards", "Hotel address, allergies, diet: fill in once, show in one tap"],
          ["Bins near me", "Mapped bins and convenience stores by distance (OpenStreetMap)"],
        ].map(([t, d]) => (
          <li key={t} className="px-4 py-3">
            <span className="block font-semibold text-ink">{t}</span>
            <span className="block text-[13px] text-stone-600">{d}</span>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-ink">Privacy</h2>
      <p className="mt-2 text-[15px] text-stone-700">
        Only your message and your local time are sent to the router, which can run on the same machine. No account. Your location is used only when you tap &quot;Bins near me&quot;, for that one OpenStreetMap search. My cards, saved cards and recent questions stay in your browser.
      </p>
    </main>
  );
}
