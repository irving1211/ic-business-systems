# Benchmark 2 hand-over (written 2026-11-11 23:50 EST; lead session hit its context limit)

Read first: `C:/Users/Irving/.agents/runs/2026-11-11-agentic-os-shadow/benchmark-2-icbs-site.md` (brief), `benchmark-2-log.md` (every worker, every correction, v4 notes), then this folder's `design/DECISIONS.md` (Irving's words, dated) and `design/STORYBOARD.md` (concept, Life layer, revision 2 scene order).

## Where it stands
- Recipe v3, mode redesign, profile showcase. Sittings 1, 2, 3 answered. Version A approved (near-black + gold, Fraunces + Figtree, gold hand-drawn marker as the device).
- The home page is built in the REAL site build (kept the existing `_src/build.mjs`; new files beside the old: `ic.css`, `ic.js`, `fonts/`, `images/home/`, `_src/partials/head-ic.html`, `header-ic.html`, `footer-ic.html`, `_src/pages/index.html`, `home2.*` keys in `_src/strings.mjs`). Other pages still use the old `styles.css` and partials, untouched and working.
- Scenes built: 1 opening (3 rotating iPhones, live links), 2 The work (sites inside phones, still until hover-wheel or tap), 5 How a request reaches you, 6 Prices, 7 Irving, 8 Contact, footer, menu.
- RUNNING when this was written: worker 9 (os-builder, sonnet) adding scene 3 Demos and scene 4 Accessibility review (real sample report with the city REDACTED) at the two `<!-- SCENE 3/4 -->` comments. Its report goes to the old session. Verify on disk instead: `cd D:/AgenticHub/projects/icbs-site-2026-11 && npm run build && node b2/qa/shoot-home.cjs` (exit 0, JSON at `b2/qa/shoot-home.json`), `node b2/assets3/redact.cjs` must print `{"leaks":[]}`, and OPEN `b2/assets3/sheet-report.jpg` to confirm no city name, address or site photo shows (Irving chose "real report, city hidden"). Then open `b2/qa/home-390-demos.png`, `home-390-review.png`.
- Phone-viewable page for Irving: `node b2/qa/single-file.mjs` -> `b2/qa/ICBS-home-en.html`; send with SendUserFile (he is on his phone; local paths do not open for him).

## Budget
Worker tokens used: 741,710 of 1,000,000 before worker 9 (estimate 110k). Stop and report at the cap. Log worker 9's tokens when known.

## Still to do, in order
1. Check worker 9's result on disk (above); log it.
2. Irving's newest request (23:48, not started): a better contact/request form for his own site, and a spot linking to school pricing. See the last DECISIONS.md entry. Show him 2-3 form options as images before building.
3. Fresh os-reviewer LOOK REVIEW of the home page (playbook section 6; screens 1-3 beside the picked references listed in STORYBOARD.md). Any "generic" on screens 1-2 fails.
4. os-tester floor checks on built files (playbook section 5): page-measure, Lighthouse x3 median 90+, axe 0, layout-audit, links, JS KB, wording grep. Form: one REAL test submission is needed before launch (the fallback path was changed to FormSubmit AJAX and is untested; workers may not submit).
5. One fix pass. Known weak points: gold ring on $2,500-$5,000 reads like a strike-through; desktop empty space in how/prices/contact; reduced-motion not screenshotted for scenes 5-8; scene 1 ring at 1440 not re-viewed.
6. NOT covered by the budget (tell Irving, his call): new Work and Contact pages, new look on the 9 service pages + audit + case pages, native Spanish writer pass (ES is working text marked `// writer pass pending`), final English words pass, handover docs (p12).
7. Owed by Irving: Upwork URL, LinkedIn URL, booking link.

## Hard gates (unchanged)
No deploy, publish, DNS or send (Irving only; no wrangler). Build under D:/AgenticHub/projects. No paid generation (none approved; $0 spent). No AI or tool wording in site copy. Nothing identifying the reviewed city in any published file. Working tree has uncommitted benchmark-1 and benchmark-2 changes: never stash, reset or switch branches; nothing was committed.

## Working files
`b2/captures/` (sitting 1 sheets, pick page), `b2/sitting1/` (tap-to-pick page builder), `b2/first-screen/` (approved prototype), `b2/assets/` (long captures, portrait cut-out, marks2.svg), `b2/assets2/` (demo captures; the self-check captures there are NOT the checker he meant), `b2/assets3/` (redacted report), `b2/qa/` (shoot script, shots, single-file export).

## Update 00:20: worker 9 handed back (status done)
Scenes 3 (Demos) and 4 (Accessibility review) are in. Its report: redact prints {"leaks":[]}; sheet-report.jpg checked by the worker by eye (the LEAD HAS NOT opened it: do that first); build + shoot exit 0; demoSwitch and stackSwap pass; no overflow 320-1440 EN+ES; JS 15.3 KB; page words 440; single file 2.58 MB. Weak: scene 4 is about 60 words (cap 45); 390 demos has dead space and a loose arrow; 1440 demos/review shots are framed too high; back sheets barely show; shots predate a final image re-encode (re-run shoot-home.cjs). The worker also removed the deadline-date sentence from the redacted at-a-glance page. Token count for worker 9 not yet logged (take it from the task notification if present, else mark unknown).
Worker 9 used 120,826 tokens. Total worker tokens: 862,536 of 1,000,000 (137k left: enough for the look review and floor checks, not for both and a fix pass).
