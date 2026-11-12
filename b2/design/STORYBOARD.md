# Look board and storyboard: ICBS home (p4, lead, 2026-11-11)

## Concept
**The neighbor who builds it, and marks it up by hand.** Real client sites running in real phones, with the builder's own gold marker over them: a ring round the word that matters, an arrow, a short handwritten note. The marker is the device; it recurs on every scene (rings on audit findings, ticks on the price ladder, an arrow to the phone number).

## Layer picks (every pick is a hearted reference; images under D:/AgenticHub/tools/worldgen/harvest/taste/)
| Layer | Pick | Hearted reference | What is taken |
|---|---|---|---|
| Opening / proof | Three live client sites in phones, overlapped | N2-027 fantasy (`n-studio-fantasy--home-m.jpg`), N2-011 kayleigh-noele (`n-freelancer-kayleigh-noele--home-m.jpg`) | The work is the first image; a real site preview under the headline |
| Depth | Giant place-name behind the cut-out phones | DP-01 aventura (`g-aventura--about-m.jpg`) | One huge word sits behind real cut-out subjects |
| Illustration | Hand-drawn gold ring, arrow and note | N2-011 kayleigh-noele (ring on a headline word), IL-10 osmo (`g-osmo--home-m.jpg`, handwritten note with arrow) | Marker marks over real things, never clip art |
| Type, treatment A | Fraunces display + Figtree text | TYP-010 | Warm serif, the current brand face |
| Type, treatment B | Bricolage Grotesque display + Figtree text | TYP-040 | Friendly grotesque with character |
| Colour, treatment A | Near-black ground, paper ink, gold accent | Irving's standing direction (confirmed-facts) + CO aventura dark ground | "Stay close to near-black and gold, make it pop" |
| Colour, treatment B | Deep slate green #112f2c ground, olive ocher #d6b43e ink/accent, orange #f37420 for the action only | PAL-016 | Gold kept, ground moves off black |
| Texture | None on screen 1 beyond the phones' own pixels; fine film grain is an option at sitting 2 | N2-067 oatly | Held back until he asks |
| Motion (later, p7) | Phones settle into the fan on load; the ring draws itself once | no hearted motion catalog (known gap) | Reduced motion: final state |
| 3D, sound | None | - | Nothing in the storyboard needs them |

## Storyboard, home page (caps total about 445)
| # | Scene | Message (under 15 words) | Carrying visual | Technique | Cost | Word cap | Reference id |
|---|---|---|---|---|---|---|---|
| 1 | Opening = proof | Websites for local businesses, built in Lawrence; three are live | Three real client sites in real iPhones, fanned, giant "Lawrence" behind, gold ring + handwritten note | Captures in the device frame, CSS layers, SVG marker strokes | free | 35 | opening:N2-027, depth:DP-01, illus:N2-011 |
| 2 | The three, one by one | A plumber, a salon, a BBQ truck: each opens its live site | One large phone per business that scrolls its real page; counted facts as big numerals (S. Meredith 35 jobs, 86 photos; Mia 22 pages in 2 languages) | Scroll capture loop, poster frame | free | 60 | proof:N2-011, N2-028 frederic-lord |
| 3 | Before and after | The plumber had a coming-soon page; now the phone rings | Drag slider: old page / today's page | Existing slider, full band | free | 20 | depth:DP-08 |
| 4 | How a request travels | A request leaves the phone and lands with the owner, details attached | One motion graphic, marker arrows between four frames | Page code (motion-graphics skill) | free | 40 | illus:IL-10 |
| 5 | Schools and towns | I test sites against WCAG 2.1 AA and show you what I found | A sample report page with findings ringed in marker, a count that runs up | Our own sample page, labelled sample; rings pinned to measured boxes | free | 45 | illus:N2-011 |
| 6 | Prices | Prices are on the page | A five-rung ladder, price large, tick marks drawn by hand | Page code | free | 80 | type:N2-032 petrillo (numerals as image) |
| 7 | Irving | One person from Lawrence, start to finish | Portrait cut out over the giant word, three facts as large type | Existing portrait, cut-out | free (rembg) | 50 | depth:DP-01 |
| 8 | Contact | Call or text (978) 228-1183 | The number as the biggest thing on the screen, arrow pointing at it, three-field form | Page code | free | 40 | proof:N2-017 stuff-and-nonsense (phone on the page) |
| - | Header, footer, labels | - | - | - | - | 75 | - |

