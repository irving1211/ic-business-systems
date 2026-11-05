// Build-output tests for the free guide (/guides/google-profile-checklist) and its PDF.
// Read-only on the repo except `node _src/deploy.mjs`, which rebuilds the git-ignored dist/.
// Run `node _src/build.mjs` first: these tests read the committed HTML. Run: node --test test/
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => readFileSync(ROOT + p, "utf8");
const PAGE = "guides/google-profile-checklist.html";
const PDF = "guides/google-profile-checklist.pdf";
const PDF_SRC = "_src/guides/google-profile-checklist.pdf.html";
const AGENCY = "https://agency.icbusinesssystems.com";
const AI_WORDS = /\b(AI|A\.I\.|artificial intelligence|automat\w*|generative|generated|LLM|GPT|ChatGPT|Claude|Anthropic|OpenAI|machine learning|chatbot|bot-written)\b/i;
const node = (...args) => spawnSync(process.execPath, args, { cwd: ROOT, encoding: "utf8" });
const main = (html) => html.slice(html.indexOf("<main"), html.indexOf("</main>"));
const visibleText = (html) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");

test("build --check passes (committed HTML, sitemap and robots match the templates)", () => {
  const r = node("_src/build.mjs", "--check");
  assert.equal(r.status, 0, r.stderr + r.stdout);
});

