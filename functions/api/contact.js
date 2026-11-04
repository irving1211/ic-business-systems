// POST /api/contact: server-side endpoint for the review / inquiry form (EN + ES pages).
// Ported from the S. Meredith site's contact function and cut down to this form's fields.
//
// Always answers JSON. site.js posts here with fetch and reads { ok, redirect | error }.
//
// Behaviour, in order:
//   1. No mail provider configured -> 503 "not_configured" and NOTHING else runs. site.js then falls back
//      to the FormSubmit post, so deploying this file before any secret is set changes nothing for visitors.
//   2. Same-origin check (Origin header must match this host), size cap, per-IP throttle.
//   3. Honeypot / spam phrases / too many links -> pretend success (bots learn nothing, nothing is sent).
//   4. Field validation, "time on form" trap, optional Cloudflare Turnstile.
//   5. Email via Resend (default) or Cloudflare Email Service.
//
// Secrets / vars (Cloudflare Pages -> Settings -> Variables and Secrets):
//   RESEND_API_KEY                 enables the Resend path
//   RESEND_FROM_EMAIL              optional, default "IC Business Systems site <onboarding@resend.dev>"
//   CLOUDFLARE_EMAIL_API_TOKEN +   enables Cloudflare Email Service (needs a paid Workers plan)
//   CLOUDFLARE_ACCOUNT_ID
//   CONTACT_MAIL_PROVIDER          optional: "resend" | "cloudflare" | "auto" (default auto: Resend first)
//   CONTACT_TO_EMAIL               optional, default irvingcarrion.17@gmail.com
//   CONTACT_FROM_EMAIL             optional override of the From address for either provider
//   TURNSTILE_SECRET_KEY           optional; every post is checked against Turnstile (logged only, never blocks)
//   TURNSTILE_ENFORCE              "1" = a missing/invalid Turnstile token is refused (403 "verification")

