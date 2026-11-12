/* IC Business Systems: "Build your own scope" on the home page.
   Reads the picked options (data-line, data-min, data-max, data-unit), writes a ruled draft sheet and an
   estimated one-time range, and on "send" copies the sheet into the review form's message field.
   Sends nothing over the network. Every visible word comes from the page (data attributes and markup). */
(() => {
  "use strict";
  const form = document.querySelector("[data-scope]");
  const out = document.querySelector("[data-scope-out]");
  if (!form || !out) return;
  const sheet = out.querySelector("[data-scope-sheet]");
  const send = out.querySelector("[data-scope-send]");
  const terms = out.querySelector(".sheet-terms");
  const inputs = Array.from(form.querySelectorAll("input[data-line]"));
  const d = form.dataset;
  const money = (n) => "$" + n.toLocaleString("en-US");
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let state = null;

  const compute = () => {
    const picked = inputs.filter((i) => i.checked);
    const once = [], recur = [];
    let min = 0, max = 0, open = false, hasRange = false, quote = false;
    picked.forEach((i) => {
      const u = i.dataset.unit;
      if (u === "month" || u === "hour") { recur.push(i.dataset.line); return; }
      once.push(i.dataset.line);
      if (u === "quote") { quote = true; return; }
      hasRange = true;
      min += Number(i.dataset.min) || 0;
      if (i.dataset.max) max += Number(i.dataset.max); else open = true;
    });
    const range = hasRange ? (open ? money(min) + "+" : min === max ? money(min) : money(min) + " " + d.to + " " + money(max)) : "";
    return { count: picked.length, once, recur, range, quote };
  };

  const render = () => {
    state = compute();
    sheet.textContent = "";
    if (!state.count) {
      sheet.appendChild(el("p", "sheet-empty", d.empty));
    } else {
      if (state.once.length) {
        const ol = el("ol", "sheet-lines");
        state.once.forEach((t) => ol.appendChild(el("li", "", t)));
        sheet.appendChild(ol);
      }
      if (state.range) {
        const tot = el("p", "sheet-total");
        tot.appendChild(el("span", "sheet-total-label", d.rangeLabel));
        tot.appendChild(el("span", "sheet-total-value", state.range));
        sheet.appendChild(tot);
      }
      if (state.quote) sheet.appendChild(el("p", "sheet-quote", d.quoteOnly));
      if (state.recur.length) {
        const ol = el("ol", "sheet-lines sheet-recur");
        state.recur.forEach((t) => ol.appendChild(el("li", "", t)));
        sheet.appendChild(ol);
      }
    }
    send.setAttribute("aria-disabled", String(!state.count));
  };

  // a picked website radio can be un-picked by choosing it again
  let lastSite = inputs.find((i) => i.type === "radio" && i.checked) || null;
  form.addEventListener("click", (e) => {
    const r = e.target.closest('input[type="radio"]');
    if (!r) return;
    if (r === lastSite) { r.checked = false; lastSite = null; } else lastSite = r;
    render();
  });
  form.addEventListener("change", render);
  form.addEventListener("submit", (e) => e.preventDefault());

  send.addEventListener("click", () => {
    if (!state || !state.count) return;
    const review = document.querySelector("[data-review-form]");
    if (!review) return;
    const parts = [];
    state.once.forEach((t) => parts.push("- " + t));
    if (state.range) parts.push("", d.rangeLabel + ": " + state.range);
    if (state.quote) parts.push(d.quoteOnly);
    if (state.recur.length) { parts.push(""); state.recur.forEach((t) => parts.push("- " + t)); }
    parts.push("", d.terms || (terms ? terms.textContent : ""));
    const msg = review.querySelector('[name="message"]');
    if (msg) msg.value = parts.join("\n").slice(0, 2000);
    const topic = review.querySelector("#f-topic");
    if (topic) { topic.value = "project"; topic.dispatchEvent(new Event("change", { bubbles: true })); }
    const target = document.getElementById("review");
    if (target) target.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
    const first = review.querySelector("input[required], select[required], textarea[required]");
    if (first) first.focus({ preventScroll: true });
    try { if (typeof window.plausible === "function") window.plausible("Scope Sent", { props: { items: String(state.count) } }); } catch (x) { /* never breaks the page */ }
  });

  out.hidden = false;
  render();
})();
