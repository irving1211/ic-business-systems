// Unit tests for functions/api/contact.js. No network: global fetch is replaced with a recorder, so
// nothing is ever sent to Resend, Cloudflare or Turnstile. Run: node --test test/
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { onRequestPost, onRequest } from "../functions/api/contact.js";

const ORIGIN = "https://icbusinesssystems.com";
const realFetch = globalThis.fetch;
let calls;
let fetchImpl;

beforeEach(() => {
  calls = [];
  fetchImpl = async () => new Response(JSON.stringify({ id: "x", success: true }), { status: 200 });
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init }); return fetchImpl(String(url), init); };
});
afterEach(() => { globalThis.fetch = realFetch; delete globalThis.caches; });

const ENV = { RESEND_API_KEY: "re_test_fake" };
const base = () => ({
  topic: "review", website: "https://example-plumbing.com", name: "Pat Plumber", contact_method: "email",
  email: "pat@example-plumbing.com", message: "Slow quotes.", page_language: "en", elapsed_ms: "9000",
  _subject: "IC Business Systems: free site review request", _honey: "",
});
function post(fields, { env = ENV, origin = ORIGIN, headers = {} } = {}) {
  const body = new URLSearchParams(fields);
  const h = { "content-type": "application/x-www-form-urlencoded", ...headers };
  if (origin) h.origin = origin;
  const request = new Request(`${ORIGIN}/api/contact`, { method: "POST", headers: h, body });
  return onRequestPost({ request, env });
}
const mailCalls = () => calls.filter((c) => /resend|cloudflare\.com\/client/.test(c.url));
const body = async (res) => res.json();

test("no mail provider configured -> 503 not_configured and nothing is sent", async () => {
  const res = await post(base(), { env: {} });
  assert.equal(res.status, 503);
  assert.deepEqual(await body(res), { ok: false, error: "not_configured" });
  assert.equal(calls.length, 0);
});

test("cross-origin and missing Origin are blocked", async () => {
  assert.equal((await post(base(), { origin: "https://evil.example" })).status, 403);
  assert.equal((await post(base(), { origin: "" })).status, 403);
  assert.equal(calls.length, 0);
});

test("non-form content type is rejected", async () => {
  const request = new Request(`${ORIGIN}/api/contact`, { method: "POST", headers: { origin: ORIGIN, "content-type": "application/json" }, body: "{}" });
  assert.equal((await onRequestPost({ request, env: ENV })).status, 415);
});

test("GET gets 405 JSON", async () => {
  const res = await onRequest();
  assert.equal(res.status, 405);
});

test("valid free review sends one Resend email with reply_to and redirects to /thanks", async () => {
  const res = await post(base());
  assert.equal(res.status, 200);
  assert.deepEqual(await body(res), { ok: true, redirect: "/thanks" });
  const sent = mailCalls();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "https://api.resend.com/emails");
  assert.equal(sent[0].init.headers.Authorization, "Bearer re_test_fake");
  const payload = JSON.parse(sent[0].init.body);
  assert.deepEqual(payload.to, ["irvingcarrion.17@gmail.com"]);
  assert.equal(payload.from, "IC Business Systems site <onboarding@resend.dev>");
  assert.equal(payload.reply_to, "pat@example-plumbing.com");
  assert.equal(payload.subject, "[Website form] IC Business Systems: free site review request - Pat Plumber");
  assert.match(payload.text, /Name: Pat Plumber/);
  assert.match(payload.text, /Website: https:\/\/example-plumbing\.com/);
  assert.match(payload.text, /Slow quotes\./);
});

test("Spanish paid topic redirects to /es/gracias?topic=support", async () => {
  const res = await post({ ...base(), topic: "support", page_language: "es", website: "", _subject: "IC Business Systems: solicitud de soporte mensual (ES)" });
  assert.deepEqual(await body(res), { ok: true, redirect: "/es/gracias?topic=support" });
  const payload = JSON.parse(mailCalls()[0].init.body);
  assert.match(payload.subject, /solicitud de soporte mensual \(ES\)/);
  assert.match(payload.text, /Spanish/);
});

test("website is optional for paid topics but required for the free review", async () => {
  assert.equal((await post({ ...base(), topic: "project", website: "" })).status, 200);
  const res = await post({ ...base(), topic: "review", website: "" });
  assert.equal(res.status, 400);
  assert.equal((await body(res)).detail, "website");
});

test("phone method needs 10 digits and sends no reply_to", async () => {
  const f = { ...base(), contact_method: "text", email: "", phone: "(978) 555-0100" };
  assert.equal((await post(f)).status, 200);
  const payload = JSON.parse(mailCalls()[0].init.body);
  assert.equal(payload.reply_to, undefined);
  assert.match(payload.text, /Prefers: Text message/);
  assert.equal((await post({ ...f, phone: "555-0100" })).status, 400);
});

test("invalid email, short name, missing fields -> 400 validation, no mail", async () => {
  assert.equal((await post({ ...base(), email: "nope" })).status, 400);
  assert.equal((await post({ ...base(), name: "P" })).status, 400);
  assert.equal(mailCalls().length, 0);
});

test("honeypot filled -> pretend success, nothing sent", async () => {
  const res = await post({ ...base(), _honey: "http://spam" });
  assert.equal(res.status, 200);
  assert.equal((await body(res)).ok, true);
  assert.equal(mailCalls().length, 0);
});

