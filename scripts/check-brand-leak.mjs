#!/usr/bin/env node
/**
 * The source product's name must not appear in anything Anneal ships.
 *
 * `apps/web` was adopted wholesale from a working product (CLAUDE.md, "The
 * foundation"). The code is Anneal's now; the previous owner's name is not, and
 * it was still in the served DOM — `aria-label="recall - home"` — the logo
 * title, the storage keys, an asset filename and the docs copy.
 *
 * SCOPE, and why it is drawn here:
 *
 *   SCANNED   apps/, packages/, scripts/ and the repository-root files — file
 *             CONTENTS and file NAMES. Everything that ships, builds, or is
 *             served.
 *   EXEMPT    docs/ — the roadmap, the prompts and the archived design drafts
 *             are specification and history. They name the source product
 *             deliberately, and a guard that forced them to lie about where
 *             this code came from would be a worse outcome than the leak.
 *
 * The `recall` patterns are deliberately narrow. "Active recall" and "recall
 * probability" are the spaced-repetition domain's own vocabulary and must stay
 * usable; only the brand-identifier forms are forbidden.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, sep } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const SCAN_ROOTS = ["apps", "packages", "scripts"];
const SKIP_DIR = new Set([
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
]);

/** Binary assets are checked by name only. */
const TEXT_EXT =
  /\.(ts|tsx|js|jsx|mjs|cjs|json|css|scss|html|svg|md|txt|yml|yaml|toml|jsonc|webmanifest)$/i;

const PATTERNS = [
  { re: /deckle/i, why: "the source product's name" },
  {
    re: /["'`]recall-[a-z]/i,
    why: "a storage key still carrying the source product's name",
  },
  {
    re: /recall\s*[-–—]\s*home/i,
    why: "the source product's name in an accessible label",
  },
];

/**
 * The one permitted escape hatch, and it is deliberately ugly to type.
 * A line carrying this marker (or the line directly after it) is skipped.
 */
const ALLOW_MARK = "brand-leak-allow: legacy-key-migration";

const EXEMPT_FILES = new Set([
  /* This file necessarily contains the patterns it forbids. */
  join("scripts", "check-brand-leak.mjs"),
  /*
   * A pre-adoption design brief that treats the source product as an external
   * "reference model" to be beaten. That premise was withdrawn on 2026-08-02 —
   * the source product IS the foundation now — so the document is stale rather
   * than wrong-to-mention, and it is the owner's to retire or rewrite. Reported,
   * not edited.
   */
  "DESIGN_AUDIT_PROMPT.md",
]);

const hits = [];

const check = (full) => {
  const rel = relative(root, full);
  if (EXEMPT_FILES.has(rel)) return;

  for (const { re, why } of PATTERNS) {
    if (re.test(full.split(sep).pop() ?? "")) {
      hits.push(`${rel}  FILENAME contains ${why}`);
      break;
    }
  }

  if (!TEXT_EXT.test(full)) return;
  const lines = readFileSync(full, "utf8").split("\n");
  lines.forEach((line, i) => {
    // A migration away from the old storage keys has to name them to remove
    // them. That is the ONLY legitimate reason for the name to survive, so it
    // must be marked in place — and the marker is greppable, so the shim and
    // its exemption get deleted together.
    if (line.includes(ALLOW_MARK) || (lines[i - 1] ?? "").includes(ALLOW_MARK)) return;
    for (const { re, why } of PATTERNS) {
      if (re.test(line)) {
        hits.push(`${rel}:${i + 1}  ${why}\n          ${line.trim().slice(0, 120)}`);
        break;
      }
    }
  });
};

const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIR.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else check(full);
  }
};

for (const dir of SCAN_ROOTS) {
  const full = join(root, dir);
  try {
    if (statSync(full).isDirectory()) walk(full);
  } catch {
    /* an absent scan root is not a failure — the tree is allowed to grow */
  }
}

/* Repository-root files, but not the directories beneath it. */
for (const entry of readdirSync(root)) {
  const full = join(root, entry);
  if (SKIP_DIR.has(entry)) continue;
  try {
    if (!statSync(full).isDirectory()) check(full);
  } catch {
    /* a dangling entry is not a leak */
  }
}

if (hits.length) {
  console.error("FAIL  the source product's name is still present:");
  for (const h of hits) console.error("      " + h);
  process.exit(1);
}
console.log("OK    no source-product brand leak in apps/, packages/, scripts/ or the root");
