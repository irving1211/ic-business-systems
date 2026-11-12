/* IC Business Systems: before/after slider on the case study page. The range input moves the divider. */
(function () {
  "use strict";
  document.querySelectorAll(".pg-cmp").forEach(function (box) {
    var range = box.querySelector(".pg-range");
    if (!range) return;
    var used = false;
    range.addEventListener("input", function () {
      box.style.setProperty("--pos", range.value + "%");
      if (used) return;
      used = true;
      try {
        if (typeof window.plausible === "function") window.plausible("Compare Used", { props: { project: range.dataset.project } });
      } catch (e) { /* telemetry never breaks the page */ }
    });
  });
})();
