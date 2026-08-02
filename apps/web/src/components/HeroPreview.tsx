"use client";

import { motion, useReducedMotion } from "motion/react";
import { durations, springs, stagger } from "@anneal/design";
import { cn } from "@/lib/utils";
import { IconGlyph, TextureCanvas, textureSeed } from "./primitives";
import { mixHex, resolveSwatch, resolveTextureIndex, swatchClass } from "@/lib/palette";
import { useViewport } from "@/lib/client-state";

/**
 * The framed product shot on the landing page.
 *
 * The original ships a screen recording; rather than fake one, this renders the
 * real card components — same palette, same live canvas textures — so the hero
 * always matches what the product actually looks like.
 */

const CARDS = [
  {
    id: "hero-a",
    title: "Astronomy",
    icon: "satellite",
    color: "cobalt",
    texture: "grid-blocks",
    meta: "2 decks · 5 due",
    x: -108,
    rotate: -7,
    z: 1,
  },
  {
    id: "hero-b",
    title: "Kitchen craft",
    icon: "pizza",
    color: "burnt-orange",
    texture: "fluid-grid",
    meta: "1 deck · 3 due",
    x: 0,
    rotate: 1,
    z: 3,
  },
  {
    id: "hero-c",
    title: "Greek myth",
    icon: "bank",
    color: "plum",
    texture: "waveform-bars",
    meta: "1 deck · 2 due",
    x: 108,
    rotate: 8,
    z: 2,
  },
];

export function HeroPreview() {
  const reduce = useReducedMotion() ?? false;
  const { vw } = useViewport();

  // The frame is `w-full max-w-2xl` inside 24px of page padding. Derive the card
  // size and fan spread from that width so the outer cards are never clipped —
  // the rotation inflates each card's footprint, hence the 1.18 allowance.
  const frameW = Math.min(vw - 48, 672);
  const cardW = Math.max(88, Math.min(152, frameW * 0.3));
  const cardH = cardW * (192 / 152);
  const maxSpread = (frameW / 2 - (cardW * 1.18) / 2) / 1;
  const spread = Math.max(0, Math.min(cardW * 0.71, maxSpread));
  const pad = Math.round(cardW * 0.086);

  return (
    <div
      className="hero-frame relative w-full overflow-hidden max-sm:h-[35svh] max-sm:max-h-[35svh]"
      aria-label="A library of textured flashcard decks"
      role="img"
    >
      <div className="sunset-aura sunset-aura-inset absolute inset-0">
        <i />
        <i />
        <i />
      </div>

      {/* Cards are pinned to the centre line rather than laid out by flow —
          absolutely-positioned siblings each get their own static position,
          which would otherwise smear them apart by a card width. */}
      <div className="absolute inset-0">
        {CARDS.map((c, i) => {
          const sw = resolveSwatch(c.id, c.color);
          const tex = resolveTextureIndex(c.id, c.texture);
          const ink = mixHex(sw.bg, sw.fg);
          const x = Math.sign(c.x) * spread - cardW / 2;
          return (
            <motion.div
              key={c.id}
              className={cn(
                "grain swatch-surface swatch-ink absolute overflow-hidden rounded-xl border shadow-lg shadow-black/10",
                swatchClass(c.id, c.color),
              )}
              // Measured from the live viewport — permitted inline (P1, A1).
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                marginTop: -cardH / 2,
                width: cardW,
                height: cardH,
                padding: pad,
                zIndex: c.z,
              }}
              initial={reduce ? false : { opacity: 0, y: 26, rotate: c.rotate - 6, x }}
              animate={{ opacity: 1, y: 0, rotate: c.rotate, x }}
              transition={
                reduce
                  ? { duration: durations.none }
                  : { ...springs.hero, delay: 0.34 + stagger("hero", i) }
              }
            >
              <div className="aspect-card-art w-full overflow-hidden rounded-[5px]">
                <TextureCanvas textureIndex={tex} ink={ink} seed={textureSeed(c.id)} />
              </div>
              <h3
                className="flex items-center gap-1.5 font-serif leading-tight"
                style={{ marginTop: pad * 0.8, fontSize: Math.max(10, cardW * 0.086) }}
              >
                <IconGlyph value={c.icon} size={Math.max(11, cardW * 0.092)} />
                <span className="truncate">{c.title}</span>
              </h3>
              <p className="mt-0.5 opacity-70" style={{ fontSize: Math.max(8.5, cardW * 0.066) }}>
                {c.meta}
              </p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
