// Builds _src/pages/work.html from the head of the old page plus the new body.
const fs = require('fs');
const P = __dirname + '/../../_src/pages/work.html';
const old = fs.readFileSync(P, 'utf8').replace(/\r\n/g, '\n');
let head = old.slice(0, old.indexOf('<body'));
if (!head.includes('{{> head-ic}}')) head = head.replace('{{> head}}', '{{> head-ic}}\n  <link rel="stylesheet" href="/ic-work.css?v={{@v}}">');
const SQ = '<svg class="squiggle" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path pathLength="1" d="M1 5 C 8 1, 14 1, 21 4 S 35 7, 42 4 S 56 1, 63 4 S 78 7, 85 4 S 95 2, 99 4"/></svg>';
const fact = (n, key, ring) => `<li><span class="n"><span class="sr">${n}</span><span aria-hidden="true" data-count="${n}">${n}</span>${ring ? '<svg class="mk ringmk" data-draw viewBox="0 0 70 70" preserveAspectRatio="none" aria-hidden="true" focusable="false"><use href="#circle-number"/></svg>' : ''}</span><span class="l">{{t:${key}}}</span></li>`;
const facts = (a) => `<ul class="facts" data-counts>\n          ${a.join('\n          ')}\n        </ul>`;
const lazy = 'loading="lazy" decoding="async"';
const dev = (o) => `<div class="w-dev">
        <div class="mac">
          <div class="mscr"><img class="w-shot" src="${o.d800}" srcset="${o.d800} 800w, ${o.d1600} 1600w" sizes="(min-width: 1000px) 640px, 92vw" width="800" height="500" alt="{{t:${o.altD}}}" ${o.first ? 'fetchpriority="high" decoding="async"' : lazy}></div>
          <img class="mframe" ${o.first ? 'decoding="async"' : lazy} src="/images/home/macbook-frame.webp" width="1400" height="854" alt="" aria-hidden="true">${o.extra || ''}
        </div>
        <div class="dph">
          <div class="pscr"><img class="w-shot" src="${o.p1}" ${o.p2 ? `srcset="${o.p1} ${o.w1}w, ${o.p2} ${o.w2}w" sizes="120px" ` : ''}width="${o.w1}" height="${o.h1}" alt="{{t:${o.altP}}}" ${o.first ? 'decoding="async"' : lazy}></div>
          <img class="pframe" ${o.first ? 'decoding="async"' : lazy} src="/images/home/iphone-frame.webp" width="700" height="1458" alt="" aria-hidden="true">
        </div>
      </div>`;
const links = (items) => `<p class="w-links">${items.join('\n          ')}</p>`;
const quiet = (href, label, extra) => `<a class="quiet" href="${href}"${extra || ''}>{{t:${label}}}${SQ}</a>`;
const live = (url, site) => quiet(url, 'home2.linkLive', ` target="_blank" rel="noopener" data-track="Work Open" data-site="${site}"`);
const SM = { d800: '/images/work/smeredith-desktop-800.webp', d1600: '/images/work/smeredith-desktop-1600.webp', altD: 'work2.altDeskSm', p1: '/images/work/smeredith-phone-300.webp', p2: '/images/work/smeredith-phone-600.webp', w1: 300, w2: 600, h1: 649, altP: 'work2.altPhoneSm' };
const ring = `
          <svg class="mk w-ring" data-draw viewBox="0 0 300 110" preserveAspectRatio="none" aria-hidden="true" focusable="false"><use href="#ring-wide"/></svg>
          <svg class="mk w-ringarrow" data-draw viewBox="0 0 60 130" aria-hidden="true" focusable="false"><use href="#arrow-down"/></svg>
          <p class="w-tag w-ringlabel">{{t:work2.ringLabel}}</p>`;
