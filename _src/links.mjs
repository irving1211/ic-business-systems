// Links shared by the page build (_src/build.mjs) and the guide PDF build (_src/guide-pdf.mjs).

// "Book a 15-minute call" buttons (guide page + guide PDF).
// PENDING: replace with Irving's Google Calendar appointment page URL when he sends it, then run
// `node _src/build.mjs` and `node _src/guide-pdf.mjs` (the PDF has the link baked in).
// Until then it opens the contact form on the home page (this site has no /contact page).
export const BOOKING_URL = "/#review";

// Lead intake on the icbs-agency Worker (CORS allows https://icbusinesssystems.com).
export const AGENCY_LEADS_URL = "https://agency.icbusinesssystems.com/api/leads/public";

// The guide PDF is only given out after the signup form succeeds, so its file name carries a random suffix
// (16 hex chars) that is not guessable and is not listed anywhere public: not in sitemap.xml, robots.txt or any link.
// Single source of truth: _src/guide-pdf.mjs writes this file, _src/build.mjs puts the path in the guide page's
// reveal panel (data-file), _src/deploy.mjs puts it in the X-Robots-Tag rule of dist/_headers.
// To rotate it (e.g. if the link leaks): change the suffix, run `node _src/build.mjs` and `node _src/guide-pdf.mjs`,
// delete the old PDF from guides/, redeploy. The old name then answers 404.
// This is a soft gate: a static site cannot lock a file, so anyone who has the URL can open it.
export const GUIDE_PDF_FILE = "google-profile-checklist-377563c706665b33.pdf";
export const GUIDE_PDF_PATH = "/guides/" + GUIDE_PDF_FILE;
