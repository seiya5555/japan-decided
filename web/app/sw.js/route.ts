import { createHash } from "node:crypto";
import { catalog } from "@/lib/catalog";

// The service worker, generated from the catalog so every card is precached for offline use.
// The cache name changes whenever the catalog changes, so old copies are dropped.
const PAGES = ["/", "/sos", "/saved", "/catalog", "/leaving", "/how", ...catalog.map((c) => `/card/${c.id}`)];
const VERSION = createHash("sha1").update(JSON.stringify(catalog) + (process.env.VERCEL_GIT_COMMIT_SHA ?? "")).digest("hex").slice(0, 8);

const SOURCE = `// Offline support: the emergency screen, saved cards and the checklist keep working without signal.
// Pages: network first, cached copy when offline, /sos as the last resort.
// Built assets (/_next/static, hashed): cache first. The API is never cached.
const CACHE = "jd-__VERSION__";
const PAGES = __PAGES__;

// Install: cache every page (every card included) and the scripts/styles they load,
// so any card opens with no signal even if it was never visited.
self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      const assets = new Set();
      await Promise.all(
        PAGES.map(async (p) => {
          try {
            const res = await fetch(p, { credentials: "same-origin" });
            if (!res.ok) return;
            const html = await res.clone().text();
            await c.put(p, res);
            for (const m of html.matchAll(/\\/_next\\/static\\/[^"'\\s)]+\\.(?:js|css)/g)) assets.add(m[0]);
          } catch {}
        }),
      );
      await Promise.all([...assets].map((a) => c.add(a).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/") || /\\.(svg|png|ico|woff2?)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
            return res;
          }),
      ),
    );
    return;
  }

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(url.pathname, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(url.pathname)) || (await caches.match("/sos")) || Response.error()),
    );
  }
});
`;

export function GET() {
  const js = SOURCE.replace("__VERSION__", VERSION).replace("__PAGES__", JSON.stringify(PAGES));
  return new Response(js, {
    headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-cache, no-store, must-revalidate" },
  });
}
