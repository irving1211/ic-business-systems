# icbusinesssystems.com redesign 2026-11: scope and decisions (lead)

Facts: `D:/AgenticHub/ObsidianVault-v2/40-projects-personal/IC-Business-Systems-Site/redesign-2026-11/` -> `confirmed-facts.md` (wins), `fact-inventory.md`, `ledger-clients.md`, `ledger-services.md`.

## Platform (recipe s4)
Keep the existing static builder (`_src/build.mjs`, templates in `_src/pages`, all copy as data in `_src/strings.mjs` EN+ES with a parity check, CSP hashing and `_src/deploy.mjs`, Pages Function for the form, 68 tests). Reason: it already gives content-as-data, real `/es/` routes with hreflang, a tested form and a deploy runbook; moving to Astro would spend the budget on re-plumbing instead of the redesign. Work happens in the git worktree `D:/AgenticHub/projects/icbs-site-2026-11` (branch `redesign-2026-11`); the live source in the vault is untouched.

## World
`design/world.json` seed 375991 (worldgen, keyed to the original gold #D4AF37). Ink ground #140F00, paper #F5F4EB, gold action #D0BF68, Castoro Titling + Castoro, square corners, ledger-row actions. Nearest registered design: school-catholic-r2, distance 0.737.
Changed from the roll by the lead: signature moment is the **scope builder** (document-builder, from direction D which Irving liked) instead of build-relationship.

## Sitemap (EN + ES unless noted)
Existing, kept: home, /audit, 7 service pages, /work/s-meredith-plumbing/, /guides/google-profile-checklist (EN), thanks, 404.
New:
- `/website-accessibility-audit/` | `/es/auditoria-de-accesibilidad-web/` (service template, key prefix `svc.a11y`)
- `/school-websites/` | `/es/sitios-web-para-escuelas/` (service template, `svc.schools`)
- `/work/mia-beauty-boutique/` | `/es/trabajos/mia-beauty-boutique/` (case template, `case.mia`)
- `/work/` | `/es/trabajos/` (new template `work`: three live sites + labelled concept demos)

## Home page sections, in order
1. Opening (picked at gate 2) 2. Live work ledger (S. Meredith, Mia, Sig's) 3. Scope builder (signature) 4. What I build 5. Schools and towns band (accessibility + school sites) 6. Pricing ledger 7. How it works 8. This site's own report card (measured numbers from the build gates) 9. About 10. FAQ 11. Contact form.

## Decisions
- Phone (978) 228-1183 site-wide: header (desktop), footer, contact, sticky phone bar, schema.
- Service area, one wording: "Based in Lawrence, Massachusetts. In person across the Merrimack Valley and southern New Hampshire. Remote anywhere in the US."
- Reply promise, one wording: "Usually the same day, always within 2 business days."
- Fiverr removed everywhere. Upwork and LinkedIn links wait for Irving's URLs.
- Booking: `BOOKING_URL` stays the contact form until Irving sends the calendar link.
- Form delivery: unchanged in this build (Pages Function, FormSubmit fallback). Proposal for after launch is in the handoff.
- Analytics: GA4 + Plausible stay; Cloudflare Web Analytics is added (token or Pages toggle: lead/Irving).
- Accessibility dates and prices live in single strings so they can be corrected in one place.