test("time trap: instant or missing elapsed_ms is refused", async () => {
  assert.equal((await post({ ...base(), elapsed_ms: "50" })).status, 400);
  const f = base(); delete f.elapsed_ms;
  assert.equal((await post(f)).status, 400);
  assert.equal(mailCalls().length, 0);
});

test("spam phrases and link floods are silently dropped", async () => {
  assert.equal((await body(await post({ ...base(), message: "Buy backlinks cheap" }))).ok, true);
  assert.equal((await body(await post({ ...base(), message: "a http://a.co b http://b.co c http://c.co" }))).ok, true);
  assert.equal(mailCalls().length, 0);
});

test("line breaks in name/subject cannot inject headers; HTML is escaped", async () => {
  const res = await post({ ...base(), name: "Pat\r\nBcc: evil@x.com", message: "<script>alert(1)</script>", _subject: "IC Business Systems: x\r\nBcc: evil@x.com" });
  assert.equal(res.status, 200);
  const payload = JSON.parse(mailCalls()[0].init.body);
  assert.ok(!/[\r\n]/.test(payload.subject), "subject is one line");
  assert.ok(!payload.html.includes("<script>"));
  assert.match(payload.html, /&lt;script&gt;/);
});

test("a custom _subject that does not start with the site prefix is ignored", async () => {
  await post({ ...base(), _subject: "Win a prize" });
  assert.equal(JSON.parse(mailCalls()[0].init.body).subject, "[Website form] IC Business Systems: Free site review request - Pat Plumber");
});

test("Turnstile: refused when TURNSTILE_ENFORCE=1", async () => {
  const env = { ...ENV, TURNSTILE_SECRET_KEY: "ts_secret", TURNSTILE_ENFORCE: "1" };
  // no token
  let res = await post(base(), { env });
  assert.equal(res.status, 403);
  assert.equal((await body(res)).error, "verification");
  assert.equal(calls.length, 0, "no siteverify call without a token");
  // token ok
  fetchImpl = async (url) => new Response(JSON.stringify(url.includes("siteverify") ? { success: true, hostname: "icbusinesssystems.com" } : { id: "x" }), { status: 200 });
  res = await post({ ...base(), "cf-turnstile-response": "tok" }, { env, headers: { "cf-connecting-ip": "203.0.113.9" } });
  assert.equal(res.status, 200);
  assert.ok(calls.some((c) => c.url.includes("siteverify")));
  assert.equal(mailCalls().length, 1);
  // token minted for another host
  calls.length = 0;
  fetchImpl = async () => new Response(JSON.stringify({ success: true, hostname: "evil.example" }), { status: 200 });
  res = await post({ ...base(), "cf-turnstile-response": "tok" }, { env });
  assert.equal(res.status, 403);
  assert.equal(mailCalls().length, 0);
});

test("provider failure -> 502 delivery (no details leaked)", async () => {
  fetchImpl = async () => new Response("boom", { status: 500 });
  const res = await post(base());
  assert.equal(res.status, 502);
  assert.deepEqual(await body(res), { ok: false, error: "delivery" });
});

test("Cloudflare Email Service path when only its credentials are set", async () => {
  const res = await post(base(), { env: { CLOUDFLARE_ACCOUNT_ID: "acct1", CLOUDFLARE_EMAIL_API_TOKEN: "tok", CONTACT_FROM_EMAIL: "forms@icbusinesssystems.com" } });
  assert.equal(res.status, 200);
  const sent = mailCalls();
  assert.equal(sent[0].url, "https://api.cloudflare.com/client/v4/accounts/acct1/email/sending/send");
  const payload = JSON.parse(sent[0].init.body);
  assert.equal(payload.from, "forms@icbusinesssystems.com");
  assert.equal(payload.headers["Reply-To"], "pat@example-plumbing.com");
});

test("auto falls back from Resend to Cloudflare when both are set and Resend fails", async () => {
  fetchImpl = async (url) => url.includes("resend") ? new Response("no", { status: 500 }) : new Response(JSON.stringify({ success: true }), { status: 200 });
  const res = await post(base(), { env: { ...ENV, CLOUDFLARE_ACCOUNT_ID: "a", CLOUDFLARE_EMAIL_API_TOKEN: "t" } });
  assert.equal(res.status, 200);
  assert.equal(mailCalls().length, 2);
});

test("rate limit: the 6th post from one IP in the window gets 429", async () => {
  const store = new Map();
  globalThis.caches = { default: {
    match: async (req) => (store.has(req.url) ? new Response(store.get(req.url)) : undefined),
    put: async (req, res) => { store.set(req.url, await res.text()); },
  } };
  const h = { "cf-connecting-ip": "198.51.100.7" };
  for (let i = 0; i < 5; i++) assert.equal((await post(base(), { headers: h })).status, 200);
  const res = await post(base(), { headers: h });
  assert.equal(res.status, 429);
  assert.equal((await post(base(), { headers: { "cf-connecting-ip": "198.51.100.8" } })).status, 200);
});

test("Turnstile: report-only (secret set, not enforced) lets a bad or missing token through", async () => {
  const env = { ...ENV, TURNSTILE_SECRET_KEY: "ts_secret" };
  let res = await post(base(), { env });
  assert.equal(res.status, 200, "missing token allowed");
  fetchImpl = async (url) => new Response(JSON.stringify(url.includes("siteverify") ? { success: false } : { id: "x" }), { status: 200 });
  res = await post({ ...base(), "cf-turnstile-response": "bad" }, { env });
  assert.equal(res.status, 200, "failed token allowed");
  assert.equal(mailCalls().length, 2);
});
