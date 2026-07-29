#!/usr/bin/env node
/**
 * PRD AR-02 / AR-04, TRD C-6 — @anneal/domain imports nothing
 * platform-specific and reads no ambient clock or randomness.
 * This is the check that keeps the React Native port possible.
 */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const domain = join(root, "packages", "domain", "src");
if (!existsSync(domain)) {
  console.log("OK    packages/domain/src absent — nothing to check");
  process.exit(0);
}

const FORBIDDEN_IMPORT =
  /\bfrom\s+["'](node:[^"']+|fs|path|crypto|http|https|os|child_process|react|react-dom|next(\/[^"']*)?)["']/;
const FORBIDDEN_GLOBAL =
  /(?:^|[^.\w])(window|document|localStorage|sessionStorage|indexedDB|process|Buffer|__dirname|__filename|fetch|XMLHttpRequest)\b/;
const AMBIENT = /(?:Date\.now\s*\(|new\s+Date\s*\(\s*\)|Math\.random\s*\()/;

const hits = [];
(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walk(full);
      continue;
    }
    if (!/\.tsx?$/.test(entry)) continue;
    readFileSync(full, "utf8")
      .split("\n")
      .forEach((line, i) => {
        const code = line.replace(/\/\/.*$/, "").replace(/\/\*.*?\*\//g, "");
        if (!code.trim() || code.trimStart().startsWith("*")) return;
        const where = `${relative(root, full)}:${i + 1}`;
        if (FORBIDDEN_IMPORT.test(code)) hits.push(`${where}  platform import  ${code.trim()}`);
        else if (FORBIDDEN_GLOBAL.test(code))
          hits.push(`${where}  platform global  ${code.trim()}`);
        else if (AMBIENT.test(code))
          hits.push(`${where}  ambient clock/random — inject it instead  ${code.trim()}`);
      });
  }
})(domain);

if (hits.length) {
  console.error("FAIL  @anneal/domain boundary violated (PRD AR-02 / AR-04):");
  for (const h of hits) console.error("      " + h);
  process.exit(1);
}
console.log("OK    @anneal/domain is platform-agnostic and deterministic");
