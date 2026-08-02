// Blocking theme-init script — applies the stored (or system) theme before first
// paint so there's no flash of the wrong theme. Loaded via next/script
// strategy="beforeInteractive" from src/app/layout.tsx rather than inlined with
// dangerouslySetInnerHTML, which TRD FE-03 bans with no exceptions.
//
// Keep in sync with THEME_KEY ("recall-theme") in src/components/providers.tsx.
(function () {
  try {
    var s = localStorage.getItem("recall-theme");
    var d = s ? s === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    if (d) document.documentElement.classList.add("dark");
  } catch (e) {}
})();
