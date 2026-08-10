#!/usr/bin/env node
// Asserts that every rule ID *defined* in PRD_Anneal.md and TRD_Anneal.md is
// assigned to exactly one slice in docs/roadmap.md, or listed as deferred.
//
// Rule IDs collide across documents (PRD T-01 is a task requirement; TRD T-01 is
// a threat; PRD AS-1 is an assumption; TRD AS-1 is an asset), so every ID is
// namespaced by its source document and must be cited as PRD:X-nn / TRD:X-nn.

import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCES = [
  ["PRD", join(root, "PRD_Anneal.md")],
  ["TRD", join(root, "TRD_Anneal.md")],
];
const ROADMAP = join(root, "docs", "roadmap.md");

// A definition is a markdown table row whose FIRST cell is nothing but the rule
// ID, optionally wrapped in ** or `. Inline mentions elsewhere are references.
// Three shapes: the P2 extension rules (P2-S-01, P2-C-10, P2-S-18b), hyphenated
// rules (H-01, AU-15, S-17a), and the PRD's unhyphenated goal / non-goal scope
// IDs (G0-G9, NG1-NG11) — NG2 and NG5 carry the two open conflicts, so they are
// tracked rather than silently excluded.
//
// P2 COMES FIRST IN THE ALTERNATION AND MUST STAY THERE. `[A-Z]{1,3}` cannot
// match `P2` (it contains a digit), so before this prefix existed every
// `P2-S-*` rule was invisible to this gate: not defined, not citable, and
// therefore not enforced by `pnpm verify` at all. That gap was recorded in
// docs/roadmap.md under S8 and is closed here, before anything was built
// against those rules.
const ID = "P2-[SC]-[0-9]{1,3}[a-z]?|[A-Z]{1,3}-[0-9]{1,3}[a-z]?|NG[0-9]{1,2}|G[0-9]";
const DEF_ROW = new RegExp(`^\\|\\s*(?:\\*\\*|\`)*\\s*(${ID})\\s*(?:\\*\\*|\`)*\\s*\\|`);
// A citation is PRD:H-01, or a compact inclusive range PRD:H-01..H-15 which
// expands to every DEFINED id sharing that prefix inside the bounds. Ranges keep
// the roadmap readable without weakening the check — an unmatched range fails.
const CITE = new RegExp(`\\b(PRD|TRD):(${ID})(?:\\.\\.(${ID}))?`, "g");

function expand(doc, from, to, defs) {
  if (!to) return [`${doc}:${from}`];
  // The prefix is everything before the FINAL hyphen, so `P2-S-01` ranges on
  // `P2-S` exactly as `H-01` ranges on `H`.
  const parse = (s) => {
    const m = /^(P2-[SC]|[A-Z]{1,3})-([0-9]{1,3})([a-z]?)$/.exec(s);
    return m ? { pre: m[1], n: Number(m[2]) } : null;
  };
  const a = parse(from);
  const b = parse(to);
  if (!a || !b || a.pre !== b.pre) return [`${doc}:${from}`, `${doc}:${to}`];
  const out = [];
  for (const key of defs.keys()) {
    const m = new RegExp(`^${doc}:${a.pre}-([0-9]{1,3})[a-z]?$`).exec(key);
    if (m) {
      const n = Number(m[1]);
      if (n >= a.n && n <= b.n) out.push(key);
    }
  }
  return out;
}

function defined() {
  const out = new Map(); // "PRD:H-01" -> { doc, id, line }
  for (const [doc, path] of SOURCES) {
    if (!existsSync(path)) {
      console.error(`FAIL missing source document: ${path}`);
      process.exit(1);
    }
    const lines = readFileSync(path, "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      const m = DEF_ROW.exec(line);
      if (!m) return;
      const key = `${doc}:${m[1]}`;
      if (!out.has(key)) out.set(key, { doc, id: m[1], line: i + 1 });
    });
  }
  return out;
}

function cited(defs) {
  if (!existsSync(ROADMAP)) {
    console.error(`FAIL docs/roadmap.md does not exist yet.`);
    process.exit(1);
  }
  const text = readFileSync(ROADMAP, "utf8");
  const slices = new Map(); // "PRD:H-01" -> [sliceName, ...]
  const deferred = new Set();

  let current = null;
  let inDeferred = false;
  let inRules = false;

  for (const line of text.split(/\r?\n/)) {
    const heading = /^#{2,4}\s+(.*)$/.exec(line);
    if (heading) {
      const title = heading[1].trim();
      inDeferred = /^deferred\b/i.test(title);
      current = inDeferred ? null : title;
      inRules = false;
      continue;
    }
    // Inside a slice, ONLY the `**Rules:**` block assigns. Narrative prose in
    // "Outcome" and "Done when" cites rule IDs freely without claiming ownership.
    // A Rules block may wrap over several lines; it ends at the next bold field.
    if (/^\*\*Rules:\*\*/.test(line)) inRules = true;
    else if (/^\*\*[A-Z]/.test(line)) inRules = false;
    if (!inDeferred && !inRules) continue;

    for (const m of line.matchAll(CITE)) {
      for (const key of expand(m[1], m[2], m[3], defs)) {
        if (inDeferred) {
          deferred.add(key);
        } else if (current) {
          if (!slices.has(key)) slices.set(key, []);
          if (!slices.get(key).includes(current)) slices.get(key).push(current);
        }
      }
    }
  }
  return { slices, deferred };
}

const defs = defined();
const { slices, deferred } = cited(defs);

const unassigned = [];
const duplicated = [];
const unknown = [];

for (const [key, meta] of defs) {
  const where = slices.get(key);
  if (deferred.has(key)) {
    if (where) duplicated.push(`${key} is both deferred and assigned to ${where.join(", ")}`);
    continue;
  }
  if (!where) {
    unassigned.push(`${key} (defined ${meta.doc}_Anneal.md:${meta.line})`);
  } else if (where.length > 1) {
    duplicated.push(`${key} assigned to ${where.length} slices: ${where.join(" | ")}`);
  }
}
for (const key of [...slices.keys(), ...deferred]) {
  if (!defs.has(key)) unknown.push(key);
}

const assigned = defs.size - unassigned.length - deferred.size;
console.log(`rule IDs defined      : ${defs.size}`);
console.log(`  assigned to a slice : ${assigned}`);
console.log(`  deferred (explicit) : ${deferred.size}`);
console.log(`  unassigned          : ${unassigned.length}`);
console.log(`  duplicated          : ${duplicated.length}`);
console.log(`  cited but undefined : ${unknown.length}`);

const fail = unassigned.length || duplicated.length || unknown.length;
if (fail) {
  if (unassigned.length) {
    console.error(`\nUNASSIGNED — every defined rule must land in exactly one slice:`);
    for (const u of unassigned) console.error(`  ${u}`);
  }
  if (duplicated.length) {
    console.error(`\nDUPLICATED:`);
    for (const d of duplicated) console.error(`  ${d}`);
  }
  if (unknown.length) {
    console.error(`\nCITED BUT NOT DEFINED — typo or stale reference:`);
    for (const u of unknown) console.error(`  ${u}`);
  }
  process.exit(1);
}
console.log(`\nOK every defined rule ID is assigned to exactly one slice or explicitly deferred`);
