#!/usr/bin/env node
/**
 * CLAUDE.md and AGENTS.md must be byte-identical.
 * Different agents read different filenames; they must not drift.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const a = readFileSync(join(root, "CLAUDE.md"), "utf8");
const b = readFileSync(join(root, "AGENTS.md"), "utf8");

if (a !== b) {
  console.error(
    "FAIL  CLAUDE.md and AGENTS.md have drifted.\n" +
      "      Edit CLAUDE.md, then run:  cp CLAUDE.md AGENTS.md",
  );
  process.exit(1);
}
console.log("OK    CLAUDE.md === AGENTS.md");
