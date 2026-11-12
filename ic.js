/* IC Business Systems: home page. Rotating phone fan, menu toggle, click tracking. Nothing loops: the one timed piece is the school demo headline, which runs through its four languages once and rests. */
(function () {
  "use strict";

  /* ---- analytics: declarative clicks (same data-track convention as site.js) ---- */
  document.addEventListener("click", function (ev) {
    if (ev.defaultPrevented) return;
    var el = ev.target.closest("[data-track]");
    if (!el) return;
    var props = {};
    if (el.dataset.position) props.position = el.dataset.position;
    if (el.dataset.site) props.site = el.dataset.site;
    if (el.dataset.track === "Language Switch") props.to = document.documentElement.lang === "en" ? "es" : "en";
    try {
      if (typeof window.plausible === "function") window.plausible(el.dataset.track, Object.keys(props).length ? { props: props } : undefined);
    } catch (e) { /* telemetry never breaks the page */ }
  });

  /* ---- menu ---- */
  var btn = document.querySelector(".menu-btn");
  var panel = document.getElementById("menu");
  if (btn && panel) {
    var setMenu = function (open) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? btn.dataset.labelClose : btn.dataset.labelOpen);
      panel.hidden = !open;
    };
    btn.addEventListener("click", function () { setMenu(panel.hidden); });
    panel.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) { setMenu(false); btn.focus(); }
    });
  }


  /* ---- life: draw-on-scroll marks, counted numerals, lazy captures, the site scrolling inside its phone ---- */
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasIO = "IntersectionObserver" in window;
  var draws = [].slice.call(document.querySelectorAll("[data-draw]"));
  var groups = [].slice.call(document.querySelectorAll("[data-counts]"));
  var nums = [].slice.call(document.querySelectorAll("[data-count]"));
  if (still || !hasIO) {
    draws.forEach(function (d) { d.classList.add("is-in"); });
  } else {
    nums.forEach(function (n) { n.textContent = "0"; });
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        seen.unobserve(e.target);
        if (e.target.hasAttribute("data-draw")) e.target.classList.add("is-in");
        if (e.target.hasAttribute("data-counts")) count(e.target);
      });
    }, { threshold: 0.35 });
    draws.forEach(function (d) { seen.observe(d); });
    groups.forEach(function (g) { seen.observe(g); });
  }
  function count(g) {
    var t0 = null, dur = 900;
    var els = [].slice.call(g.querySelectorAll("[data-count]"));
    function tick(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - p, 3);
      els.forEach(function (n) { n.textContent = p >= 1 ? n.getAttribute("data-count") : String(Math.round(k * Number(n.getAttribute("data-count")))); });
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  var shots = [].slice.call(document.querySelectorAll(".shot[data-src]"));
  function load(img) { if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute("data-src"); } }
  if (hasIO) {
    var lz = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { lz.unobserve(e.target); load(e.target); } });
    }, { rootMargin: "150px 0px" });
    shots.forEach(function (i) { lz.observe(i); });
  } else shots.forEach(load);

  /* ---- the phones rest still: a mouse wheel scrolls the site inside (native overflow), a tap turns scrolling on for that phone ---- */
  var fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var scrs = [].slice.call(document.querySelectorAll(".scr,.dlive"));
  if (!fine) {
    scrs.forEach(function (scr) { scr.addEventListener("click", function () { scr.classList.add("is-free"); }); });
    document.addEventListener("click", function (e) {
      scrs.forEach(function (s) { if (!s.contains(e.target)) s.classList.remove("is-free"); });
    });
    if (hasIO) {
      var away = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (!e.isIntersecting) e.target.classList.remove("is-free"); });
      });
      scrs.forEach(function (s) { away.observe(s); });
    }
  }
  /* one short settle when a work block arrives */
  var bizes = [].slice.call(document.querySelectorAll(".biz"));
  if (still || !hasIO) bizes.forEach(function (b) { b.classList.add("is-in"); });
  else {
    var bz = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { bz.unobserve(e.target); e.target.classList.add("is-in"); } });
    }, { threshold: 0.35 });
    bizes.forEach(function (b) { bz.observe(b); });
  }

  /* ---- scene: how a request travels (runs once at 35% in view, "Play it again" restarts it) ---- */
  var how = document.querySelector(".how");
  if (how) {
    var route = how.querySelector("[data-route]");
    var play = function () { how.classList.remove("go"); void how.offsetWidth; how.classList.add("go"); };
    if (still || !hasIO) how.classList.add("go");
    else {
      var hs = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { hs.disconnect(); how.classList.add("go"); } });
      }, { threshold: 0.35 });
      hs.observe(route);
    }
    var rp = how.querySelector("[data-replay]");
    if (rp) rp.addEventListener("click", play);
  }

  /* ---- scene: prices ---- */
  [].slice.call(document.querySelectorAll(".rung-btn")).forEach(function (b) {
    b.addEventListener("click", function () {
      var open = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", open ? "true" : "false");
      document.getElementById(b.getAttribute("aria-controls")).hidden = !open;
    });
  });

  /* ---- scene: contact form. Delivery as on the old form: POST /api/contact (Pages Function); while it answers
     "not_configured" the same fields go to FormSubmit (data-ep, base64). Turnstile loads on the first focus. ---- */
  var cf = document.querySelector("[data-contact-form]");
  if (cf) {
    var nameEl = cf.querySelector("#c-name"), reachEl = cf.querySelector("#c-reach");
    var sendBtn = cf.querySelector(".send"), okEl = cf.querySelector(".ok"), badEl = cf.querySelector(".bad");
    var sendLabel = sendBtn.querySelector("span").textContent;
    var started = false, startedAt = 0, touched = false, tsState = "idle", tsToken = "", tsWaiting = null;
    var slot = cf.querySelector("[data-turnstile-slot]");
    ["pointerdown", "keydown", "input"].forEach(function (t) { cf.addEventListener(t, function (e) { if (e.isTrusted) touched = true; }, true); });
    cf.addEventListener("focusin", function () { if (!started) { started = true; startedAt = performance.now(); loadTs(); } });
    var fieldErr = function (el, msg) {
      var er = document.getElementById(el.id + "-err");
      er.textContent = msg || ""; er.hidden = !msg;
      el.setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg) el.setAttribute("aria-describedby", er.id); else el.removeAttribute("aria-describedby");
    };
    var noteText = "", slowT = 0;
    /* A send has a time limit so the button never hangs: 12 s for our own function, 45 s for the backup service
       (it answers in 30 s on a bad day). After 5 s the button says it is still working. */
    var limit = function (ms) { try { return AbortSignal.timeout(ms); } catch (e) { return undefined; } };
    var done = function (ok, to) {
      clearTimeout(slowT);
      /* data-thanks (set on real pages, absent in single-file previews) sends a confirmed note to the thank-you page,
         which shows the note back and counts the conversion; without it the message stays inline. */
      var next = ok && cf.dataset.thanks ? (typeof to === "string" && to.charAt(0) === "/" && to.charAt(1) !== "/" ? to : cf.dataset.thanks) : "";
      if (next) { try { sessionStorage.setItem("ic-note", noteText); } catch (e) {} location.assign(next); return; }
      sendBtn.disabled = false; sendBtn.querySelector("span").textContent = sendLabel;
      if (ok) { okEl.hidden = false; badEl.hidden = true; cf.reset(); okEl.focus(); }
      else { badEl.textContent = cf.dataset.errSend; badEl.hidden = false; okEl.hidden = true; badEl.focus(); }
    };
    function loadTs() {
      if (!cf.dataset.turnstile || !slot || tsState !== "idle") return;
      tsState = "loading";
      var sc = document.createElement("script");
      sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; sc.async = true;
      sc.onload = function () {
        try {
          window.turnstile.render(slot, { sitekey: cf.dataset.turnstile, theme: "dark", appearance: "interaction-only", language: document.documentElement.lang,
            callback: function (t) { tsState = "ready"; tsDone(t); }, "expired-callback": function () { tsToken = ""; }, "error-callback": function () { tsState = "failed"; tsDone(""); } });
        } catch (e) { tsState = "failed"; tsDone(""); }
      };
      sc.onerror = function () { tsState = "failed"; tsDone(""); };
      document.head.appendChild(sc);
    }
    function tsDone(t) { tsToken = t; if (tsWaiting) { var go = tsWaiting; tsWaiting = null; go(); } }
    function whenHuman(go) {
      if (!cf.dataset.turnstile || tsToken || tsState === "failed") return go();
      loadTs(); tsWaiting = go;
      setTimeout(function () { if (tsWaiting === go) { tsWaiting = null; go(); } }, 10000);
    }
    cf.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = nameEl.value.trim(), reach = reachEl.value.trim();
      var isMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reach), isPhone = reach.replace(/\D/g, "").length >= 10;
      fieldErr(nameEl, name.length < 2 ? cf.dataset.errName : "");
      fieldErr(reachEl, isMail || isPhone ? "" : cf.dataset.errReach);
      if (name.length < 2) { nameEl.focus(); return; }
      if (!isMail && !isPhone) { reachEl.focus(); return; }
      if (!touched) return;
      sendBtn.disabled = true; sendBtn.querySelector("span").textContent = cf.dataset.sending;
      okEl.hidden = true; badEl.hidden = true;
      clearTimeout(slowT);
      slowT = setTimeout(function () { if (sendBtn.disabled && cf.dataset.slow) sendBtn.querySelector("span").textContent = cf.dataset.slow; }, 5000);
      whenHuman(function () {
        var data = new FormData(cf);
        var nm = cf.querySelector("[data-note-msg]");
        if (nm) { var biz = String(data.get("business") || "").trim(); noteText = nm.dataset.tpl.replace("{name}", name).replace("{from}", biz ? nm.dataset.from.replace("{business}", biz) : "").replace("{need}", String(data.get("need") || "")); data.set("message", noteText); }
        data.delete("reach");
        if (isMail) { data.set("email", reach); data.set("contact_method", "email"); } else { data.set("phone", reach); data.set("contact_method", "call"); }
        data.set("elapsed_ms", String(Math.round(performance.now() - startedAt)));
        var viaFormSubmit = function () {
          if (!cf.dataset.ep) return done(false);
          fetch(atob(cf.dataset.ep).replace("formsubmit.co/", "formsubmit.co/ajax/"), { method: "POST", body: data, headers: { Accept: "application/json" }, signal: limit(45000) })
            .then(function (r) { done(r.ok); }).catch(function () { done(false); });
        };
        fetch("/api/contact", { method: "POST", body: data, headers: { Accept: "application/json" }, credentials: "same-origin", signal: limit(12000) })
          .then(function (res) { return res.json().catch(function () { return {}; }).then(function (b) { return { s: res.status, b: b }; }); })
          .then(function (r) {
            if (r.b.ok) return done(true, r.b.redirect);
            if (r.b.error === "not_configured" || r.s === 404 || r.s === 405) return viaFormSubmit();
            done(false);
          })
          .catch(viaFormSubmit);
      });
    });
  }

  /* ---- scene: demos (tabs) and review (paper stack) ---- */
  var dm = document.querySelector("[data-demos]");
  if (dm) {
    var tabs = [].slice.call(dm.querySelectorAll("[role=tab]")), bar = dm.querySelector(".d-bar");
    var pick = function (i, focus) {
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
      [].slice.call(dm.querySelectorAll(".dimg")).forEach(function (m) {
        var on = Number(m.dataset.i) === i;
        m.classList.toggle("on", on);
        if (on) { load(m); m.removeAttribute("aria-hidden"); } else m.setAttribute("aria-hidden", "true");
      });
      [].slice.call(dm.querySelectorAll(".d-line span")).forEach(function (l) { l.hidden = Number(l.dataset.i) !== i; });
      dm.querySelector("[role=tabpanel]").setAttribute("aria-labelledby", tabs[i].id);
      var t = tabs[i];
      bar.style.setProperty("--x", t.offsetLeft + "px"); bar.style.setProperty("--y", (t.offsetTop + t.offsetHeight - 10) + "px"); bar.style.setProperty("--w", t.offsetWidth + "px");
      if (focus) t.focus();
      if (i !== shown) { shown = i; tour(i); }
    };
    var shown = 0;
    /* a demo with data-tour glides once to its best parts when its tab is picked (about 4 s, then rests there); any touch or wheel stops it */
    var tourT = [];
    var tour = function (i) {
      tourT.forEach(clearTimeout); tourT = [];
      [].slice.call(dm.querySelectorAll(".dlive[data-tour]")).forEach(function (v) {
        if (Number(v.dataset.i) !== i) return;
        var stops = v.dataset.tour.split(",").map(Number);
        var go = function (f, smooth) { var top = Math.max(0, f * v.scrollHeight - v.clientHeight * 0.06); if (smooth && v.scrollTo) v.scrollTo({ top: top, behavior: "smooth" }); else v.scrollTop = top; };
        if (still) { go(stops[0], false); return; }
        v.scrollTop = 0;
        stops.concat(stops[0]).forEach(function (f, k) { tourT.push(setTimeout(function () { go(f, true); }, 700 + k * 1700)); }); /* implant, chairs board, back to rest on the implant */
      });
    };
    ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (ev) {
      dm.querySelector("[role=tabpanel]").addEventListener(ev, function () { tourT.forEach(clearTimeout); tourT = []; }, { passive: true });
    });
    var cur = function () { return tabs.findIndex(function (t) { return t.getAttribute("aria-selected") === "true"; }); };
    tabs.forEach(function (t, i) { t.addEventListener("click", function () { pick(i); }); });
    dm.querySelector("[role=tablist]").addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d) { e.preventDefault(); pick((cur() + d + tabs.length) % tabs.length, true); }
    });
    var place = function () { pick(cur()); };
    window.addEventListener("resize", place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    place();
    /* the school demo headline: EN, ES, HT, PT and back to EN, once per visit to the scene or pick of its tab (under 5 s, then still) */
    var lines = [].slice.call(dm.querySelectorAll(".dln")), langT = [];
    var setLang = function (n) {
      lines.forEach(function (ln) {
        [].slice.call(ln.children).forEach(function (im, k) {
          var was = im.classList.contains("on");
          im.classList.toggle("out", was && k !== n); im.classList.toggle("on", k === n);
          if (was && k !== n) setTimeout(function () { im.classList.remove("out"); }, 720);
        });
      });
    };
    var playLangs = function () {
      langT.forEach(clearTimeout); langT = [];
      if (still || !lines.length) return;
      [1, 2, 3, 0].forEach(function (n, s) { langT.push(setTimeout(function () { setLang(n); }, 900 + s * 1150)); });
    };
    tabs[0].addEventListener("click", playLangs);
    if (hasIO && !still) {
      new IntersectionObserver(function (es) { if (es[0].isIntersecting && cur() === 0) playLangs(); }, { threshold: 0.6 }).observe(dm.querySelector(".mac"));
    }
    var more = [].slice.call(dm.querySelectorAll("img[data-src]"));
    if (hasIO) {
      var near = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { near.disconnect(); more.forEach(load); } }, { rootMargin: "700px 0px" });
      near.observe(dm);
    } else more.forEach(load);
  }
  var stk = document.querySelector("[data-stack]");
  if (stk) {
    var sheets = [].slice.call(stk.querySelectorAll(".sheet"));
    sheets.forEach(function (b) {
      b.addEventListener("click", function () {
        var s = b.dataset.slot;
        if (s === "0") return;
        sheets.forEach(function (o) { if (o.dataset.slot === "0") o.dataset.slot = s; });
        b.dataset.slot = "0";
      });
    });
  }

  /* ---- the fan: tap a side phone to bring it to the front; the front phone opens the live site ---- */
  var fan = document.querySelector(".fan");
  if (fan) initFan(fan);
  function initFan(fan) {
  var ph = [].slice.call(fan.querySelectorAll(".phone"));
  var front = 0, x0 = null, swiped = false;
  var say = function (tpl, name) { return tpl.replace("{name}", name); };

  function set(f) {
    front = (f + 3) % 3;
    ph.forEach(function (p, i) {
      var s = i === front ? "c" : i === (front + 1) % 3 ? "r" : "l", n = p.dataset.name;
      p.dataset.slot = s;
      if (s === "c") {
        p.removeAttribute("role");
        p.setAttribute("aria-label", say(fan.dataset.open, n));
      } else {
        p.setAttribute("role", "button");
        p.setAttribute("aria-label", say(fan.dataset.front, n));
      }
      var cap = p.querySelector(".cap");
      if (cap) p.setAttribute("aria-label", cap.textContent.trim() + ". " + p.getAttribute("aria-label"));
    });
  }

  ph.forEach(function (p, i) {
    p.addEventListener("click", function (e) {
      if (swiped) { e.preventDefault(); swiped = false; return; }
      if (i !== front) { e.preventDefault(); set(i); p.focus(); }
    });
    p.addEventListener("keydown", function (e) {
      if (e.key === " " && i !== front) { e.preventDefault(); set(i); }
    });
  });
  fan.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      set(front + (e.key === "ArrowRight" ? 1 : 2));
      ph[front].focus();
    }
  });
  fan.addEventListener("pointerdown", function (e) { x0 = e.clientX; swiped = false; });
  fan.addEventListener("pointerup", function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 40) { swiped = true; set(front + (dx < 0 ? 1 : 2)); }
  });
  set(0);
  }
})();
