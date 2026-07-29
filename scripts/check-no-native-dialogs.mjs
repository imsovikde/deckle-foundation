#!/usr/bin/env node
/**
 * PRD F-11 / TRD FE-18 — window.alert/confirm/prompt are prohibited
 * everywhere, and this must hold even if an ESLint config is edited.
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
          if (BAD.test(line) && !line.trimStart().startsWith("//") && !line.includes("eslint")) {
            hits.push(`${relative(root, full)}:${i + 1}  ${line.trim()}`);
          }
        });
    }
  }
})(root);

if (hits.length) {
  console.error("FAIL  Native browser dialogs are prohibited (PRD F-11, TRD FE-18):");
  for (const h of hits) console.error("      " + h);
  process.exit(1);
}
console.log("OK    no native browser dialogs");
