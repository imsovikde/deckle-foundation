#!/usr/bin/env node
/**
 * PRD F-11 / TRD FE-18 — window.alert/confirm/prompt are prohibited
 * everywhere, and this must hold even if an ESLint config is edited.
 *
 * TRD FE-03 — `dangerouslySetInnerHTML` is banned with no exceptions, and
 * CLAUDE.md rule 8 says so is enforced in CI. It was not: nothing checked for
 * it anywhere. That matters for `P2-S-42` specifically — the reason
 * `@shadcn/chart` cannot be installed unmodified is that its `ChartStyle`
 * helper injects one, so a future upgrade of that package would quietly
 * reintroduce exactly the thing the rule forbids. Now it fails the build.
 *
 * A PROP ASSIGNMENT is what is banned, not the word: the string appears in
 * several comments explaining why it is banned, and flagging those would teach
 * people to delete the explanation.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP = new Set([
  "node_modules",
  ".git",
  ".next",
  ".open-next",
  ".turbo",
  "dist",
  "dist-rn",
  "coverage",
  ".wrangler",
  ".vercel",
  "scripts",
]);
const EXT = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const BAD = /(?:^|[^.\w])(?:window\s*\.\s*)?(alert|confirm|prompt)\s*\(/;
/** `dangerouslySetInnerHTML={` or `dangerouslySetInnerHTML:` — a real use. */
const UNSAFE_HTML = /dangerouslySetInnerHTML\s*[=:]/;

const hits = [];
(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (EXT.test(entry)) {
      readFileSync(full, "utf8")
        .split("\n")
        .forEach((line, i) => {
          const bare = line.trimStart();
          if (bare.startsWith("//") || bare.startsWith("*") || line.includes("eslint")) return;
          if (BAD.test(line) || UNSAFE_HTML.test(line)) {
            hits.push(`${relative(root, full)}:${i + 1}  ${line.trim()}`);
          }
        });
    }
  }
})(root);

if (hits.length) {
  console.error(
    "FAIL  Native dialogs (PRD F-11, TRD FE-18) and dangerouslySetInnerHTML (TRD FE-03) are prohibited:",
  );
  for (const h of hits) console.error("      " + h);
  process.exit(1);
}
console.log("OK    no native browser dialogs, no dangerouslySetInnerHTML");
