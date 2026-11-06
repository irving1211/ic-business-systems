// Builds the free guide PDF and its page preview from the HTML source:
//   node _src/guide-pdf.mjs
//   in:  _src/guides/google-profile-checklist.pdf.html   ({{BOOKING_URL}} filled in from _src/links.mjs)
//   out: guides/<GUIDE_PDF_FILE from _src/links.mjs>      (Letter, 3 pages; unguessable name, gated behind the signup)
//        guides/google-profile-checklist-cover.jpg       (page 1 preview shown on the guide page)
// Needs Playwright with Chromium: the project's own install, PLAYWRIGHT_MODULE=<path to the playwright package>,
// or one in the npm npx cache (`npx playwright install chromium` once). Needs internet for Google Fonts;
// it stops if Fraunces or IBM Plex did not load, so a PDF never ships with fallback fonts.
// Re-run it whenever the source or BOOKING_URL changes (the link is baked into the PDF).
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BOOKING_URL, GUIDE_PDF_FILE } from "./links.mjs";

const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SRC, "..");
const ORIGIN = "https://icbusinesssystems.com";
const IN = join(SRC, "guides", "google-profile-checklist.pdf.html");
const OUT_PDF = join(ROOT, "guides", GUIDE_PDF_FILE);
const OUT_COVER = join(ROOT, "guides", "google-profile-checklist-cover.jpg");
export const COVER_WIDTH = 704;           // px; shown at up to 352 CSS px on the page (2x)

// First Playwright that can start a browser: its own Chromium, else the installed Google Chrome.
async function launchBrowser() {
  const require = createRequire(import.meta.url);
  const cands = [];
  if (process.env.PLAYWRIGHT_MODULE) cands.push(process.env.PLAYWRIGHT_MODULE);
  cands.push("playwright");
  const npx = join(process.env.LOCALAPPDATA || "C:/Users/Irving/AppData/Local", "npm-cache", "_npx");
  if (existsSync(npx)) for (const d of readdirSync(npx)) cands.push(join(npx, d, "node_modules", "playwright"));
  const tried = [];
  for (const c of cands) {
    let pw;
    try { pw = require(c); } catch { continue; }
    for (const opts of [{}, { channel: "chrome" }]) {
      try { return await pw.chromium.launch(opts); } catch (e) { tried.push(`${c} ${JSON.stringify(opts)}: ${String(e.message).split(/\r?\n/)[0]}`); }
    }
  }
  throw new Error("No launchable Playwright. Run `npm i -D playwright && npx playwright install chromium`, or set PLAYWRIGHT_MODULE. Tried: " + tried.join(" | "));
}

const booking = BOOKING_URL.startsWith("/") ? ORIGIN + BOOKING_URL : BOOKING_URL;
const html = readFileSync(IN, "utf8").replaceAll("{{BOOKING_URL}}", booking);
if (/\{\{/.test(html)) throw new Error("unfilled placeholder in " + IN);

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 816, height: 1056 }, deviceScaleFactor: COVER_WIDTH / 816 });
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const missing = await page.evaluate(() =>
    ['600 20px "Fraunces"', '400 12px "IBM Plex Sans"', '600 12px "IBM Plex Sans"', '500 10px "IBM Plex Mono"'].filter((f) => !document.fonts.check(f)));
  if (missing.length) throw new Error("fonts did not load (check the internet connection): " + missing.join(", "));
  const sheets = await page.locator(".sheet").count();
  if (sheets < 2 || sheets > 3) throw new Error(`expected 2-3 pages, found ${sheets}`);
  await page.emulateMedia({ media: "print" });
  await page.pdf({ path: OUT_PDF, preferCSSPageSize: true, printBackground: true, tagged: true });
  await page.emulateMedia({ media: "screen" });
  writeFileSync(OUT_COVER, await page.locator(".sheet").first().screenshot({ type: "jpeg", quality: 82 }));
  console.log(`wrote ${OUT_PDF} (${sheets} pages) and ${OUT_COVER}; booking link ${booking}`);
} finally {
  await browser.close();
}