const demo = (img, ty, href, site, alt, eager) => `<li class="w-card">
          <figure><img src="/images/work2/demo-${img}-900.webp" width="900" height="563" alt="{{t:${alt}}}" ${eager ? 'decoding="async"' : lazy}></figure>
          <p class="d-label w-demotag">{{t:work2.demoTag}}<svg class="mk w-ul" data-draw viewBox="0 0 220 30" preserveAspectRatio="none" aria-hidden="true" focusable="false"><use href="#underline-squiggle"/></svg></p>
          <h3>{{t:${ty}}}</h3>${href ? `\n          <a class="quiet" href="${href}" target="_blank" rel="noopener nofollow" data-track="Work Open" data-project="${site}">{{t:work2.demoOpen}}${SQ}</a>` : ''}
        </li>`;
const body = `<body class="page-work">
{{> marks-ic}}
{{> header-ic}}

  <main id="main">
    <section class="w-open" aria-labelledby="work-h1">
      <div class="giant" aria-hidden="true">Work</div>
      <div class="w-copy">
        <h1 id="work-h1">{{t:work2.h1}}</h1>
        <p class="w-sub">{{t:work2.sub}}</p>
      </div>
      ${dev({ ...SM, first: true, extra: ring })}
    </section>

    <section class="w-sec w-ba" aria-labelledby="w-sm">
      <header class="w-name">
        <h2 id="w-sm"><a href="https://smeredithplumbing.com" target="_blank" rel="noopener" data-track="Work Open" data-site="smeredithplumbing.com">{{t:home2.nameSm}}</a></h2>
        <p class="place">{{t:home2.placeSm}}</p>
      </header>
      <div class="w-stills">
        <figure class="w-still w-before">
          <p class="w-tag">{{t:compare.before}}</p>
          <img src="/images/work/smeredith-before-828.webp" width="828" height="516" alt="{{t:work.sm.beforeAlt}}" ${lazy}>
        </figure>
        <svg class="mk w-arrow w-arrow-down" data-draw viewBox="0 0 60 130" aria-hidden="true" focusable="false"><use href="#arrow-down"/></svg>
        <svg class="mk w-arrow w-arrow-right" data-draw viewBox="0 0 140 90" aria-hidden="true" focusable="false"><use href="#arrow-curve-right"/></svg>
        <figure class="w-still w-after">
          <p class="w-tag">{{t:compare.after}}</p>
          <img src="/images/work/smeredith-desktop-800.webp" srcset="/images/work/smeredith-desktop-800.webp 800w, /images/work/smeredith-desktop-1600.webp 1600w" sizes="(min-width: 1000px) 640px, 92vw" width="800" height="500" alt="{{t:work.sm.afterAlt}}" ${lazy}>
        </figure>
      </div>
      <div class="w-text">
        ${facts([fact(27, 'home2.lPages'), fact(35, 'home2.lJobs'), fact(86, 'home2.lPhotos', true)])}
        ${links([quiet('{{url:caseSm}}', 'home2.linkBuilt', ' data-track="Case Study Open" data-project="sm" data-position="work-index"'), live('https://smeredithplumbing.com', 'smeredithplumbing.com')])}
      </div>
    </section>

    <section class="w-sec w-pair" data-side="l" aria-labelledby="w-mia">
      ${dev({ d800: '/images/work2/mia-desktop-800.webp', d1600: '/images/work2/mia-desktop-1600.webp', altD: 'work2.altDeskMia', p1: '/images/work2/mia-phone-390.webp', w1: 390, h1: 844, altP: 'work2.altPhoneMia' })}
      <div class="w-text">
        <header class="w-name">
          <h2 id="w-mia"><a href="https://miabeautyboutique.com" target="_blank" rel="noopener" data-track="Work Open" data-site="miabeautyboutique.com">{{t:home2.nameMia}}</a></h2>
          <p class="place">{{t:home2.placeMia}}</p>
        </header>
        ${facts([fact(22, 'home2.lPages'), fact(2, 'home2.lLang', true), fact(8, 'home2.lServices')])}
        ${links([quiet('{{url:caseMia}}', 'home2.linkBuilt', ' data-track="Case Study Open" data-project="mia" data-position="work-index"'), live('https://miabeautyboutique.com', 'miabeautyboutique.com')])}
      </div>
    </section>

    <section class="w-sec w-pair" data-side="r" aria-labelledby="w-sigs">
      ${dev({ d800: '/images/work/sigs-desktop-800.webp', d1600: '/images/work/sigs-desktop-1600.webp', altD: 'work2.altDeskSigs', p1: '/images/work/sigs-phone-300.webp', p2: '/images/work/sigs-phone-600.webp', w1: 300, w2: 600, h1: 649, altP: 'work2.altPhoneSigs' })}
      <div class="w-text">
        <header class="w-name">
          <h2 id="w-sigs"><a href="https://sigskitchen.com" target="_blank" rel="noopener" data-track="Work Open" data-site="sigskitchen.com">{{t:home2.nameSigs}}</a></h2>
          <p class="place">{{t:home2.placeSigs}}</p>
        </header>
        ${facts([fact(7, 'home2.lPages'), fact(1, 'home2.lForm'), fact(2, 'home2.lOwners', true)])}
        ${links([live('https://sigskitchen.com', 'sigskitchen.com')])}
      </div>
    </section>

    <section id="demos" class="scene w-demos" aria-labelledby="w-demo-h">
      <div class="work-head">
        <div class="giant" aria-hidden="true">Demos</div>
        <h2 id="w-demo-h">{{t:home2.demosH2}}</h2>
      </div>
      <ul class="w-cards" aria-label="{{t:work2.cards}}">
        ${demo('school', 'home2.dT1', 'https://irving1211.github.io/school-demos-5d1634/r4/merrimack/', 'concept-1', 'home2.dA1L')}
        ${demo('dental', 'home2.dT2', 'https://irving1211.github.io/niche-demos-39b173/dental-v3/', 'concept-2', 'home2.dA2L', true)}
        ${demo('industrial', 'home2.dT3', null, 'concept-3', 'home2.dA3L', true)}
      </ul>
    </section>

    <section id="review" class="scene w-review" aria-labelledby="w-rv-h">
      <div class="work-head">
        <div class="giant" aria-hidden="true">Review</div>
        <h2 id="w-rv-h">{{t:home2.reviewH2}}</h2>
      </div>
      <div class="w-rv">
        <div class="stack">
          <div class="sheet" data-slot="1"><img src="/images/home/report-cover.webp" ${lazy} width="900" height="1165" alt="{{t:home2.altR1}}"></div>
          <div class="sheet" data-slot="0"><img src="/images/home/report-glance.webp" ${lazy} width="900" height="1165" alt="{{t:home2.altR2}}"></div>
          <div class="sheet" data-slot="2"><img src="/images/home/report-method.webp" ${lazy} width="900" height="1165" alt="{{t:home2.altR3}}"></div>
        </div>
        <div class="w-rvtext">
          <p class="rv-label">{{t:home2.reviewLabel}}</p>
          <p class="w-from">{{t:work2.from}}</p>
          <a class="quiet" href="{{url:a11y}}#cost-title" data-track="School Pricing Click">{{t:home2.reviewLink}}${SQ}</a>
        </div>
      </div>
    </section>

    <section id="call" class="scene w-close" aria-labelledby="w-close-h">
      <div class="work-head">
        <div class="giant" aria-hidden="true">Call</div>
        <h2 id="w-close-h">{{t:home2.contactH2}}</h2>
      </div>
      <div class="dial">
        <svg class="mk dial-arrow" data-draw viewBox="0 0 140 90" aria-hidden="true" focusable="false"><use href="#arrow-curve-right"/></svg>
        <a class="dial-num" href="tel:{{@phoneTel}}" data-track="Phone Click" data-position="work-close"><span>{{t:contact.phone}}</span><svg class="mk dial-ul w-d4" data-draw viewBox="0 0 220 40" preserveAspectRatio="none" aria-hidden="true" focusable="false"><use href="#underline-double"/></svg></a>
        <a class="quiet" href="{{url:contact}}" data-track="CTA Click" data-position="work-close">{{t:work2.note}}${SQ}</a>
      </div>
    </section>
  </main>

{{> footer-ic}}
  <script src="/ic.js?v={{@v}}" defer></script>
</body>
</html>
`;
fs.writeFileSync(P, head + body);
