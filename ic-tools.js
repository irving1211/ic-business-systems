/* ic-tools.js: free guide form, ported from site.js */
(function () {
  var g = document.querySelector("[data-guide-form]");
  if (!g) return;
  var D = g.dataset, P = new URLSearchParams(location.search), started = false, touched = false, busy = false;
  var track = function (e, p) { try { if (typeof window.plausible === "function") window.plausible(e, p ? { props: p } : undefined); } catch (x) {} };
  var f = function (n) { return g.querySelector('[name="' + n + '"]'); };
  var nm = f("name"), em = f("email"), ph = f("phone"), sendErr = g.querySelector(".send-error");
  var btn = g.querySelector('[type="submit"]'), lab = btn.querySelector("span") || btn, labText = lab.textContent;
  var done = document.querySelector("[data-guide-done]"), dl = document.querySelector("[data-guide-download]");
  g.noValidate = true;
  ["pointerdown", "keydown", "input"].forEach(function (t) { g.addEventListener(t, function (e) { if (e.isTrusted) touched = true; }, true); });
  g.addEventListener("focusin", function () { if (!started) { started = true; track("Guide Form Start", { magnet: D.magnet }); } });
  var setErr = function (i, msg) {
    var e = document.getElementById(i.id + "-err");
    e.textContent = msg; e.hidden = !msg;
    if (msg) { i.setAttribute("aria-invalid", "true"); i.setAttribute("aria-describedby", e.id); }
    else { i.removeAttribute("aria-invalid"); i.removeAttribute("aria-describedby"); }
  };
  [nm, em, ph].forEach(function (i) { i.addEventListener("input", function () { if (i.getAttribute("aria-invalid")) setErr(i, ""); }); });
  var phoneOk = function (v) {
    if (!/^[0-9 +().\-]+$/.test(v)) return false;
    var s = v.replace(/\D/g, ""), d = s.length;
    return d === 10 || (d === 11 && s[0] === "1") || (v[0] === "+" && d >= 8 && d <= 15);
  };
  var fail = function (msg) { busy = false; btn.disabled = false; lab.textContent = labText; sendErr.textContent = msg; sendErr.hidden = false; sendErr.focus(); };
  g.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (busy) return;
    sendErr.hidden = true;
    var name = nm.value.trim(), email = em.value.trim(), phone = ph.value.trim(), bad = [];
    if (!name) bad.push([nm, D.errName]);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) bad.push([em, D.errEmail]);
    if (!phoneOk(phone)) bad.push([ph, D.errPhone]);
    [nm, em, ph].forEach(function (i) { var h = bad.filter(function (b) { return b[0] === i; })[0]; setErr(i, h ? h[1] : ""); });
    if (bad.length) { bad[0][0].focus(); track("Guide Form Error"); return; }
    if (!touched) { fail(D.errSend); return; }
    var body = { name: name.slice(0, 200), email: email, phone: phone.slice(0, 50), magnet: D.magnet };
    var biz = f("business").value.trim(), site = f("website").value.trim(), angle = P.get("angle");
    if (biz) body.business = biz.slice(0, 200);
    if (site) body.website = site.slice(0, 300);
    if (["tradesman", "growth-studio", "niche"].indexOf(angle) > -1) body.angle = angle;
    ["utm_source", "utm_campaign"].forEach(function (k) { var v = (P.get(k) || "").trim().slice(0, 100); if (v) body[k] = v; });
    body.company_website_hp = f("company_website_hp").value;
    busy = true; btn.disabled = true; lab.textContent = D.sending;
    var init = { method: "POST", mode: "cors", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
    if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") init.signal = AbortSignal.timeout(15000);
    fetch(D.endpoint, init)
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (r) {
        if (r.s >= 200 && r.s < 300 && r.d && r.d.ok === true) {
          dl.setAttribute("href", dl.dataset.file); g.hidden = true; done.hidden = false; done.focus();
          track("Guide Signup", { magnet: D.magnet });
          return;
        }
        fail(r.s === 429 ? D.errBusy : D.errSend);
      })
      .catch(function () { fail(D.errSend); });
  });
})();