test("guide page is built, indexable, English-only and canonical", () => {
  assert.ok(existsSync(ROOT + PAGE), PAGE + " missing");
  const html = read(PAGE);
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/icbusinesssystems\.com\/guides\/google-profile-checklist">/);
  assert.doesNotMatch(html, /name="robots" content="noindex/);
  assert.doesNotMatch(html, /hreflang="es"/, "no Spanish alternate: the guide is English only");
  assert.match(html, /<h1[^>]*>[^<]*Google Business Profile[^<]*<\/h1>/);
  assert.match(html, /<script type="application\/ld\+json">/);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
});

test("guide form: Worker endpoint, magnet, email required, business + website, honeypot, hidden download", () => {
  const html = read(PAGE);
  const form = html.match(/<form\b[^>]*data-guide-form[^>]*>/);
  assert.ok(form, "form with data-guide-form");
  assert.match(form[0], new RegExp(`data-endpoint="${AGENCY}/api/leads/public"`));
  assert.match(form[0], /data-magnet="gbp-checklist"/);
  assert.doesNotMatch(form[0], /\saction=/, "no action: site.js posts it");
  assert.match(html, /<input type="email" id="g-email" name="email"[^>]*required/);
  assert.match(html, /<label for="g-email">/);
  assert.match(html, /<input[^>]*id="g-business" name="business"/);
  assert.match(html, /<label for="g-business">/);
  assert.match(html, /<input[^>]*id="g-website" name="website"/);
  assert.match(html, /<label for="g-website">/);
  assert.match(html, /<div class="hp" aria-hidden="true">[\s\S]*?name="company_website_hp" tabindex="-1" autocomplete="off"/);
  const done = html.match(/<div class="guide-done"[^>]*>/);
  assert.ok(done && /\shidden[\s>]/.test(done[0]), "download panel starts hidden");
  assert.match(html, /<a class="button[^"]*" href="\/guides\/google-profile-checklist\.pdf" download[^>]*data-guide-download/);
  assert.match(html, /data-booking[^>]*>Book a 15-minute call</, "booking button");
  assert.match(html, /<script src="\/site\.js\?v=\d+" defer><\/script>/);
});

test("booking button points at the BOOKING_URL constant (a page that exists until Irving's calendar link arrives)", async () => {
  const { BOOKING_URL } = await import("../_src/links.mjs");
  const html = read(PAGE);
  const hrefs = [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*data-booking/g)].map((m) => m[1]);
  assert.ok(hrefs.length >= 1);
  for (const h of hrefs) assert.equal(h.replace(/&amp;/g, "&"), BOOKING_URL);
  if (BOOKING_URL.startsWith("/")) {
    const path = BOOKING_URL.split(/[?#]/)[0];
    const file = path === "/" ? "index.html" : path.slice(1).replace(/\/$/, "/index.html");
    assert.ok(existsSync(ROOT + (file.endsWith(".html") ? file : file + ".html")) || existsSync(ROOT + file), `booking fallback ${BOOKING_URL} must exist`);
  }
});

test("house style on the page: no italics, no AI wording", () => {
  const html = read(PAGE);
  const m = main(html);
  assert.doesNotMatch(m, /<(em|i)[\s>]/);
  assert.doesNotMatch(m, /italic/);
  // The guide content (main + title + description); the shared footer lists the existing AI search check service.
  assert.doesNotMatch(visibleText(m), AI_WORDS);
  assert.doesNotMatch(html.match(/<title>[^<]*/)[0] + html.match(/name="description" content="[^"]*/)[0], AI_WORDS);
  const css = read("styles.css");
  const guideCss = css.slice(css.indexOf("/* ---------- guide"));
  assert.ok(css.includes("/* ---------- guide"), "guide styles have their own section");
  assert.doesNotMatch(guideCss, /italic/);
});

test("guide strings exist in both languages (build parity) and carry no AI wording", async () => {
  const { strings } = await import("../_src/strings.mjs");
  const keys = Object.keys(strings.en).filter((k) => k.startsWith("guide."));
  assert.ok(keys.length >= 10, "guide.* strings");
  for (const k of keys) {
    assert.ok(k in strings.es, k + " missing in es");
    assert.doesNotMatch(strings.en[k], AI_WORDS, k);
  }
});

test("sitemap lists the guide once, English only, without a Spanish alternate", () => {
  const sm = read("sitemap.xml");
  const loc = "https://icbusinesssystems.com/guides/google-profile-checklist";
  assert.equal(sm.split(`<loc>${loc}</loc>`).length - 1, 1);
  const entry = sm.slice(sm.indexOf(`<loc>${loc}</loc>`)).split("</url>")[0];
  assert.doesNotMatch(entry, /hreflang="es"/);
});

test("CSP template allows the Worker in connect-src and form-action", () => {
  const t = read("_src/headers.tmpl");
  const csp = t.match(/Content-Security-Policy: (.*)/)[1];
  const dir = (name) => csp.split(";").map((s) => s.trim()).find((s) => s.startsWith(name + " "));
  assert.ok(dir("connect-src").split(" ").includes(AGENCY), "connect-src");
  assert.ok(dir("form-action").split(" ").includes(AGENCY), "form-action");
});

test("deploy.mjs CSP inventory passes and ships the page + PDF but not the PDF source", () => {
  const r = node("_src/deploy.mjs");
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const headers = read("dist/_headers");
  assert.match(headers, new RegExp(`connect-src [^;]*${AGENCY.replace(/\./g, "\\.")}`));
  assert.ok(existsSync(ROOT + "dist/" + PAGE));
  assert.ok(existsSync(ROOT + "dist/" + PDF));
  assert.ok(!existsSync(ROOT + "dist/_src"));
});

test("PDF: exists, 2-3 pages, no italic fonts, rebuildable from a kept HTML source", () => {
  assert.ok(existsSync(ROOT + PDF), PDF + " missing");
  const bytes = readFileSync(ROOT + PDF);
  assert.equal(bytes.subarray(0, 5).toString("latin1"), "%PDF-");
  const raw = bytes.toString("latin1");
  const pages = (raw.match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  assert.ok(pages >= 2 && pages <= 3, `pages = ${pages}`);
  assert.doesNotMatch(raw, /\/FontName\s*\/[A-Z]{6}\+[\w-]*Italic/i, "no italic font embedded");
  assert.ok(bytes.length < 1_500_000, `PDF is ${bytes.length} bytes`);
  assert.ok(existsSync(ROOT + PDF_SRC), PDF_SRC + " missing");
  assert.ok(existsSync(ROOT + "_src/guide-pdf.mjs"), "PDF build script");
});

test("PDF source: first person, no italics, no AI wording, booking link from the constant", async () => {
  const { BOOKING_URL } = await import("../_src/links.mjs");
  const src = read(PDF_SRC);
  assert.doesNotMatch(src, /<(em|i)[\s>]/);
  assert.doesNotMatch(src, /italic/i);
  assert.doesNotMatch(visibleText(src), AI_WORDS);
  assert.match(visibleText(src), /\bI\b|\bI'm\b|\bme\b/, "written as Irving");
  assert.ok(src.includes("{{BOOKING_URL}}"), "booking link is filled in from _src/links.mjs at build time");
  assert.ok(BOOKING_URL.length > 1);
});

// Phase 1 sends no email: nothing on the page, in the strings or in the PDF may say the guide or tips are emailed.
const EMAIL_PROMISE_EN = /where to send it|occasional tip|tips? (by|in your) email|check your (inbox|email)|in your inbox|email(ed)? (it )?to you|we['’]ll (send|email)|I['’]ll (send|email)|send(s)? you the (guide|checklist|pdf)|arrives? by email|delivery email|newsletter|weekly email/i;
const EMAIL_PROMISE_ES = /a dónde mandarla|consejo de vez en cuando|revisa tu (correo|bandeja)|te (la )?mand(o|amos|aremos)|te (la )?env(ío|iamos|iaremos)|por correo te|boletín/i;

test("no copy promises that the guide (or anything else) is emailed: page, strings, PDF", async () => {
  const { strings } = await import("../_src/strings.mjs");
  const html = read(PAGE);
  assert.doesNotMatch(visibleText(main(html)), EMAIL_PROMISE_EN, "page main");
  for (const m of html.matchAll(/data-[\w-]+="([^"]*)"/g)) assert.doesNotMatch(m[1], EMAIL_PROMISE_EN, "data attribute: " + m[1]);
  for (const k of Object.keys(strings.en).filter((k) => k.startsWith("guide."))) {
    assert.doesNotMatch(strings.en[k], EMAIL_PROMISE_EN, "en " + k);
    assert.doesNotMatch(strings.es[k], EMAIL_PROMISE_ES, "es " + k);
  }
  assert.doesNotMatch(visibleText(read(PDF_SRC)), EMAIL_PROMISE_EN, "PDF source");
});

test("footer links to the guide through the build's URL helper, English path on every page", () => {
  assert.match(read("_src/partials/footer.html"), /href="\{\{url:guideGbp\}\}"/);
  for (const page of ["index.html", "es/index.html", "es/perfil-de-google-business/index.html", PAGE]) {
    assert.match(read(page), /<a href="\/guides\/google-profile-checklist" hreflang="en">/, page);
  }
});
