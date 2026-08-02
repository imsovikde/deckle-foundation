import type { Card, Db, Deck, Folder } from "./store";

/** Cards are authored as front/back pairs; scheduling fields are filled in below. */
type Seed = {
  id: string;
  title: string;
  icon: string;
  color: string;
  texture: string;
  folderId: string;
  cards: [front: string, back: string, dueInDays?: number][];
};

const FOLDERS: Folder[] = [
  {
    id: "f-space",
    name: "Astronomy",
    icon: "satellite",
    color: "cobalt",
    texture: "grid-blocks",
    parentId: null,
    createdAt: 0,
  },
  {
    id: "f-spanish",
    name: "Spanish",
    icon: "guitar",
    color: "rose",
    texture: "halftone-dots",
    parentId: null,
    createdAt: 0,
  },
  {
    id: "f-kitchen",
    name: "Kitchen craft",
    icon: "pizza",
    color: "burnt-orange",
    texture: "fluid-grid",
    parentId: null,
    createdAt: 0,
  },
  {
    id: "f-systems",
    name: "System design",
    icon: "bot",
    color: "ink",
    texture: "noise-lines",
    parentId: null,
    createdAt: 0,
  },
  {
    id: "f-greek",
    name: "Greek myth",
    icon: "bank",
    color: "plum",
    texture: "waveform-bars",
    parentId: null,
    createdAt: 0,
  },
];

const DECKS: Seed[] = [
  {
    id: "d-planets",
    title: "The solar system",
    icon: "satellite",
    color: "cobalt",
    texture: "grid-blocks",
    folderId: "f-space",
    cards: [
      ["Which planet has the shortest day?", "Jupiter — it spins once in about 10 hours."],
      [
        "What is a light-year a measure of?",
        "Distance — how far light travels in one year, about 9.46 trillion km.",
      ],
      [
        "Why does Venus run hotter than Mercury?",
        "A thick CO₂ atmosphere traps heat, despite Venus being further from the Sun.",
        2,
      ],
      [
        "What holds the asteroid belt in place?",
        "Jupiter's gravity, which keeps the debris from ever forming a planet.",
        4,
      ],
      [
        "What is the heliopause?",
        "The boundary where the Sun's solar wind gives way to interstellar space.",
        7,
      ],
    ],
  },
  {
    id: "d-stars",
    title: "Stars & their ends",
    icon: "star",
    color: "plum",
    texture: "waveform-bars",
    folderId: "f-space",
    cards: [
      ["What powers a main-sequence star?", "Hydrogen fusing into helium in the core."],
      [
        "What is left after a supernova?",
        "A neutron star, or a black hole if the core is massive enough.",
        3,
      ],
      [
        "What is a red giant?",
        "A star that has exhausted core hydrogen and swollen as it burns a shell around the core.",
        5,
      ],
      [
        "Why are heavy elements called stardust?",
        "Everything heavier than iron was forged in supernovae and merging neutron stars.",
        9,
      ],
    ],
  },
  {
    id: "d-es-phrases",
    title: "Everyday phrases",
    icon: "note",
    color: "rose",
    texture: "halftone-dots",
    folderId: "f-spanish",
    cards: [
      ["“Good morning”", "Buenos días."],
      ["“Thank you very much”", "Muchas gracias."],
      ["“How are you?” (informal)", "¿Cómo estás?", 2],
      ["“I don't understand”", "No entiendo.", 4],
      ["“Where is the bathroom?”", "¿Dónde está el baño?", 6],
      ["“My name is…”", "Me llamo…", 9],
    ],
  },
  {
    id: "d-es-verbs",
    title: "Essential verbs",
    icon: "pen",
    color: "mustard",
    texture: "fluid-grid",
    folderId: "f-spanish",
    cards: [
      ["The verb “to be” for permanent traits?", "Ser."],
      ["The verb “to be” for states and locations?", "Estar."],
      ["“to have”", "Tener.", 3],
      ["“to go”", "Ir.", 5],
      ["“to want”", "Querer.", 7],
    ],
  },
  {
    id: "d-technique",
    title: "Technique",
    icon: "pizza",
    color: "burnt-orange",
    texture: "fluid-grid",
    folderId: "f-kitchen",
    cards: [
      [
        "What is the Maillard reaction?",
        "Browning from amino acids and sugars reacting above roughly 140 °C — flavour, not just colour.",
      ],
      [
        "Why rest meat after cooking?",
        "Juices redistribute instead of running out the moment you cut it.",
      ],
      [
        "What does salting early do?",
        "Draws out moisture, then reabsorbs it as brine — seasoning throughout, not just the surface.",
        2,
      ],
      [
        "Why add pasta water to sauce?",
        "Its starch emulsifies the fat and water so the sauce clings.",
        5,
      ],
      [
        "What is a beurre monté?",
        "Butter emulsified into a little water, kept just warm so it never splits.",
        8,
      ],
    ],
  },
  {
    id: "d-scale",
    title: "Scaling & reliability",
    icon: "bot",
    color: "ink",
    texture: "noise-lines",
    folderId: "f-systems",
    cards: [
      [
        "Horizontal vs vertical scaling?",
        "Horizontal adds more machines; vertical adds more power to one machine.",
      ],
      [
        "Under a network partition, CAP forces a choice between which two?",
        "Consistency and availability.",
      ],
      [
        "What is idempotency, and why does it matter?",
        "The same effect whether applied once or many times — the basis of safe retries.",
        3,
      ],
      [
        "What does “eventual consistency” mean?",
        "Replicas may briefly disagree but converge once writes stop.",
        6,
      ],
      [
        "What is a single point of failure?",
        "A component whose failure takes the whole system down; you remove it with redundancy.",
        10,
      ],
    ],
  },
  {
    id: "d-myth",
    title: "Gods & mortals",
    icon: "bank",
    color: "plum",
    texture: "waveform-bars",
    folderId: "f-greek",
    cards: [
      ["Who guards the gates of the underworld?", "Cerberus, the three-headed hound."],
      [
        "What did Prometheus steal?",
        "Fire, which he gave to humanity — and was punished eternally for.",
        2,
      ],
      ["Whose face turned onlookers to stone?", "Medusa's.", 4],
      ["What was in Pandora's jar?", "Every ill of the world — and, at the bottom, hope.", 7],
      ["Why did Icarus fall?", "He flew too near the Sun and the wax in his wings melted.", 11],
    ],
  },
];

