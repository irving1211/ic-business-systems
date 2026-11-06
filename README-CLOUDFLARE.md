# Cloudflare Pages (icbusinesssystems.com)

Branch `cf-pages-migration`. GitHub Pages (`main`) is still the live host until the custom domain moves.

Pages project `icbusinesssystems` on Irving's Cloudflare account (id `9d8bcb4c50ce3f7397cb0e131c966b62`).
ALWAYS prefix wrangler with `XDG_CONFIG_HOME=C:/Users/Irving/.wrangler-icbs`; plain `wrangler` is logged in to a client's account.

## Build and deploy

```sh
node _src/build.mjs            # templates -> HTML (source of truth is _src/)
node _src/build.mjs --check    # fails if committed HTML is stale
npm test                       # contact function unit tests (mocked fetch, nothing is sent)
node _src/deploy.mjs           # dist/ (public files only) + dist/_headers with CSP script hashes
XDG_CONFIG_HOME=C:/Users/Irving/.wrangler-icbs CLOUDFLARE_ACCOUNT_ID=9d8bcb4c50ce3f7397cb0e131c966b62 \
  npx wrangler pages deploy dist --project-name icbusinesssystems --branch main
```

Run the deploy from the repo root so wrangler bundles `functions/` next to `dist/`. `deploy.mjs` fails if a page uses
something the CSP does not cover (new external host, inline style, inline handler). After any change to an inline
`<script>` just re-run it: the hashes are recomputed.

## Headers

`_src/headers.tmpl` -> `dist/_headers`: CSP (script hashes, no `unsafe-inline` for scripts or styles), HSTS with
`includeSubDomains` (the zone has no other web subdomain), X-Frame-Options DENY, nosniff, Referrer-Policy,
Permissions-Policy, COOP, and `X-Robots-Tag: noindex` on `*.pages.dev`.
`form-action` still allows `https://formsubmit.co` for the fallback below; remove it with the fallback.

## Contact form

`functions/api/contact.js` (POST `/api/contact`). site.js posts the form there; the function checks the origin, honeypot,
time on form, spam phrases, a per-IP throttle and optionally Turnstile, then emails Irving.

Until a mail provider is configured the function answers `503 not_configured` before doing anything, and site.js posts
the form to FormSubmit exactly as the GitHub Pages site does (`data-ep` in `_src/pages/index.html`). So deploying is safe
before the steps below.

Enable it (Irving):

1. Make a free Resend account with irvingcarrion.17@gmail.com (resend.com), API Keys -> Create (sending access).
2. `XDG_CONFIG_HOME=C:/Users/Irving/.wrangler-icbs npx wrangler pages secret put RESEND_API_KEY --project-name icbusinesssystems`
   and paste the key. The default sender `onboarding@resend.dev` can deliver only to the Resend account's own address,
   which is the default recipient, so nothing else is needed. (To send from the domain instead: verify
   icbusinesssystems.com in Resend, add its DNS records in Cloudflare, set `RESEND_FROM_EMAIL`.)
3. Re-run the deploy command above (Pages applies secrets to the next deployment).
4. Send one real test from the live form and check the inbox (and spam folder the first time).

Turnstile: widget "icbusinesssystems.com contact form" exists (site key in `_src/build.mjs`) and `TURNSTILE_SECRET_KEY`
is set on the project. It runs in report-only mode: failures are logged, never refused. Watch
`npx wrangler pages deployment tail --project-name icbusinesssystems` (with the XDG prefix) for `turnstile: failed`.
Once real submissions show no failures, `wrangler pages secret put TURNSTILE_ENFORCE` with value `1` and redeploy.

After the function is trusted, delete `data-ep` from the form template (and `https://formsubmit.co` from
`_src/headers.tmpl`) to drop the FormSubmit fallback. The FormSubmit autoresponse email is not reproduced by the function.

Optional hard limit: Cloudflare dashboard -> Security -> WAF -> Rate limiting rule on `/api/contact`.

## Not in this folder

`_src/`, `functions/`, `test/`, `package.json` and this file are excluded from the GitHub Pages build (`_config.yml`)
and from `dist/`.

## Free guide (/guides/google-profile-checklist)

The page posts JSON (name, email, phone, optional business and website) to the icbs-agency Worker (`AGENCY_LEADS_URL` in
`_src/links.mjs`; CSP `connect-src` allows it). The PDF is a soft gate: the page has no link to it until the Worker answers
2xx `{ok:true}`, then `site.js` copies the button's `data-file` into `href`. The file is published as
`guides/<GUIDE_PDF_FILE>` (unguessable name, set once in `_src/links.mjs`); it is not in `sitemap.xml`, `robots.txt` or any
other page, and `dist/_headers` gives that exact path `X-Robots-Tag: noindex, nofollow` (`deploy.mjs` fills it in and fails
if anything public mentions the file or the old `google-profile-checklist.pdf` still ships; the old URL answers 404).
Anyone who has the URL can still open it: a static site cannot lock a file. To rotate it, change the suffix in
`_src/links.mjs`, run `node _src/build.mjs` and `node _src/guide-pdf.mjs`, delete the old PDF from `guides/`, redeploy.
The Worker's `MAGNET_DOWNLOADS` (icbs-agency `worker/src/routes/leads.ts`) must not return the old URL; the page ignores it.
The PDF is built from `_src/guides/google-profile-checklist.pdf.html` with `node _src/guide-pdf.mjs` (Playwright + internet
for Google Fonts), which also writes the page-1 preview JPG. When Irving's calendar link arrives, set `BOOKING_URL` in
`_src/links.mjs`, then run `node _src/build.mjs` and `node _src/guide-pdf.mjs` (the link is baked into the PDF).
