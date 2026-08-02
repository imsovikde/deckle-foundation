#!/usr/bin/env node
/**
 * CLAUDE.md rule 14 — `packages/design` is the single source of truth for every
 * design value, and the web stylesheet is GENERATED from it.
 *
 * Three things are enforced here, and all three are failures, not warnings:
 *
 *   1. DRIFT. The generated stylesheets and the native target are re-emitted and
 *      byte-compared against what is committed. A hand edit to a generated file
 *      fails the build instead of silently diverging from the tokens.
 *   2. INLINE HEX. No colour literal may remain in `apps/web/src` TypeScript. A
 *      colour written in a component is a colour that cannot be themed, cannot
 *      be shared with Android, and cannot be audited.
 *   3. INLINE SPRING / DURATION LITERALS. Motion values come from
 *      `@anneal/design`. A spring tuned inline is a spring nobody else can find.
 *
 * Run with `--write` to regenerate (that is `pnpm design:emit`).
 *
 * This runs AFTER `build` in `pnpm verify` because it imports the package's
 * compiled emitters.
 */
import { readdirSync, readFileSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join, relative } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const write = process.argv.includes("--write");

const emitDist = join(root, "packages", "design", "dist", "emit", "index.js");
if (!existsSync(emitDist)) {
  console.error("FAIL  packages/design is not built — run `pnpm build` first.");
  console.error("      expected " + relative(root, emitDist));
  process.exit(1);
}
const { emitTokensCss, emitDoodlesCss, emitNativeTokens } = await import(
  pathToFileURL(emitDist).href
);

/* ------------------------------------------------------------------ */
/* 1. Drift                                                            */
/* ------------------------------------------------------------------ */

const doodleDir = join(root, "apps", "web", "public", "doodles");
const doodleSlugs = existsSync(doodleDir)
  ? readdirSync(doodleDir)
      .filter((f) => f.endsWith(".svg"))
      .map((f) => f.slice(0, -4))
      .sort()
  : [];

const artefacts = [
  { path: join(root, "apps", "web", "src", "app", "tokens.css"), body: emitTokensCss() },
  {
    path: join(root, "apps", "web", "src", "app", "doodles.css"),
    body: emitDoodlesCss(doodleSlugs),
  },
  { path: join(root, "packages", "design", "native", "tokens.ts"), body: emitNativeTokens() },
];

const failures = [];

for (const { path, body } of artefacts) {
  if (write) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, body, "utf8");
    console.log("wrote " + relative(root, path));
    continue;
  }
  if (!existsSync(path)) {
    failures.push(`missing generated file ${relative(root, path)} — run \`pnpm design:emit\``);
    continue;
  }
  if (readFileSync(path, "utf8") !== body) {
    failures.push(
      `${relative(root, path)} does not match the emitter — it was hand-edited, or the tokens ` +
        "changed without re-emitting. Run `pnpm design:emit`.",
    );
  }
}

/* The generated stylesheets are only real if the app actually imports them. */
const globals = join(root, "apps", "web", "src", "app", "globals.css");
if (existsSync(globals)) {
  const css = readFileSync(globals, "utf8");
  for (const name of ["tokens.css", "doodles.css"]) {
    if (!css.includes(`@import "./${name}"`)) {
      failures.push(`apps/web/src/app/globals.css does not @import "./${name}"`);
    }
  }
}

/* ------------------------------------------------------------------ */
/* 2 + 3. No design literals left in the app                           */
/* ------------------------------------------------------------------ */

const SRC = join(root, "apps", "web", "src");

/** Files the rules cannot apply to, each with the reason it is exempt. */
const EXEMPT = new Map([
  [
    join("apps", "web", "src", "lib", "textures.ts"),
    "procedural texture generators — the ink colour is passed in, none are literals",
  ],
]);

const HEX = /#[0-9a-fA-F]{3,8}\b/;
const SPRING = /\b(?:stiffness|damping|visualDuration|bounce)\s*:/;
const TWEEN = /\bduration\s*:\s*[\d.]/;

/**
 * Properties that must never reach a `style` prop.
 *
 * TRD FE-01 mandates `style-src 'nonce-{random}'` — no `unsafe-inline` — which
 * blocks inline style ATTRIBUTES, including the ones React emits for a `style`
 * prop during SSR. A colour, a gradient or a mask delivered that way vanishes
 * the moment the CSP is real.
 *
 * Layout values that are genuinely measured at runtime (a computed height, a
 * pose transform) are NOT matched here: they cannot be expressed as a class, and
 * P1 A1 explicitly permits them. That carve-out is narrower than FE-01 read
 * literally, and it is recorded in the P1 report.
 */
const STYLE_COLOR_PROPS =
  /\b(?:color|backgroundColor|background|backgroundImage|borderColor|border(?:Top|Right|Bottom|Left)Color|fill|stroke|boxShadow|WebkitMaskImage|maskImage|WebkitMask|mask)\s*:/;

/** Every `style={{ ... }}` block in a file, with the line it starts on. */
const styleProps = (source) => {
  const out = [];
  const marker = "style={{";
  let from = 0;
  for (;;) {
    const start = source.indexOf(marker, from);
    if (start === -1) break;
    let depth = 0;
    let i = start + marker.length - 2; // sit on the first `{`
    let end = -1;
    for (; i < source.length; i++) {
      if (source[i] === "{") depth++;
      else if (source[i] === "}") {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end === -1) break;
    out.push({
      line: source.slice(0, start).split("\n").length,
      body: source.slice(start, end + 1),
    });
    from = end + 1;
  }
  return out;
};

const walk = (dir, out = []) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
};

if (existsSync(SRC)) {
  for (const file of walk(SRC)) {
    const rel = relative(root, file);
    if (EXEMPT.has(rel)) continue;
    const source = readFileSync(file, "utf8");

    for (const { line, body } of styleProps(source)) {
      const match = body.match(STYLE_COLOR_PROPS);
      if (match) {
        failures.push(
          `${rel}:${line}  \`${match[0].replace(/\s*:$/, "")}\` in a style prop — TRD FE-01 blocks ` +
            "inline style attributes; use a generated class from @anneal/design",
        );
      }
    }

    source.split("\n").forEach((line, i) => {
      // Strip line comments so prose about a colour is not a violation.
      const code = line.replace(/\/\/.*$/, "");
      if (!code.trim() || code.trimStart().startsWith("*")) return;
      const where = `${rel}:${i + 1}`;
      if (HEX.test(code)) failures.push(`${where}  inline hex — move it to @anneal/design`);
      if (SPRING.test(code))
        failures.push(`${where}  inline spring — use springs.* from @anneal/design`);
      if (TWEEN.test(code))
        failures.push(`${where}  inline duration — use durations.* from @anneal/design`);
    });
  }
}

/* ------------------------------------------------------------------ */

if (write) {
  console.log("OK    design tokens emitted");
  process.exit(0);
}

if (failures.length) {
  console.error("FAIL  design tokens (CLAUDE.md rule 14):");
  for (const f of failures) console.error("      " + f);
  process.exit(1);
}
console.log(
  `OK    design tokens in sync (${artefacts.length} generated artefacts, ${doodleSlugs.length} doodles) ` +
    "and no design literals in apps/web/src",
);
