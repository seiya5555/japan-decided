// Records the phone clips for the presentation video (no narration). Scene list: docs/video/pitch/scenes.json.
// Server: DEMO_MODE=on npx next start -p 3123   then: node scripts/record_pitch.mjs [baseUrl]
// Then: python3 scripts/make_pitch_video.py
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] ?? "http://localhost:3123";
const OUT = "../docs/video/pitch";
const SIZE = { width: 390 * 2, height: 664 * 2 };
const BINS = { elements: [
  { id: 1, type: "node", lat: 35.6912, lon: 139.7006, tags: { amenity: "waste_basket" } },
  { id: 2, type: "node", lat: 35.6921, lon: 139.6999, tags: { amenity: "recycling", recycling_type: "container" } },
  { id: 3, type: "node", lat: 35.6903, lon: 139.7012, tags: { shop: "convenience", "name:en": "7-Eleven" } },
  { id: 4, type: "way", center: { lat: 35.6895, lon: 139.699 }, tags: { shop: "convenience", "brand:en": "Lawson" } },
] };
const sc = (p, y) => p.evaluate((y) => window.scrollBy({ top: y, behavior: "smooth" }), y);
const into = (loc, block = "center") => loc.evaluate((e, b) => e.scrollIntoView({ behavior: "smooth", block: b }), block);
const ask = async (p, text, delay = 35) => {
  await p.getByRole("textbox").click();
  await p.keyboard.type(text, { delay });
  await p.keyboard.press("Enter");
};

const scenes = {
  tax: async (p, ready) => { await p.goto(BASE + "/"); await ready(300); await ask(p, "Don Quijote charged me full tax, I'm a tourist??", 40); await p.waitForTimeout(3200); await sc(p, 380); await p.waitForTimeout(2600); await sc(p, 380); },
  sos: async (p, ready) => { await p.goto(BASE + "/"); await ready(200); await ask(p, "my friend collapsed and isn't breathing", 28); },
  trash: async (p, ready) => {
    await p.goto(BASE + "/card/trash"); await ready(900);
    await p.getByRole("button", { name: "Find" }).click(); await p.getByText("Trash bin").first().waitFor({ timeout: 8000 });
    await into(p.locator("section", { hasText: "Bins near me" }), "start"); await p.waitForTimeout(4200); await into(p.getByText(/燃える/).first());
  },
  toilet: async (p, ready) => { await p.goto(BASE + "/card/toilet"); await ready(1600); await into(p.getByText(/呼出/).last()); },
  locker: async (p, ready) => { await p.goto(BASE + "/card/coin_locker"); await ready(1500); await sc(p, 420); await p.waitForTimeout(2000); await into(p.getByText(/If that doesn't work/).first()); },
  laundry: async (p, ready) => { await p.goto(BASE + "/"); await ready(200); await ask(p, "where can i wash my clothes", 40); await p.waitForTimeout(2600); await sc(p, 300); },
  help: async (p, ready) => { await p.goto(BASE + "/card/ask_help"); await ready(1200); await p.getByRole("button", { name: /Show full screen/ }).first().click(); },
  allergy: async (p, ready) => {
    await p.goto(BASE + "/card/allergy"); await p.evaluate(() => window.scrollBy(0, 330)); await ready(500);
    for (const a of ["shrimp", "peanuts", "squid"]) { await p.getByRole("button", { name: a, exact: true }).click(); await p.waitForTimeout(450); }
    await p.getByRole("button", { name: /Show full screen/ }).click(); await p.waitForTimeout(2600);
    await p.getByRole("button", { name: "ありません" }).click();
  },
  night: async (p, ready) => { await p.goto(BASE + "/card/route"); await ready(1200); },
  mycards: async (p, ready) => {
    await p.goto(BASE + "/saved"); await ready(400);
    await p.locator("#my-hotel").click(); await p.keyboard.type("東京都台東区浅草2-3-1", { delay: 60 }); await p.locator("#my-hotel").blur(); await p.waitForTimeout(900);
    await p.goto(BASE + "/card/taxi"); await p.waitForTimeout(700);
    await p.getByRole("button", { name: "To my hotel" }).click(); await p.waitForTimeout(900);
    await p.getByRole("button", { name: /Show full screen/ }).first().click();
  },
  leaving: async (p, ready) => {
    await p.goto(BASE + "/leaving"); await ready(500);
    await p.getByLabel("Shop name").fill("Don Quijote Shibuya"); await p.getByLabel("Purchase date").fill("2026-12-01");
    await p.getByRole("button", { name: "Add" }).click(); await p.waitForTimeout(1500); await sc(p, 380);
  },
  offline: async (p, ready) => { await p.goto(BASE + "/"); await p.getByLabel("Language").selectOption("ko"); await p.goto(BASE + "/sos"); await ready(0); },
  install: async (p, ready) => { await p.goto(BASE + "/"); await into(p.getByText("Add Komatta"), "center"); await p.waitForTimeout(900); await ready(0); },
  tech: async (p, ready) => { await p.goto(BASE + "/compare"); await ready(1200); await sc(p, 480); await p.waitForTimeout(3600); await sc(p, 480); },
};

const list = JSON.parse(fs.readFileSync(OUT + "/scenes.json", "utf8"));
const browser = await chromium.launch({ args: ["--force-device-scale-factor=2"] });
const offsets = {};
const only = process.env.ONLY?.split(",");
for (const s of list) {
  if (only && !only.includes(s.id)) continue;
  const run = scenes[s.id];
  if (!run) continue;
  const ctx = await browser.newContext({
    ...devices["iPhone 14"], deviceScaleFactor: 2, timezoneId: "Asia/Tokyo",
    geolocation: { latitude: 35.6909, longitude: 139.7003 }, permissions: ["geolocation"],
    recordVideo: { dir: `${OUT}/raw-${s.id}`, size: SIZE },
  });
  await ctx.route("https://overpass-api.de/**", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify(BINS) }));
  const t0 = Date.now();
  const page = await ctx.newPage();
  if (s.id === "night") await page.clock.setFixedTime(new Date("2026-12-21T23:40:00+09:00"));
  let mark = 0;
  await run(page, async (settle) => { await page.waitForTimeout(settle); mark = (Date.now() - t0) / 1000; });
  const left = s.dur + 0.5 - ((Date.now() - t0) / 1000 - mark);
  if (left > 0) await page.waitForTimeout(left * 1000);
  await ctx.close();
  offsets[s.id] = mark;
  console.log(s.id, mark.toFixed(2));
}
const prev = fs.existsSync(OUT + "/offsets.json") ? JSON.parse(fs.readFileSync(OUT + "/offsets.json", "utf8")) : {};
fs.writeFileSync(OUT + "/offsets.json", JSON.stringify({ ...prev, ...offsets }));
await browser.close();