const DAY = 86_400_000;

/** Build the demo database fresh, dated relative to now. */
export function buildDemoDb(now = Date.now()): Db {
  const decks: Deck[] = DECKS.map((d) => ({
    id: d.id,
    title: d.title,
    icon: d.icon,
    color: d.color,
    texture: d.texture,
    folderId: d.folderId,
    createdAt: now,
  }));

  const cards: Card[] = DECKS.flatMap((deck) =>
    deck.cards.map(([front, back, dueInDays], i) => ({
      id: `${deck.id}-c${i + 1}`,
      deckId: deck.id,
      front,
      back,
      // No `dueInDays` means it is due right now.
      due: now + (dueInDays ?? 0) * DAY - (dueInDays ? 0 : 1000),
      stability: dueInDays ? dueInDays * 1.4 : 0,
      difficulty: dueInDays ? 5 : 0,
      reps: dueInDays ? 1 : 0,
      lapses: 0,
      lastReview: dueInDays ? now - DAY : null,
      state: (dueInDays ? 2 : 0) as Card["state"],
    })),
  );

  // A believable streak: active most of the last five weeks, with one gap.
  const activity: Record<string, number> = {};
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  for (let back = 0; back < 38; back++) {
    if (back === 6 || back === 17 || back === 18 || back === 29) continue;
    activity[iso(now - back * DAY)] = 3 + ((back * 7) % 13);
  }

  return {
    folders: FOLDERS.map((f) => ({ ...f, createdAt: now })),
    decks,
    cards,
    activity,
    version: 1,
  };
}
