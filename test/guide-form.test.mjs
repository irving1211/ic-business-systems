// Unit tests for the guide form in ic-tools.js (/guides/google-profile-checklist).
// ic-tools.js runs in a node:vm sandbox against a small fake DOM; fetch is a recorder, so nothing is sent anywhere.
// Run: node --test test/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SITE_JS = readFileSync(new URL("../ic-tools.js", import.meta.url), "utf8");
const ENDPOINT = "https://agency.icbusinesssystems.com/api/leads/public";
const FILE = "/guides/google-profile-checklist-0123456789abcdef.pdf";   // stand-in for the real unguessable path

// ---------- minimal fake DOM: enough for site.js to find and drive the guide form ----------
class El {
  constructor(tag, attrs = {}, children = []) {
    this.tagName = tag.toUpperCase();
    this.attrs = {};
    this.dataset = {};
    this.listeners = {};
    this.children = children;
    this.hidden = false;
    this.disabled = false;
    this.value = "";
    this.textContent = "";
    this.focused = false;
    for (const [k, v] of Object.entries(attrs)) this.setAttribute(k, v);
    for (const c of children) c.parent = this;
  }
  setAttribute(k, v) {
    v = String(v);
    this.attrs[k] = v;
    if (k.startsWith("data-")) this.dataset[k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v;
    if (k === "hidden") this.hidden = true;
    if (k === "value") this.value = v;
    if (k === "id") this.id = v;
    if (k === "name") this.name = v;
    if (k === "type") this.type = v;
    if (k === "href") this.href = v;
  }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; if (k === "hidden") this.hidden = false; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  removeEventListener() {}
  dispatch(type, extra = {}) {
    const ev = { type, target: this, isTrusted: true, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...extra };
    for (let n = this; n; n = n.parent) for (const fn of n.listeners[type] || []) fn(ev);
    return ev;
  }
  focus() { this.focused = true; }
  closest(sel) { for (let n = this; n; n = n.parent) if (n.matches && n.matches(sel)) return n; return null; }
  get classList() {
    const self = this;
    return {
      contains: (c) => (self.getAttribute("class") || "").split(/\s+/).includes(c),
      add() {}, remove() {}, toggle() {},
    };
  }
  matches(sel) {
    return sel.split(",").map((s) => s.trim()).some((s) => {
      let m;
      if ((m = s.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/))) return m[2] === undefined ? this.hasAttribute(m[1]) : this.getAttribute(m[1]) === m[2];
      if ((m = s.match(/^\.([\w-]+)$/))) return this.classList.contains(m[1]);
      if ((m = s.match(/^#([\w-]+)$/))) return this.id === m[1];
      if ((m = s.match(/^([a-z]+)\[([\w-]+)(?:="([^"]*)")?\]$/i))) return this.tagName === m[1].toUpperCase() && (m[3] === undefined ? this.hasAttribute(m[2]) : this.getAttribute(m[2]) === m[3]);
      if (/^[a-z]+$/i.test(s)) return this.tagName === s.toUpperCase();
      return false;
    });
  }
  *walk() { for (const c of this.children) { yield c; yield* c.walk(); } }
  querySelectorAll(sel) { return [...this.walk()].filter((e) => e.matches(sel)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}

function buildPage() {
  const name = new El("input", { type: "text", id: "g-name", name: "name", required: "" });
  const nameErr = new El("p", { class: "field-error", id: "g-name-err", hidden: "" });
  const phone = new El("input", { type: "tel", id: "g-phone", name: "phone", required: "" });
  const phoneErr = new El("p", { class: "field-error", id: "g-phone-err", hidden: "" });
  const email = new El("input", { type: "email", id: "g-email", name: "email", required: "" });
  const emailErr = new El("p", { class: "field-error", id: "g-email-err", hidden: "" });
  const business = new El("input", { type: "text", id: "g-business", name: "business" });
  const website = new El("input", { type: "text", id: "g-website", name: "website" });
  const hp = new El("input", { type: "text", id: "g-hp", name: "company_website_hp" });
  const sendErr = new El("p", { class: "field-error send-error", hidden: "" });
  const submit = new El("button", { type: "submit" });
  submit.textContent = "Get the checklist";
  const form = new El("form", {
    "data-guide-form": "", "data-endpoint": ENDPOINT, "data-magnet": "gbp-checklist",
    "data-err-name": "Add your name.", "data-err-email": "Add an email address like name@business.com.",
    "data-err-phone": "Add a phone number I can reach you on, like 978-555-0123.", "data-err-send": "That didn't go through.",
    "data-err-busy": "Too many tries.", "data-sending": "Sending…",
  }, [
    new El("div", { class: "hp" }, [hp]),
    new El("div", { class: "field" }, [name, nameErr]),
    new El("div", { class: "field" }, [email, emailErr]),
    new El("div", { class: "field" }, [phone, phoneErr]),
    new El("div", { class: "field" }, [business]),
    new El("div", { class: "field" }, [website]),
    sendErr, submit,
  ]);
  const download = new El("a", { class: "button", "data-file": FILE, "data-guide-download": "" });
  const done = new El("div", { class: "guide-done", "data-guide-done": "", hidden: "" }, [download]);
  const body = new El("body", {}, [form, done]);
  return { body, form, name, nameErr, phone, phoneErr, email, emailErr, business, website, hp, sendErr, submit, done, download };
}

function run({ search = "", fetchImpl, AbortSignal } = {}) {
  const page = buildPage();
  const calls = [];
  const events = [];
  const doc = {
    listeners: {},
    documentElement: { lang: "en" },
    head: new El("head"),
    querySelector: (s) => page.body.querySelector(s),
    querySelectorAll: (s) => page.body.querySelectorAll(s),
    getElementById: (id) => [...page.body.walk()].find((e) => e.id === id) || null,
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
    createElement: (t) => new El(t),
  };
  const win = {
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    plausible: (name, opts) => events.push({ name, opts }),
    addEventListener() {},
  };
  const fetch = async (url, init) => { calls.push({ url: String(url), init }); return fetchImpl(String(url), init); };
  const ctx = {
    window: win, document: doc, fetch, URLSearchParams, setTimeout, clearTimeout, console, JSON, Promise,
    location: { search, pathname: "/guides/google-profile-checklist", assign() {} },
    history: { replaceState() {} }, performance: { now: () => 1000 }, atob,
    ...(AbortSignal ? { AbortSignal } : {}),
  };
  vm.createContext(ctx);
  vm.runInContext(SITE_JS, ctx);
  return { ...page, calls, events };
}

const okJson = (body, status = 200) => async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
const fill = (p, { name = "Pat Murphy", email = "pat@example-plumbing.com", phone = "(978) 555-0123", business = "Pat's Plumbing", website = "example-plumbing.com" } = {}) => {
  p.name.value = name; p.email.value = email; p.phone.value = phone; p.business.value = business; p.website.value = website;
  p.form.dispatch("input");           // a real keystroke in the form
};

test("submit posts JSON to the Worker with magnet, fields, angle and UTM from the URL", async () => {
  const p = run({ search: "?angle=tradesman&utm_source=instagram&utm_campaign=gbp-tip-1&utm_medium=social", fetchImpl: okJson({ ok: true, download: "https://icbusinesssystems.com/guides/old-name.pdf" }) });
  fill(p);
  const ev = p.form.dispatch("submit");
  assert.equal(ev.defaultPrevented, true);
  await settle();
  assert.equal(p.calls.length, 1);
  const { url, init } = p.calls[0];
  assert.equal(url, ENDPOINT);
  assert.equal(init.method, "POST");
  assert.equal(init.headers["Content-Type"], "application/json");
  assert.equal(init.credentials, "omit");
  assert.deepEqual(JSON.parse(init.body), {
    name: "Pat Murphy", email: "pat@example-plumbing.com", phone: "(978) 555-0123", business: "Pat's Plumbing", website: "example-plumbing.com",
    magnet: "gbp-checklist", angle: "tradesman", utm_source: "instagram", utm_campaign: "gbp-tip-1", company_website_hp: "",
  });
});

test("on {ok:true} the download panel appears and the form is hidden", async () => {
  const p = run({ fetchImpl: okJson({ ok: true }) });
  assert.equal(p.done.hidden, true, "download is hidden before submit");
  assert.equal(p.download.getAttribute("href"), null, "no PDF link before submit");
  fill(p);
  p.form.dispatch("submit");
  await settle();
  assert.equal(p.done.hidden, false);
  assert.equal(p.form.hidden, true);
  assert.equal(p.done.focused, true, "focus moves to the download panel");
  assert.equal(p.download.getAttribute("href"), FILE, "link appears only after the 2xx, from data-file (not from the response)");
  assert.ok(p.events.some((e) => e.name === "Guide Signup"), "signup event tracked (no form contents)");
  const analytics = JSON.stringify(p.events);
  assert.ok(!analytics.includes("pat@") && !analytics.includes("555-0123") && !analytics.includes("Pat Murphy"), "no email, phone or name in analytics");
});

test("unknown angle and empty optional fields are left out of the body", async () => {
  const p = run({ search: "?angle=hacker", fetchImpl: okJson({ ok: true }) });
  fill(p, { business: "  ", website: "" });
  p.form.dispatch("submit");
  await settle();
  assert.deepEqual(JSON.parse(p.calls[0].init.body), { name: "Pat Murphy", email: "pat@example-plumbing.com", phone: "(978) 555-0123", magnet: "gbp-checklist", company_website_hp: "" });
});

test("invalid email: nothing is sent, the field shows an error, no download", async () => {
  const p = run({ fetchImpl: okJson({ ok: true }) });
  fill(p, { email: "pat@" });
  p.form.dispatch("submit");
  await settle();
  assert.equal(p.calls.length, 0);
  assert.equal(p.email.getAttribute("aria-invalid"), "true");
  assert.equal(p.emailErr.hidden, false);
  assert.equal(p.emailErr.textContent, "Add an email address like name@business.com.");
  assert.equal(p.done.hidden, true);
  assert.equal(p.download.getAttribute("href"), null);
});

test("name and phone are required: empty name or phone sends nothing, shows its own error, focuses the first bad field", async () => {
  const p = run({ fetchImpl: okJson({ ok: true }) });
  fill(p, { name: "  ", phone: "" });
  p.form.dispatch("submit");
  await settle();
  assert.equal(p.calls.length, 0);
  assert.equal(p.nameErr.textContent, "Add your name.");
  assert.equal(p.nameErr.hidden, false);
  assert.equal(p.phoneErr.textContent, "Add a phone number I can reach you on, like 978-555-0123.");
  assert.equal(p.phoneErr.hidden, false);
  assert.equal(p.emailErr.hidden, true, "a good email shows no error");
  assert.equal(p.name.focused, true);
  assert.equal(p.name.getAttribute("aria-invalid"), "true");
  assert.equal(p.done.hidden, true);
  // typing in a field clears just that field's error
  p.name.value = "Pat";
  p.name.dispatch("input");
  assert.equal(p.nameErr.hidden, true);
  assert.equal(p.phoneErr.hidden, false);
});

for (const ok of ["978-208-9829", "(978) 208 9829", "978.208.9829", "9782089829", "+1 978 208 9829", "1-978-208-9829", "+44 20 7946 0958"]) {
  test(`phone accepted: ${ok}`, async () => {
    const p = run({ fetchImpl: okJson({ ok: true }) });
    fill(p, { phone: ok });
    p.form.dispatch("submit");
    await settle();
    assert.equal(p.calls.length, 1);
    assert.equal(JSON.parse(p.calls[0].init.body).phone, ok);
    assert.equal(p.done.hidden, false);
  });
}

for (const bad of ["123", "978-208-98", "abc-def-ghij", "978-208-9829 ext 5", "555", "2-978-208-9829", "978_208_9829", "<script>1234567890"]) {
  test(`phone rejected: ${bad}`, async () => {
    const p = run({ fetchImpl: okJson({ ok: true }) });
    fill(p, { phone: bad });
    p.form.dispatch("submit");
    await settle();
    assert.equal(p.calls.length, 0);
    assert.equal(p.phoneErr.hidden, false);
    assert.equal(p.done.hidden, true);
  });
}

for (const [label, fetchImpl, msg] of [
  ["server error", okJson({ error: "could not save" }, 500), "That didn't go through."],
  ["bad request (400)", okJson({ error: "invalid phone" }, 400), "That didn't go through."],
  ["2xx without ok:true", okJson({}, 200), "That didn't go through."],
  ["ok:false body", okJson({ ok: false }), "That didn't go through."],
  ["rate limited", okJson({ error: "too many requests" }, 429), "Too many tries."],
  ["network down", async () => { throw new TypeError("Failed to fetch"); }, "That didn't go through."],
]) {
  test(`${label}: no download, error shown, button re-enabled`, async () => {
    const p = run({ fetchImpl });
    fill(p);
    p.form.dispatch("submit");
    await settle();
    assert.equal(p.done.hidden, true);
    assert.equal(p.download.getAttribute("href"), null, "no PDF link after a failure");
    assert.equal(p.form.hidden, false);
    assert.equal(p.sendErr.hidden, false);
    assert.equal(p.sendErr.textContent, msg);
    assert.equal(p.submit.disabled, false);
    assert.equal(p.submit.textContent, "Get the checklist");
  });
}

test("scripted submit with no real interaction sends nothing and shows the normal send error", async () => {
  const p = run({ fetchImpl: okJson({ ok: true }) });
  p.name.value = "Bot"; p.email.value = "bot@example.com"; p.phone.value = "978-555-0123";
  p.form.dispatch("submit");
  await settle();
  assert.equal(p.calls.length, 0);
  assert.equal(p.done.hidden, true);
  assert.equal(p.sendErr.hidden, false, "never fails silently");
  assert.equal(p.sendErr.textContent, "That didn't go through.");
  assert.equal(p.sendErr.focused, true);
});

test("double submit while the first request is pending sends exactly one request", async () => {
  let release;
  const p = run({ fetchImpl: () => new Promise((res) => { release = () => res(new Response(JSON.stringify({ ok: true }), { status: 200 })); }) });
  fill(p);
  p.form.dispatch("submit");
  p.form.dispatch("submit");
  await settle();
  assert.equal(p.calls.length, 1);
  assert.equal(p.submit.disabled, true);
  release();
  await settle();
  assert.equal(p.calls.length, 1);
  assert.equal(p.done.hidden, false);
});

test("the email error clears as soon as the visitor types", async () => {
  const p = run({ fetchImpl: okJson({ ok: true }) });
  fill(p, { email: "pat@" });
  p.form.dispatch("submit");
  await settle();
  assert.equal(p.email.getAttribute("aria-invalid"), "true");
  p.email.value = "pat@example-plumbing.com";
  p.email.dispatch("input");
  assert.equal(p.email.getAttribute("aria-invalid"), null);
  assert.equal(p.emailErr.hidden, true);
  assert.equal(p.emailErr.textContent, "");
});

test("send error receives focus on failure", async () => {
  const p = run({ fetchImpl: okJson({ error: "could not save" }, 500) });
  fill(p);
  p.form.dispatch("submit");
  await settle();
  assert.equal(p.sendErr.focused, true);
});

test("request gets a 15 s AbortSignal.timeout and a timeout takes the normal failure path", async () => {
  const timeouts = [];
  const signal = { aborted: false };
  const p = run({
    AbortSignal: { timeout: (ms) => { timeouts.push(ms); return signal; } },
    fetchImpl: async () => { throw Object.assign(new Error("signal timed out"), { name: "TimeoutError" }); },
  });
  fill(p);
  p.form.dispatch("submit");
  await settle();
  assert.deepEqual(timeouts, [15000]);
  assert.equal(p.calls[0].init.signal, signal);
  assert.equal(p.done.hidden, true);
  assert.equal(p.sendErr.hidden, false);
  assert.equal(p.sendErr.textContent, "That didn't go through.");
  assert.equal(p.submit.disabled, false);
});

test("without AbortSignal.timeout (older browsers) the request still goes out, with no signal", async () => {
  const p = run({ AbortSignal: {}, fetchImpl: okJson({ ok: true }) });
  fill(p);
  p.form.dispatch("submit");
  await settle();
  assert.equal(p.calls.length, 1);
  assert.equal(p.calls[0].init.signal, undefined);
  assert.equal(p.done.hidden, false);
});

test("honeypot value is passed through so the Worker can drop the bot", async () => {
  const p = run({ fetchImpl: okJson({ ok: true }) });
  fill(p);
  p.hp.value = "http://spam.example";
  p.form.dispatch("submit");
  await settle();
  assert.equal(JSON.parse(p.calls[0].init.body).company_website_hp, "http://spam.example");
});
