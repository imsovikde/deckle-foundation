/**
 * Single source of truth for product identity.
 * Change these values and the whole site follows — nothing is hard-coded elsewhere.
 *
 * The copy below describes what Anneal DOES TODAY, not what the roadmap says it
 * will do. The previous owner's flashcard-and-MCP marketing was removed with the
 * rest of their identity (P1, A5); it described a product this one is not.
 *
 * As slices land — habits at S6, tasks, partnerships — this copy is what has to
 * change with them. Copy that promises a feature the build does not have is a
 * defect, not a placeholder.
 */
export const BRAND = {
  /** Lowercase wordmark, as rendered in the nav and hero. */
  name: "anneal",
  /** Title-case, for prose and metadata. */
  nameTitle: "Anneal",
  domain: "anneal.app",
  supportEmail: "support@anneal.app",

  tagline: "Everything you're keeping up with,",
  taglineAccent: "in one place you'll actually open.",

  description:
    "Anneal is a zero-friction personal operating system for the things you repeat: habits, tasks, and what you're trying to remember. One account, one log, one set of charts.",

  metaDescription:
    "A zero-friction personal operating system for habits, tasks and study retention. Everything you repeat, in one place.",
} as const;
