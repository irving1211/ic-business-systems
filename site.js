/* IC Business Systems — site behaviour (redesign 2026-10).
   Everything here is an enhancement: every page is complete and readable without it.
   - Mobile menu
   - Hero request-flow loop (pausable; skipped for reduced motion)
   - "Follow one request" step demo (tabs)
   - Review form: contact-method switch + accessible validation, POST to /api/contact (FormSubmit fallback)
   - Free guide form: JSON POST to the icbs-agency Worker, download shown on {ok:true}
   - Sticky CTA tucks away when the form is on screen
   - Plausible events (never form contents) */
(() => {
  "use strict";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const track = (event, props) => {
    try { if (typeof window.plausible === "function") window.plausible(event, props ? { props } : undefined); } catch (e) { /* telemetry never breaks the page */ }
  };

  /* ---------- analytics: declarative clicks ---------- */
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-track]");
    if (!el) return;
    const props = {};
    if (el.dataset.position) props.position = el.dataset.position;
    if (el.dataset.project) props.project = el.dataset.project;
    if (el.dataset.track === "Language Switch") props.to = document.documentElement.lang === "en" ? "es" : "en";
    track(el.dataset.track, Object.keys(props).length ? props : undefined);
  });

  /* ---------- mobile menu ---------- */
  const menuBtn = document.querySelector(".menu-button");
  const menu = document.getElementById("menu");
  if (menuBtn && menu) {
    const label = menuBtn.querySelector(".visually-hidden");
    const setOpen = (open) => {
      menuBtn.setAttribute("aria-expanded", String(open));
      menu.hidden = !open;
      if (label) label.textContent = open ? menuBtn.dataset.labelClose : menuBtn.dataset.labelOpen;
    };
    menuBtn.addEventListener("click", () => setOpen(menu.hidden));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { setOpen(false); menuBtn.focus(); } });
  }

  /* ---------- hero: one request travelling along the service line ---------- */
  const stage = document.querySelector("[data-stage]");
  if (stage && !reduceMotion.matches) {
    const toggle = document.querySelector(".stage-toggle");
    const steps = { 1: stage.querySelectorAll('[data-step="1"]'), 2: stage.querySelector('[data-step="2"]'), 3: stage.querySelector('[data-step="3"]') };
    const LOOP = 9000;        // ms for one full cycle
    const TRAVEL = 0.62;      // share of the loop spent travelling
    let paused = false, visible = true, start = performance.now(), pausedAt = 0, raf = 0;

    const activePipe = () => {
      const desk = stage.querySelector(".pipe-desk");
      return getComputedStyle(desk).display !== "none" ? desk : stage.querySelector(".pipe-mob");
    };
    const setActive = (n) => {
      steps[1].forEach((el) => el.classList.toggle("is-active", n === 1));
      steps[2].classList.toggle("is-active", n === 2);
      steps[3].classList.toggle("is-active", n === 3);
    };
    const frame = (now) => {
      raf = 0;
      if (paused || !visible) return;
      const svg = activePipe();
      const path = svg.querySelector(".pipe-run");
      const packet = svg.querySelector(".packet");
      const len = path.getTotalLength();
      // share of the run where the pipe enters the mail card (desktop 200/560, phone 148/420)
      const mailAt = 0.35;
      const t = ((now - start) % LOOP) / LOOP;
      if (t < 0.10) { setActive(1); packet.style.opacity = "0"; }
      else if (t < 0.10 + TRAVEL) {
        const p = (t - 0.10) / TRAVEL;
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const pt = path.getPointAtLength(eased * len);
        packet.setAttribute("cx", pt.x.toFixed(1));
        packet.setAttribute("cy", pt.y.toFixed(1));
        packet.style.opacity = "1";
        setActive(eased < mailAt ? 1 : eased < 0.97 ? 2 : 3);
      } else { setActive(3); packet.style.opacity = "0"; }
      raf = requestAnimationFrame(frame);
    };
    const run = () => { if (!raf && !paused && visible) raf = requestAnimationFrame(frame); };
    stage.classList.add("is-running");
    run();

    if (toggle) {
      toggle.hidden = false;
      toggle.addEventListener("click", () => {
        paused = !paused;
        toggle.setAttribute("aria-pressed", String(paused));
        toggle.textContent = paused ? toggle.dataset.labelPlay : toggle.dataset.labelPause;
        if (paused) { pausedAt = performance.now(); }
        else { start += performance.now() - pausedAt; run(); }
      });
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible) run();
      }).observe(stage);
    }
    reduceMotion.addEventListener?.("change", (e) => {
      if (e.matches) { paused = true; stage.classList.remove("is-running"); stage.querySelectorAll(".is-active").forEach((el) => el.classList.remove("is-active")); if (toggle) toggle.hidden = true; }
    });
  }

  /* ---------- "Follow one request" demo ---------- */
  const flow = document.querySelector("[data-flow]");
  if (flow) {
    const tabs = Array.from(flow.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
    const nav = flow.querySelector(".flow-nav");
    const prev = flow.querySelector("[data-flow-prev]");
    const next = flow.querySelector("[data-flow-next]");
    let current = 0;
    const show = (i, focus) => {
      current = Math.max(0, Math.min(tabs.length - 1, i));
      tabs.forEach((t, n) => {
        const on = n === current;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        panels[n].hidden = !on;
      });
      prev.disabled = current === 0;
      next.disabled = current === tabs.length - 1;
      if (focus) tabs[current].focus();
      track("Demo Step", { step: String(current + 1) });
    };
    flow.classList.add("is-enhanced");
    nav.hidden = false;
    tabs.forEach((t, n) => {
      t.addEventListener("click", () => show(n));
      t.addEventListener("keydown", (e) => {
        const map = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: tabs.length - 1 };
        if (e.key in map) { e.preventDefault(); show((map[e.key] + tabs.length) % tabs.length, true); }
      });
    });
    prev.addEventListener("click", () => show(current - 1));
    next.addEventListener("click", () => show(current + 1));
    let x0 = null;
    const panelsWrap = flow.querySelector(".flow-panels");
    panelsWrap.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    panelsWrap.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 48) show(current + (dx < 0 ? 1 : -1));
    });
    // initial state without counting it as a step view
    tabs.forEach((t, n) => { panels[n].hidden = n !== 0; });
    prev.disabled = true;
  }

  /* ---------- review form ---------- */
  const form = document.querySelector("[data-review-form]");
  if (form) {
    form.noValidate = true;
    const summary = form.querySelector(".error-summary");
    const summaryList = summary.querySelector("ul");
    const site = form.querySelector("#f-site");
    const name = form.querySelector("#f-name");
    const contact = form.querySelector("#f-contact");
    const contactLabel = form.querySelector('label[for="f-contact"]');
    const methods = form.querySelectorAll('[name="contact_method"]');
    const submitBtn = form.querySelector('[type="submit"]');
    let started = false;
    let startedAt = 0;
    let touched = false;
    ["pointerdown", "keydown", "input"].forEach((t) => form.addEventListener(t, (e) => { if (e.isTrusted) touched = true; }, true));

    const setMethod = (m) => {
      const isEmail = m === "email";
      contact.type = isEmail ? "email" : "tel";
      contact.name = isEmail ? "email" : "phone";          // FormSubmit autoresponds only to a field named "email"
      contact.autocomplete = isEmail ? "email" : "tel";
      contact.inputMode = isEmail ? "email" : "tel";
      contactLabel.textContent = form.dataset["label" + (m === "email" ? "Email" : m === "text" ? "Text" : "Call")];
      clearError(contact);
    };
    methods.forEach((r) => r.addEventListener("change", () => setMethod(r.value)));

    const errEl = (input) => document.getElementById(input.id + "-err");
    const setError = (input, msg) => { input.setAttribute("aria-invalid", "true"); const e = errEl(input); e.textContent = msg; e.hidden = false; input.setAttribute("aria-describedby", [input.dataset.hint, e.id].filter(Boolean).join(" ")); };
    const clearError = (input) => { input.removeAttribute("aria-invalid"); const e = errEl(input); if (e) { e.hidden = true; e.textContent = ""; } input.setAttribute("aria-describedby", input.dataset.hint || ""); if (!input.getAttribute("aria-describedby")) input.removeAttribute("aria-describedby"); };
    site.dataset.hint = "f-site-hint";

    // "What's this about?": the free review is the default; paid topics change the
    // email subject, autoresponse, thanks page and make the website field optional.
    const topicSel = form.querySelector("#f-topic");
    const topicNote = form.querySelector("#f-topic-note");
    const siteLabel = form.querySelector('label[for="f-site"]');
    const TOPICS = ["review", "consulting", "support", "ongoing", "project"];
    const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const hiddenField = (n) => form.querySelector(`input[name="${n}"]`);
    const setTopic = (t) => {
      if (!TOPICS.includes(t)) t = "review";
      const paid = t !== "review";
      const label = form.dataset["topic" + cap(t)] || "";
      topicSel.value = t;
      hiddenField("_subject").value = form.dataset["subject" + cap(t)];
      hiddenField("_autoresponse").value = paid ? form.dataset.autoresponsePaid.replace("{topic}", label) : form.dataset.autoresponseReview;
      hiddenField("_next").value = paid ? form.dataset.next + "?topic=" + t : form.dataset.next;
      topicNote.textContent = paid ? form.dataset.topicNote.replace("{topic}", label) : "";
      topicNote.hidden = !paid;
      site.required = !paid;
      siteLabel.textContent = paid ? form.dataset.siteOptional : form.dataset.siteRequired;
      clearError(site);
    };
    topicSel.addEventListener("change", () => setTopic(topicSel.value));
    setTopic(new URLSearchParams(location.search).get("topic") || "review");

    // Pricing buttons: preselect the topic and go to the form without a page reload.
    document.addEventListener("click", (ev) => {
      const link = ev.target.closest("a[data-topic]");
      if (!link) return;
      ev.preventDefault();
      const t = link.dataset.topic;
      setTopic(t);
      history.replaceState(null, "", location.pathname + (t === "review" ? "" : "?topic=" + t) + "#review");
      document.getElementById("review").scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
      topicSel.focus({ preventScroll: true });
    });

    const validate = () => {
      const problems = [];
      if (site.required && site.value.trim().length < 4) problems.push([site, form.dataset.errSite]);
      if (name.value.trim().length < 2) problems.push([name, form.dataset.errName]);
      const v = contact.value.trim();
      if (contact.type === "email") { if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) problems.push([contact, form.dataset.errEmail]); }
      else if (v.replace(/\D/g, "").length < 10) problems.push([contact, form.dataset.errPhone]);
      return problems;
    };

    form.addEventListener("focusin", () => {
      if (!started) { started = true; startedAt = performance.now(); track("Review Form Start", { topic: topicSel.value }); loadTurnstile(); }
    });
    [site, name, contact].forEach((input) => input.addEventListener("input", () => { if (input.getAttribute("aria-invalid")) clearError(input); }));

    form.addEventListener("submit", (ev) => {
      [site, name, contact].forEach(clearError);
      const problems = validate();
      if (problems.length) {
        ev.preventDefault();
        summaryList.innerHTML = "";
        problems.forEach(([input, msg]) => {
          setError(input, msg);
          const li = document.createElement("li");
          const a = document.createElement("a");
          a.href = "#" + input.id; a.textContent = msg;
          a.addEventListener("click", (e) => { e.preventDefault(); input.focus(); });
          li.appendChild(a); summaryList.appendChild(li);
        });
        summary.hidden = false;
        summary.focus();
        track("Review Form Error", { fields: String(problems.length) });
        return;
      }
      // Spam guard: nothing is sent without a real tap, click or key press in the form
      // (every person does one to send it); scripted submits without one go nowhere.
      ev.preventDefault();
      if (!touched) return;
      summary.hidden = true;
      setSendError("");
      submitBtn.disabled = true;
      submitBtn.textContent = form.dataset.sending;
      track("Quote Submit Attempted", { topic: topicSel.value });
      whenHuman(send);
    });

    /* Delivery: POST to /api/contact (Cloudflare Pages Function: origin check, honeypot, time trap, rate limit,
       optional Turnstile, then email). While that function has no mail provider it answers 503 "not_configured"
       and the form is posted to FormSubmit exactly as before (data-ep, base64). Delete data-ep once the function
       is live and trusted, and the fallback goes with it. */
    const sendError = form.querySelector(".send-error");
    const setSendError = (msg) => { sendError.textContent = msg; sendError.hidden = !msg; if (msg) sendError.focus(); };
    const fail = (msg) => { submitBtn.disabled = false; submitBtn.textContent = submitLabel; setSendError(msg); };
    const viaFormSubmit = () => {
      if (!form.dataset.ep) return fail(form.dataset.errSend);
      form.action = atob(form.dataset.ep);
      form.submit();                       // programmatic submit: does not run this handler again
    };
    const send = () => {
      const data = new FormData(form);
      data.set("elapsed_ms", String(Math.round(performance.now() - startedAt)));
      fetch("/api/contact", { method: "POST", body: data, headers: { Accept: "application/json" }, credentials: "same-origin" })
        .then((res) => res.json().catch(() => ({})).then((body) => ({ status: res.status, body })))
        .then(({ status, body }) => {
          if (body.ok && typeof body.redirect === "string" && /^\/(?!\/)/.test(body.redirect)) { location.assign(body.redirect); return; }
          if (body.error === "not_configured" || status === 404 || status === 405) return viaFormSubmit();
          fail(body.error === "verification" ? form.dataset.errVerify : form.dataset.errSend);
        })
        .catch(viaFormSubmit);             // offline or function down: the old path still works
    };

    /* Cloudflare Turnstile (managed mode, normally no click). Loaded on the first focus in the form, and only
       when the page carries a site key. If it cannot load, the send goes ahead without a token and the server
       decides. */
    const slot = form.querySelector("[data-turnstile-slot]");
    let tsState = "idle", tsToken = "", tsWaiting = null;
    const tsDone = (token) => { tsToken = token; if (tsWaiting) { const go = tsWaiting; tsWaiting = null; go(); } };
    function loadTurnstile() {
      if (!form.dataset.turnstile || !slot || tsState !== "idle") return;
      tsState = "loading";
      const sc = document.createElement("script");
      sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      sc.async = true;
      sc.onload = () => {
        try {
          window.turnstile.render(slot, {
            sitekey: form.dataset.turnstile, theme: "dark", appearance: "interaction-only", language: document.documentElement.lang,
            callback: (t) => { tsState = "ready"; tsDone(t); },
            "expired-callback": () => { tsToken = ""; },
            "error-callback": () => { tsState = "failed"; tsDone(""); },
          });
        } catch (e) { tsState = "failed"; tsDone(""); }
      };
      sc.onerror = () => { tsState = "failed"; tsDone(""); };
      document.head.appendChild(sc);
    }
    function whenHuman(go) {
      if (!form.dataset.turnstile || tsToken || tsState === "failed") return go();
      loadTurnstile();
      tsWaiting = go;
      setTimeout(() => { if (tsWaiting === go) { tsWaiting = null; go(); } }, 10000);
    }
    // bfcache: re-enable the button if the visitor comes back
    const submitLabel = submitBtn.textContent;
    window.addEventListener("pageshow", () => { submitBtn.disabled = false; submitBtn.textContent = submitLabel; });
  }

  /* ---------- free guide form (/guides/*): JSON POST to the icbs-agency Worker ----------
     Body: name, email, phone, business, website, magnet (data-magnet), angle + utm_source/utm_campaign from the page URL,
     and the company_website_hp honeypot (the Worker answers ok and stores nothing when it is filled). The PDF link is
     not in the page source as a link: the download panel stays hidden and its button has no href until the Worker
     answers 2xx {ok:true}; then site.js copies data-file into href. Analytics never get the form contents (no name,
     email or phone). */
  const guide = document.querySelector("[data-guide-form]");
  if (guide) {
    guide.noValidate = true;
    const gName = guide.querySelector('[name="name"]');
    const gEmail = guide.querySelector('[name="email"]');
    const gPhone = guide.querySelector('[name="phone"]');
    const gBusiness = guide.querySelector('[name="business"]');
    const gWebsite = guide.querySelector('[name="website"]');
    const gHp = guide.querySelector('[name="company_website_hp"]');
    const gSendErr = guide.querySelector(".send-error");
    const gSubmit = guide.querySelector('[type="submit"]');
    const gDone = document.querySelector("[data-guide-done]");
    const gDownload = document.querySelector("[data-guide-download]");
    const gLabel = gSubmit.textContent;
    const ANGLES = ["tradesman", "growth-studio", "niche"];
    const params = new URLSearchParams(location.search);
    let gStarted = false, gTouched = false, gBusy = false;
    ["pointerdown", "keydown", "input"].forEach((t) => guide.addEventListener(t, (e) => { if (e.isTrusted) gTouched = true; }, true));
    guide.addEventListener("focusin", () => { if (!gStarted) { gStarted = true; track("Guide Form Start", { magnet: guide.dataset.magnet }); } });
    const setFieldError = (input, msg) => {
      const err = document.getElementById(input.id + "-err");
      err.textContent = msg;
      err.hidden = !msg;
      if (msg) { input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", err.id); }
      else { input.removeAttribute("aria-invalid"); input.removeAttribute("aria-describedby"); }
    };
    [gName, gEmail, gPhone].forEach((input) => input.addEventListener("input", () => { if (input.getAttribute("aria-invalid")) setFieldError(input, ""); }));
    // Light phone check, US formats first: 978-208-9829, (978) 208 9829, 978.208.9829, +1 978 208 9829, 1-978-208-9829.
    // Also lets an international +number through. Only digits, spaces and + ( ) - . are allowed (what the Worker accepts).
    const phoneOk = (v) => {
      if (!/^[0-9 +().\-]+$/.test(v)) return false;
      const digits = v.replace(/\D/g, "");
      if (digits.length === 10) return true;
      if (digits.length === 11 && digits[0] === "1") return true;
      return v.charAt(0) === "+" && digits.length >= 8 && digits.length <= 15;
    };
    const gFail = (msg) => {
      gBusy = false;
      gSubmit.disabled = false;
      gSubmit.textContent = gLabel;
      gSendErr.textContent = msg;
      gSendErr.hidden = false;
      gSendErr.focus();
    };
    guide.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (gBusy) return;
      gSendErr.hidden = true;
      const name = gName.value.trim();
      const email = gEmail.value.trim();
      const phone = gPhone.value.trim();
      const bad = [];
      if (!name) bad.push([gName, guide.dataset.errName]);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) bad.push([gEmail, guide.dataset.errEmail]);
      if (!phoneOk(phone)) bad.push([gPhone, guide.dataset.errPhone]);
      [gName, gEmail, gPhone].forEach((input) => { const hit = bad.find((b) => b[0] === input); setFieldError(input, hit ? hit[1] : ""); });
      if (bad.length) {
        bad[0][0].focus();
        track("Guide Form Error");
        return;
      }
      // Scripted submit with no real tap, click or key press: send nothing, but never fail silently
      // (the normal message with the email fallback, so a person on an odd device still has a way through).
      if (!gTouched) { gFail(guide.dataset.errSend); return; }
      const body = { name: name.slice(0, 200), email, phone: phone.slice(0, 50) };
      const business = gBusiness.value.trim();
      const website = gWebsite.value.trim();
      if (business) body.business = business.slice(0, 200);
      if (website) body.website = website.slice(0, 300);
      body.magnet = guide.dataset.magnet;
      const angle = params.get("angle");
      if (ANGLES.includes(angle)) body.angle = angle;
      ["utm_source", "utm_campaign"].forEach((k) => { const v = (params.get(k) || "").trim().slice(0, 100); if (v) body[k] = v; });
      body.company_website_hp = gHp.value;
      gBusy = true;
      gSubmit.disabled = true;
      gSubmit.textContent = guide.dataset.sending;
      const init = {
        method: "POST", mode: "cors", credentials: "omit",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      };
      // Give up after 15 s (rejects with TimeoutError -> the normal failure message). Older browsers: no timeout.
      if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") init.signal = AbortSignal.timeout(15000);
      fetch(guide.dataset.endpoint, init)
        .then((res) => res.json().catch(() => ({})).then((data) => ({ status: res.status, data })))
        .then(({ status, data }) => {
          if (status >= 200 && status < 300 && data && data.ok === true) {
            gDownload.setAttribute("href", gDownload.dataset.file);
            guide.hidden = true;
            gDone.hidden = false;
            gDone.focus();
            track("Guide Signup", { magnet: guide.dataset.magnet });
            return;
          }
          gFail(status === 429 ? guide.dataset.errBusy : guide.dataset.errSend);
        })
        .catch(() => gFail(guide.dataset.errSend));
    });
  }

  /* ---------- sticky CTA tucks away while the form is visible ---------- */
  const sticky = document.querySelector(".sticky-cta");
  const review = document.getElementById("review");
  if (sticky && review && "IntersectionObserver" in window) {
    new IntersectionObserver((entries) => sticky.classList.toggle("is-tucked", entries[0].isIntersecting), { threshold: 0.05 }).observe(review);
  }

  /* ---------- before/after compare: the range input moves the divider ---------- */
  document.querySelectorAll(".compare").forEach((box) => {
    const range = box.querySelector(".compare-range");
    if (!range) return;
    let used = false;
    range.addEventListener("input", () => {
      box.style.setProperty("--pos", range.value + "%");
      if (!used) { used = true; track("Compare Used", { project: range.dataset.project }); }
    });
  });
})();