const DEFAULT_TO_EMAIL = "irvingcarrion.17@gmail.com";
const DEFAULT_FROM_EMAIL = "IC Business Systems site <onboarding@resend.dev>";
const MAX_REQUEST_BYTES = 20 * 1024;
const RATE_LIMIT = 5;
const RATE_WINDOW_SECONDS = 10 * 60;
const MIN_FORM_MS = 1200;            // time between first touching the form and sending it
const MAX_LINKS_IN_MESSAGE = 2;
const EMAIL_REGEX = /^[^\s@<>,;:"()[\]\\]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
// Same phrases the old FormSubmit _blacklist field carried.
const SPAM_PHRASES = ["wholesale prices", "shop now", "buy backlinks", "guest post", "casino", "viagra", "cialis"];

const TOPICS = {
  review: "Free site review",
  consulting: "Consulting & troubleshooting",
  support: "Monthly website support",
  ongoing: "Ongoing consulting & implementation",
  project: "New website or larger project",
};
const THANKS = { en: "/thanks", es: "/es/gracias" };
const METHOD_LABELS = { email: "Email", text: "Text message", call: "Phone call" };

export const onRequestPost = async ({ request, env }) => {
  if (!mailConfigured(env)) return json({ ok: false, error: "not_configured" }, 503);

  const url = new URL(request.url);
  // The form is same-origin; a browser always sends Origin on a fetch POST.
  const origin = request.headers.get("origin");
  if (!origin || origin !== url.origin) return json({ ok: false, error: "blocked" }, 403);

  if (Number(request.headers.get("content-length") || 0) > MAX_REQUEST_BYTES) return json({ ok: false, error: "validation" }, 413);
  const contentType = request.headers.get("content-type") || "";
  if (!/^(multipart\/form-data|application\/x-www-form-urlencoded)/i.test(contentType)) return json({ ok: false, error: "validation" }, 415);

  // Throttle before parsing the body so a flood costs as little as possible.
  if (await isRateLimited(request)) return json({ ok: false, error: "rate" }, 429);

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return json({ ok: false, error: "validation" }, 400);
  }

  const lang = getString(formData, "page_language", 5) === "es" ? "es" : "en";
  const topic = Object.hasOwn(TOPICS, getString(formData, "topic", 20)) ? getString(formData, "topic", 20) : "review";
  const redirect = THANKS[lang] + (topic === "review" ? "" : `?topic=${topic}`);
  const fakeSuccess = () => json({ ok: true, redirect }, 200);

  // Honeypot: real visitors never see this field.
  if (getString(formData, "_honey")) return fakeSuccess();

  const method = Object.hasOwn(METHOD_LABELS, getString(formData, "contact_method", 10)) ? getString(formData, "contact_method", 10) : "email";
  const lead = {
    topic,
    lang,
    method,
    name: oneLine(getString(formData, "name", 100)),
    website: oneLine(getString(formData, "website", 500)),
    email: oneLine(getString(formData, "email", 200)),
    phone: oneLine(getString(formData, "phone", 50)),
    message: cleanMessage(getString(formData, "message", 2000)),
  };

  const bad = invalidReason(lead);
  if (bad) return json({ ok: false, error: "validation", detail: bad }, 400);

  // "Time on form": site.js sends the ms between the first focus in the form and the send. A script that
  // posts instantly (or does not send it at all) is not a visitor using the page.
  const elapsed = Number(getString(formData, "elapsed_ms", 12));
  if (!Number.isFinite(elapsed) || elapsed < MIN_FORM_MS) return json({ ok: false, error: "validation", detail: "too_fast" }, 400);

  const haystack = `${lead.name} ${lead.website} ${lead.message}`.toLowerCase();
  if (SPAM_PHRASES.some((p) => haystack.includes(p))) return fakeSuccess();
  if ((lead.message.match(/https?:\/\/|www\./gi) || []).length > MAX_LINKS_IN_MESSAGE) return fakeSuccess();

  // The Turnstile token is single use, so it is only spent once the form itself is valid.
  // Report-only until TURNSTILE_ENFORCE=1: the result is logged (wrangler pages deployment tail) but never blocks,
  // so the widget can be proven on real visitors before it is allowed to refuse a lead.
  if (env.TURNSTILE_SECRET_KEY) {
    const enforce = env.TURNSTILE_ENFORCE === "1";
    const ok = await verifyTurnstile(
      env.TURNSTILE_SECRET_KEY,
      getString(formData, "cf-turnstile-response", 2048),
      request.headers.get("cf-connecting-ip") || "",
      url.hostname,
    );
    if (!ok) console.log("turnstile: failed or missing token;", enforce ? "refused" : "report-only, allowed");
    if (!ok && enforce) return json({ ok: false, error: "verification" }, 403);
  }

  const subjectField = oneLine(getString(formData, "_subject", 140));
  const baseSubject = /^IC Business Systems: .{3,110}$/.test(subjectField) ? subjectField : `IC Business Systems: ${TOPICS[topic]} request`;
  const message = {
    to: env.CONTACT_TO_EMAIL || DEFAULT_TO_EMAIL,
    from: env.CONTACT_FROM_EMAIL || env.RESEND_FROM_EMAIL || DEFAULT_FROM_EMAIL,
    subject: `[Website form] ${baseSubject} - ${lead.name}`,
    replyTo: lead.method === "email" ? lead.email : "",
    html: buildHtml(lead),
    text: buildText(lead),
  };

  try {
    await sendMessage(env, message);
  } catch (error) {
    // Message only, never the visitor's details.
    console.error("Contact form delivery failed:", error instanceof Error ? error.message : String(error));
    return json({ ok: false, error: "delivery" }, 502);
  }
  return json({ ok: true, redirect }, 200);
};

// Anything but POST: say so (and keep the response uncacheable).
export const onRequest = async () => json({ ok: false, error: "method" }, 405);

/* ---------- validation ---------- */

function invalidReason(lead) {
  if (lead.name.length < 2) return "name";
  if (lead.topic === "review" && lead.website.length < 4) return "website";
  if (lead.method === "email") {
    if (!EMAIL_REGEX.test(lead.email)) return "email";
  } else if (lead.phone.replace(/\D/g, "").length < 10) {
    return "phone";
  }
  return "";
}

function getString(formData, key, maxLength = 0) {
  const raw = formData.get(key);
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  return maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

// Control characters (incl. C1), line/paragraph separators and text-direction overrides never belong in a name,
// subject line or email body; some mail clients turn them into line breaks or reorder text.
const HIDDEN_CHARS = /[\u0000-\u001F\u007F-\u009F\u2028\u2029\u202A-\u202E\u2066-\u2069]+/g;

function oneLine(value) {
  return value.replace(HIDDEN_CHARS, " ").replace(/\s+/g, " ").trim();
}

// The free-text message keeps its line breaks (every kind normalised to \n) and tabs, nothing else hidden.
function cleanMessage(value) {
  return value
    .replace(/\r\n|\r|\u0085|\u2028|\u2029/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]+/g, " ")
    .trim();
}

/* ---------- throttle + Turnstile ---------- */

