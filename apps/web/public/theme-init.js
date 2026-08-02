// Blocking theme-init script — applies the stored (or system) theme before first
// paint so there's no flash of the wrong theme. Loaded via next/script
// strategy="beforeInteractive" from src/app/layout.tsx rather than inlined with
// dangerouslySetInnerHTML, which TRD FE-03 bans with no exceptions.
//
// Keep in sync with THEME_KEY ("anneal-theme") in src/components/providers.tsx,
// and with LEGACY_KEYS in src/lib/client-state.ts. This script runs before React
// does, so it adopts the previous owner's key itself rather than waiting to be
// told about it (PRD ZF-6 — renaming a key must not lose what it held).
(function () {
  try {
    var s = localStorage.getItem("anneal-theme");
    if (s === null) {
      // brand-leak-allow: legacy-key-migration
      var legacy = localStorage.getItem("recall-theme");
      if (legacy !== null) {
        localStorage.setItem("anneal-theme", legacy);
        // brand-leak-allow: legacy-key-migration
        localStorage.removeItem("recall-theme");
        s = legacy;
      }
    }
    var d = s ? s === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    if (d) document.documentElement.classList.add("dark");
  } catch (e) {}
})();
