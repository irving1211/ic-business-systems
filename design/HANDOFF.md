# Rest of the site: handover (2026-11-12)

I carried the approved home design to every other page. Nothing is deployed, committed or sent. Everything below is in the working tree of `D:/AgenticHub/projects/icbs-site-2026-11`.


## LIVE, 2026-11-12 about 4 pm

The redesign is on icbusinesssystems.com (Cloudflare Pages production, deployment 4de7d8ab). To go back: in the Cloudflare dashboard roll back to deployment 120cd25c (the old site), or redeploy commit 6832359. The lines further down that say "nothing is deployed" are from earlier in the day.

### What changed in the last pass before launch

- **Fonts were blocked on the deployed host.** The security header only allowed Google's font server, and the site now ships its own font files, so every page on the preview was showing fallback fonts. The header now allows the site's own fonts and no longer lists Google Fonts (`_src/headers.tmpl`).
- **Header logo:** my real gold IC mark (`images/logo-ic-96.webp`, cut from the 512 px logo) with a soft light sweep every 7 seconds; it stays still for visitors who ask for reduced motion. The name beside it is now in Fraunces, the headline serif, instead of the plain sans. Sizes step down under 420, 380 and 340 px so nothing wraps.
- **Third demo card on Work** (Rigging and crane) links to the published demo.
- **Slow-send message:** after 5 seconds the send button says "Still sending, hold on"; the site's mail function gives up at 12 seconds and falls back to FormSubmit; FormSubmit gives up at 45 seconds and shows the call-or-text line. Check: `node b2/qa/shoot-slow-send.cjs`.
- `ASSET_VERSION` is 33.

### Checks on the final files

- `npm test` 68 of 68; `node _src/deploy.mjs` passes; all seven shoot scripts exit 0; redact leaks [].
- New: `node b2/qa/crawl-all.cjs [address]` loads all 34 pages at 390 and 1440 on a deployed address and fails on any console error, failed request, broken image, sideways scroll, missing font, or internal link that does not answer. Preview: 68 of 68 clean. Live: the only message is Cloudflare's own bot-check script, which Cloudflare adds on the custom domain and the security header blocks. Visitors see nothing.
- All 21 addresses in the old live sitemap answer on the new site.

### Still open

- No mail key on the Pages project: notes go through FormSubmit, which is sometimes slow. Adding `RESEND_API_KEY` (README-CLOUDFLARE.md) is the real fix.
- Cloudflare is adding a bot-check script on the domain. If Bot Fight Mode was meant to stay off, check it in the dashboard.
- Send one real note from the live contact page and confirm the thank-you page shows it back.
- Not done: full security-audit pass (the mail function did not change in this redesign), Lighthouse on the live host, own mock-ups for the 9 service pages, small Work-page items on phones, footer link list.
- Nothing is committed: the live site was published from the working tree of branch `redesign-2026-11`.

---

## Update, 2026-11-12 afternoon: thank-you page and the open items

Still nothing deployed, committed or sent.

### Thank-you page (rebuilt)

- **What was wrong.** The note form never sent anyone to the thank-you page. It showed one line under the button and stopped. So the page was orphaned, and the "Quote Submitted" count in the stats (which only that page sends) would have stayed at zero after launch.
- **Now.** A sent note goes to `/thanks` (`/es/gracias`). The page shows the visitor's own note back on the same paper card as the form ("Hi Irving, I'm Maria from Lopez Hair Studio. I need a new website."), signed "Got it. Irving". Then the reply time, a call-or-text button, and the S. Meredith site on a laptop and phone linking to Work.
- **How the note gets there.** The form keeps the sentence in the browser tab's session storage, the thank-you page reads it once and clears it. Nothing goes in the address. Opened without a note (old link, new tab) the card reads "Your note is in my inbox."
- The line "If you chose email, a confirmation is on its way" is gone: the mail function sends no confirmation to the visitor, so it was not true.
- Check: `node b2/qa/shoot-thanks.cjs` (form to thank-you page, English and Spanish, phone and desktop, long names, failed send stays on the form, one conversion counted per visit). Shots: `b2/qa/thanks-*.png`.
- Phone preview files keep the old one-line message, because a single file has no second page to go to.

