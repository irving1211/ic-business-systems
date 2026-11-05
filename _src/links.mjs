// Links shared by the page build (_src/build.mjs) and the guide PDF build (_src/guide-pdf.mjs).

// "Book a 15-minute call" buttons (guide page + guide PDF).
// PENDING: replace with Irving's Google Calendar appointment page URL when he sends it, then run
// `node _src/build.mjs` and `node _src/guide-pdf.mjs` (the PDF has the link baked in).
// Until then it opens the contact form on the home page (this site has no /contact page).
export const BOOKING_URL = "/#review";

// Lead intake on the icbs-agency Worker (CORS allows https://icbusinesssystems.com).
export const AGENCY_LEADS_URL = "https://agency.icbusinesssystems.com/api/leads/public";