// Best-effort per-IP throttle on the edge Cache API: per data centre, not atomic, so it slows floods rather than
// guaranteeing a cap (Turnstile and a WAF rate-limit rule are the hard controls). Fails open.
async function isRateLimited(request) {
  const cache = globalThis.caches && globalThis.caches.default;
  const ip = request.headers.get("cf-connecting-ip");
  if (!cache || !ip) return false;
  try {
    const bucket = Math.floor(Date.now() / (RATE_WINDOW_SECONDS * 1000));
    const key = new Request(`https://rate-limit.internal/contact/${encodeURIComponent(rateKeyFor(ip))}/${bucket}`);
    const hit = await cache.match(key);
    const count = hit ? Number(await hit.text()) || 0 : 0;
    if (count >= RATE_LIMIT) return true;
    await cache.put(key, new Response(String(count + 1), { headers: { "Cache-Control": `max-age=${RATE_WINDOW_SECONDS + 60}` } }));
  } catch {
    return false;
  }
  return false;
}

// IPv4 as-is; IPv6 by its /64 prefix (one device can rotate through the whole /64).
function rateKeyFor(ip) {
  if (!ip.includes(":")) return ip;
  const [head, tail = ""] = ip.toLowerCase().split("::");
  const headGroups = head ? head.split(":") : [];
  const tailGroups = ip.includes("::") && tail ? tail.split(":") : [];
  const missing = Math.max(0, 8 - headGroups.length - tailGroups.length);
  const groups = [...headGroups, ...Array(ip.includes("::") ? missing : 0).fill("0"), ...tailGroups];
  return groups.slice(0, 4).map((g) => g.padStart(4, "0")).join(":");
}

async function verifyTurnstile(secret, token, ip, hostname) {
  if (!token) return false;
  try {
    const body = new FormData();
    body.set("secret", secret);
    body.set("response", token);
    if (ip) body.set("remoteip", ip);
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    if (!response.ok) return false;
    const data = await response.json();
    if (data.hostname && data.hostname !== hostname) return false; // token minted for another site
    return data.success === true;
  } catch {
    return false;
  }
}

/* ---------- mail ---------- */

function resendReady(env) { return Boolean(env.RESEND_API_KEY); }
function cloudflareReady(env) { return Boolean(env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_EMAIL_API_TOKEN); }

function providerOrder(env) {
  const choice = (env.CONTACT_MAIL_PROVIDER || "auto").toLowerCase();
  if (choice === "resend") return resendReady(env) ? ["resend"] : [];
  if (choice === "cloudflare") return cloudflareReady(env) ? ["cloudflare"] : [];
  return [resendReady(env) && "resend", cloudflareReady(env) && "cloudflare"].filter(Boolean);
}

function mailConfigured(env) { return providerOrder(env || {}).length > 0; }

async function sendMessage(env, message) {
  let lastError = new Error("No configured mail provider");
  for (const provider of providerOrder(env)) {
    try {
      if (provider === "resend") await sendViaResend(env, message);
      else await sendViaCloudflare(env, message);
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

async function sendViaResend(env, message) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: message.from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
      reply_to: message.replyTo || undefined,
    }),
  });
  if (!response.ok) throw new Error(`Resend failed: ${response.status}`);
}

async function sendViaCloudflare(env, message) {
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/email/sending/send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.CLOUDFLARE_EMAIL_API_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      to: message.to,
      from: message.from,
      subject: message.subject,
      html: message.html,
      text: message.text,
      headers: message.replyTo ? { "Reply-To": message.replyTo } : undefined,
    }),
  });
  if (!response.ok) throw new Error(`Cloudflare Email Service failed: ${response.status}`);
  const data = await response.json();
  if (!data.success) throw new Error("Cloudflare Email Service rejected the email");
}

function rows(lead) {
  const contact = lead.method === "email" ? lead.email : lead.phone;
  return [
    ["Topic", TOPICS[lead.topic]],
    ["Name", lead.name],
    ["Prefers", METHOD_LABELS[lead.method]],
    [lead.method === "email" ? "Email" : "Phone", contact],
    ["Website", lead.website || "(not given)"],
    ["Page language", lead.lang === "es" ? "Spanish" : "English"],
    ["Received", receivedAt()],
  ];
}

function buildText(lead) {
  const lines = rows(lead).map(([k, v]) => `${k}: ${v}`);
  return `${lines.join("\n")}\n\nMessage:\n${lead.message || "(none)"}\n`;
}

function buildHtml(lead) {
  const trs = rows(lead)
    .map(([k, v]) => `<tr><th align="left" style="padding:4px 12px 4px 0;color:#555">${escapeHtml(k)}</th><td style="padding:4px 0">${escapeHtml(v)}</td></tr>`)
    .join("");
  const message = escapeHtml(lead.message || "(none)").replace(/\n/g, "<br>");
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="font:15px/1.5 Arial,sans-serif">${trs}</table><p style="font:15px/1.5 Arial,sans-serif"><strong>Message</strong><br>${message}</p>`;
}

function receivedAt() {
  return `${new Date().toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" })} ET`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}