### Other fixes

- **Form backup path was blocked.** If the mail function is ever unset, the form falls back to FormSubmit. The security header did not allow that request, so the visitor would have seen "That didn't send". `formsubmit.co` is now allowed in `connect-src` (`_src/headers.tmpl`).
- **"Book a 15-minute call"** on the guide page and in the guide PDF pointed at `/#review`, which is now the school review section of the home page, not a form. It points at `/contact/` now; the PDF is rebuilt.
- **Guide form test** now runs against `ic-tools.js`, the script the page loads (33 of 33 pass). That closes the gap listed under "Before launch".
- **Mia capture** retaken in English during open hours, laptop and phone. The phone one was also an older version of her site. `node b2/work/cap-mia.cjs mia-phone-390.webp:390:844` repeats it.
- **Service pages on phones:** the call button is back on the first screen (it sits above the mock-up now).
- **Contact on phones:** less empty space under the portrait.
- `ASSET_VERSION` is 31.

### Preview deployed (2026-11-12, 14:15)

- https://redesign-preview.icbusinesssystems.pages.dev (Cloudflare Pages, branch `redesign-preview`, marked noindex). The live site is untouched.
- **No mail key is set on the Pages project, in production or preview** (only `TURNSTILE_SECRET_KEY` is there). So `/api/contact` answers "not configured" and every note goes through the FormSubmit backup to my Gmail. That backup was the path the security header blocked before today's fix.
- To do: send one real note from the preview and look for it in Gmail (spam too). FormSubmit may first send an "activate this form" email for the new address; click it and send the note again.
- Before launch, decide: keep FormSubmit as the only path, or add `RESEND_API_KEY` (steps in README-CLOUDFLARE.md) so the site's own function sends the mail.

### Still open

- One real note sent from a deployed preview. Everything above is tested with a stand-in for the mail function.
- The third demo card on Work (Rigging and crane) has no link: I do not have a published address for that demo.
- The same plumber mock-up opens all 9 service pages.
- Work on phones: small "Before" capture, small report sheets, ring touching the lines in the hero. Footer link list on phones.
- Every note arrives with the subject "project inquiry", whatever the visitor picked. The note text itself says what they need.

---

## What is on the new design now

| Page | Template | Extra stylesheet |
|---|---|---|
| Home | `_src/pages/index.html` | (ic.css only) |
| Work | `_src/pages/work.html` | `ic-work.css` |
| Contact (new: `/contact/`, `/es/contacto/`) | `_src/pages/contact.html` | `ic-contact.css` |
| 9 service pages | `_src/pages/service.html` | `ic-inner.css` |
| 2 case pages | `case.html`, `case-mia.html` | `ic-inner.css`, `ic-inner.js` |
| Self-check, thank-you, 404, free guide | `audit.html`, `thanks.html`, `notfound.html`, `guides/…` | `ic-tools.css`, `ic-tools.js` |

No built page loads `styles.css`, `site.js` or Google Fonts any more. Shared pieces: `_src/partials/head-ic`, `header-ic`, `footer-ic`, `marks-ic` (pen marks), `form-ic` (the note form). Words live in `_src/strings.mjs` plus `strings-work`, `strings-contact`, `strings-inner`. Spanish and English both had a words pass; no line is marked pending.

## Checks I ran at the end (all on the final files)

- `npm test`: 68 of 68 pass (it was 64 of 68 when I picked this up).
- `node _src/deploy.mjs`: the launch check passes. It was failing on every page: the content security policy allows no inline `style=""`, and the home page had 27 of them. They are classes now (`di-N`, `dk-N`, `po-sm`, `po-mia`, `po-sigs`, `sprite`, at the end of `ic.css`). The `b2/` work folder is now kept out of `dist/`.
- `node b2/qa/shoot-home.cjs`, `shoot-work`, `shoot-contact`, `shoot-inner`, `shoot-tools`: all exit 0.
- `node b2/assets3/redact.cjs`: `{"leaks":[]}`.
- Lighthouse mobile, 3 runs each, local server with gzip (`node b2/qa/lh-pages.cjs`, results in `b2/qa/floor/lh-pages.json`):