## Asset lists
List A (capture or code, free): phone captures of the 3 client sites (done: `b2/captures/*-390.png`), device frame composites, scroll loops, before/after pair, marker strokes as SVG, request-travel motion piece, sample-report capture, portrait cut-out.
List B (generation, priced, only after sitting 2): none proposed yet. Candidate if Irving wants drawn art: 3 to 5 spot illustrations in marker style; quote before making.

## Scene 1 working text (storyboard message, not final copy; about 36 words)
Header: IC Business Systems · EN / ES · menu. H1: "Websites for local businesses, built in Lawrence." Support: "I'm Irving. I grew up here and built these three." Captions: "Plumber, Saugus" / "Salon, Lawrence" / "BBQ, Fremont NH". Note: "all three are live". Action: "Call or text (978) 228-1183"; quiet link "See the work".

## Life layer (approved by Irving 2026-11-11 22:58: "add hover and tap responses and anything else you think will give life to the page")
Rules: transform, opacity and stroke-dashoffset only; motion tokens only; each thing runs once or answers a touch; nothing loops by itself; every item has a reduced-motion final state; total same-origin JS stays under 100 KB.
| # | Where | What moves | Trigger | Shows what |
|---|---|---|---|---|
| L1 | Scene 1 | Phones settle into the fan; ring draws round "Lawrence"; note and arrow draw | load, once | the hand that built it |
| L2 | Scene 1 | Phone fan rotates; front phone opens the live site | tap, swipe, arrow keys | three real sites |
| L3 | Every mark on the page | Stroke draws itself on (ring, arrow, tick, underline, bracket) | scrolls into view, once | where to look |
| L4 | Call bar and every primary action | Drawn arrow nudges forward 4 px; bar presses 1 px on tap | hover, focus, press | it is alive and tappable |
| L5 | Quiet links ("See the work") | Squiggle underline redraws left to right | hover, focus | - |
| L6 | Scene 2 | The client site scrolls inside its phone as the visitor scrolls the page; counted numbers run up once | scroll, in view | the real site, more of it |
| L7 | Scene 3 | Before/after slider follows the finger; a drawn arrow hints "drag" once, then leaves | drag | the change |
| L8 | Scene 4 | A request travels: phone -> inbox -> tracker -> reply, marker arrows drawing between frames | in view, once; tap replays | how a lead reaches the owner |
| L9 | Scene 5 | Rings land on the sample audit findings one at a time; a count runs up | in view, once | what an audit finds |
| L10 | Scene 6 | Ticks land down the price ladder; tapping a rung opens its terms | in view; tap | prices are plain |
| L11 | Scene 8 | Arrow sweeps to the phone number; the number underlines itself | in view, once | call |
| L12 | Header | Language switch underline slides between EN and ES; menu opens with a short wipe | tap | - |
| L13 | Whole page | Giant ghost words ("Lawrence", "Work", "Prices") drift a few px slower than the page | scroll (CSS scroll timeline where supported; static elsewhere) | depth |
Not doing: cursor trails, autoplay carousels, looping wiggles, sound, 3D.

## Storyboard revision 2 (2026-11-11 23:35, after sitting 3)
Irving: do not keep showing the same three client sites; show other things built (dentist demo, school site, the school and town website checker). New scene order for the home page:
| # | Scene | Carrying visual | Cap |
|---|---|---|---|
| 1 | Opening = proof | three live client sites in rotating iPhones (approved) | 35 |
| 2 | The work | each client site scrolling in one large iPhone, counted numerals (built) | 60 |
| 3 | Demos | concept demos, labelled: the school site in a MacBook, the dentist in a phone, one industrial; tap to switch which one is on the big screen | 45 |
| 4 | The checker | the website checker for schools and towns: our fictional demo school on a phone with marker rings landing on measured findings, a count running up; link to the free self-check and the audit service | 45 |
| 5 | How a request reaches you | four-frame motion graphic with marker arrows | 40 |
| 6 | Prices | five-rung ladder, numerals as image, ticks | 80 |
| 7 | Irving | portrait cut-out over the giant word, three facts | 50 |
| 8 | Contact | phone number huge, short working form | 40 |
Before/after (old scene 3) moves to the Work page. Demos are shown as captures, no public links, unless Irving says to link them. The checker's findings use our own demo school, labelled sample.
