import next from "eslint-config-next";

export default [
  ...next,
  {
    rules: {
      // TRD FE-03 / FE-18 — structural, not stylistic. Do not downgrade.
      "react/no-danger": "error",
      "no-alert": "error",
      "no-restricted-globals": [
        "error",
        { name: "alert", message: "TRD FE-18: native browser dialogs are prohibited." },
        { name: "confirm", message: "TRD FE-18: native browser dialogs are prohibited." },
        { name: "prompt", message: "TRD FE-18: native browser dialogs are prohibited." },
      ],
      "no-restricted-properties": [
        "error",
        {
          object: "window",
          property: "alert",
          message: "TRD FE-18: native browser dialogs are prohibited.",
        },
        {
          object: "window",
          property: "confirm",
          message: "TRD FE-18: native browser dialogs are prohibited.",
        },
        {
          object: "window",
          property: "prompt",
          message: "TRD FE-18: native browser dialogs are prohibited.",
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: "TRD FE-03: dangerouslySetInnerHTML is banned with no exceptions.",
        },
      ],
    },
  },
  { ignores: [".next/**", ".open-next/**", "node_modules/**", "cloudflare-env.d.ts"] },
];