| Page | Performance (median) | LCP | Accessibility |
|---|---|---|---|
| Work EN / ES | 94 / 94 | 3.1 s | 100 / 100 |
| Contact EN / ES | 100 / 100 | 1.0 s | 98 / 98, fixed after the run |
| Plumbers EN / ES | 97 / 97 | 2.6 s | 100 / 100 |

The one accessibility fail was the note form heading (an h3 straight after the h1 on Contact). It is an h2 now. I did not re-run Lighthouse after that one-tag change. The accessibility numbers are Lighthouse's built-in rule set, not a separate full axe run.
- Page heads on service and case pages compared with the last commit: title, description, canonical and structured data are the same. Only the theme colour, icon colour and one comment changed.

## Look fixes made from the fresh-eyes review

1. Service pages had no picture on the first screen. They now show the S. Meredith site on a laptop and phone with one ring (right side on desktop, under the headline on phones).
2. Case pages reach the before/after sooner on phones.
3. Work: the "First thing customers read" label no longer crowds the subtitle; the demos block lost its empty space.
4. Contact on desktop: the note card sits beside the heading and the number sits right under it.

## Still weak (not fixed)

- Service pages on phones: the call button is now below the first screen, because the mock-up comes first.
- The same plumber mock-up opens all 9 service pages, including Google profile, analytics, schools and accessibility. Those would be stronger with their own picture.
- Work, S. Meredith on phones: the "Before" capture is tiny; the two links under it read as an equal pair.
- Work review section on phones: the report sheets are too small to read.
- Work hero: the ring's lower edge touches the small lines under the screenshot headline. A smaller ring cut the headline instead, so I left it.
- Contact on phones: some dead space under the portrait.
- Service "Who it's for" on phones: a 9-line block of text.
- Footer on phones: 13 links in a plain list (shared with home).
- Third demo card on Work has no name or link.

## Calls that are yours

1. **"Free site review" wording: dropped (your call, 2026-11-12).** No built page promises it now, in English or Spanish. Changed lines: `svc.ctaTitle`, `svc.ctaText`, `case.ctaText`, three cost lines (Google profile, AI search check, analytics), the 404 page, and the thank-you page, which now says the note reached me instead of promising a video and three fixes. The thank-you line "If you chose email, a confirmation is on its way" is unchanged and unverified against the new form. Old unused string keys and the mail function still use the phrase (the email subject reads "free site review request").
2. **Your test note.** It did not arrive. The phone preview files cannot reach the mail function, so the form's real path is untested. It needs one real submission on a deployed preview.
3. **Mia capture** on Work is the Spanish page showing "Cerrado ahora". Retake in English, during open hours?
4. **Booking link** (`BOOKING_URL` in `_src/links.mjs`) still points at `/#review`. The home page still has that anchor, so it works, but it is the old name.
5. Spanish word choices: "Salón" for "Hair salon", "pedido" for request, "Escríbeme" for "Send a note".

## Before launch

- `ASSET_VERSION` is 30 (`_src/build.mjs`); bump it on any later CSS or JS change.
- Old files still in the repo and unused by any page: `styles.css`, `site.js`, `script.js`, `_src/partials/header.html`, `footer.html`, `head.html`, and about 200 unused string keys. Two tests still read `styles.css` and `site.js`, so removing them means updating `test/guide-page.test.mjs` and `test/guide-form.test.mjs`. I deleted nothing.
- Gap: `test/guide-form.test.mjs` still exercises the guide form code in the old `site.js`. The page now runs `ic-tools.js`, which is only covered by `shoot-tools.cjs` (form with a faked network). Point that test at `ic-tools.js` before launch.
- Run the security check and one Lighthouse pass on the deployed preview; local numbers are close to, not the same as, the live host.

## Cost

Seven workers used 696,138 tokens against a 600,000 budget: 96,138 over. Three were already running when the projection crossed the cap. The last session (fixes, checks, exports, this note) used no workers.
