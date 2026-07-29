// Root ESLint config. App and package configs extend or replace this.
// The structural bans (no native dialogs, no dangerouslySetInnerHTML,
// no platform imports in @anneal/domain) are ALSO enforced by the standalone
// scripts in /scripts so they hold even if a config is edited.
import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/dist-rn/**",
      "**/.next/**",
      "**/.open-next/**",
      "**/.turbo/**",
      "**/coverage/**",
      "apps/web/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "no-alert": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  {
    // PRD AR-02 — the domain package touches nothing platform-specific.
    files: ["packages/domain/**/*.ts"],
    rules: {
      "no-restricted-globals": [
        "error",
        "window",
        "document",
        "process",
        "Buffer",
        "__dirname",
        "__filename",
        "fetch",
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["fs", "node:*", "path", "crypto", "http", "https"],
              message: "PRD AR-02: @anneal/domain must not import Node built-ins.",
            },
            {
              group: ["react", "react-dom", "next/*"],
              message: "PRD AR-02: @anneal/domain must not import a framework.",
            },
          ],
        },
      ],
    },
  },
);
