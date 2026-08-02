/**
 * Single source of truth for product identity.
 * Change these values and the whole site follows — nothing is hard-coded elsewhere.
 */

// TODO(anneal-rebrand): tagline/description/metaDescription/price below are
// still Deckle's flashcard-and-MCP product copy, copied verbatim during the
// Deckle-foundation port. They describe Deckle's product, not Anneal's
// (habits + tasks + study retention + partnerships — see PRD_Anneal.md).
// Needs a real content pass before this ships; do not treat as accurate.
export const BRAND = {
  /** Lowercase wordmark, as rendered in the nav and hero. */
  name: "anneal",
  /** Title-case, for prose and metadata. */
  nameTitle: "Anneal",
  domain: "anneal.app",
  supportEmail: "support@anneal.app",
  /** Where the MCP connector lives. */
  mcpUrl: "https://anneal.app/api/mcp",

  tagline: "Flashcards, but your AI",
  taglineAccent: "makes them while you read.",

  description:
    "Connect deckle's MCP to Claude, ChatGPT, or any MCP client and turn your notes into flashcards you actually review.",

  metaDescription:
    "Turn what you read into flashcards. Connect deckle to any MCP client, then review with FSRS spaced repetition.",

  price: {
    inr: "₹149",
    usd: "$14.99",
    label: "LIFETIME",
    cadence: "one-time",
  },
} as const;
