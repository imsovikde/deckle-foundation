/**
 * Board presets — `P2-S-02`, `P2-S-05`, `docs/P2.md` §3.
 *
 * THIS FILE IS DATA. Adding a board is appending one entry to `BOARD_PRESETS`;
 * no function below branches on a board's identity, and nothing anywhere else in
 * the product does either. That is the whole of `P2-S-05` — "presets are data,
 * so adding a board is never a code release" — expressed the only way a
 * typed language can express it: a generic reader over a declarative table.
 *
 * A BOARD SEEDS, IT NEVER CONSTRAINS (`P2-S-02`). Everything here becomes an
 * ORDINARY subject and ORDINARY nodes the moment it is applied — renameable,
 * reorderable, deletable, extendable, indistinguishable afterwards from
 * something the student typed themselves. Nothing is locked because a board
 * "says so", and no code may ever ask which board a node came from, because the
 * answer is not recorded. Curricula change every year, schools deviate, and a
 * state-board student working from an NCERT textbook is a normal case rather
 * than an error — a preset that is slightly out of date is one edit for the
 * student, which is exactly the cost this design chooses to pay.
 *
 * SHAPE, NOT JUST CONTENT (`docs/P2.md` §2.4). CBSE is five subjects assessed
 * 80 + 20. Cambridge is subject-by-subject with loose combinations. IB Diploma
 * is six groups PLUS a compulsory assessed core — TOK, the Extended Essay and
 * CAS — which is not a subject and is not optional. A model that could hold only
 * CBSE's shape could not hold any of the other three, which is why the preset
 * carries nothing but a node tree: `P2-S-06`'s recursion is what makes all four
 * expressible without a single conditional.
 *
 * PURITY (AR-02 / AR-04). Data and pure readers only. No clock, no randomness,
 * no I/O.
 */

/**
 * A label on a node, never a rung (`P2-S-06`). It drives the default icon and
 * the wording of an "add another" affordance, and nothing structural.
 */
export const NODE_KINDS = ["book", "unit", "chapter", "section", "topic"] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

export type PresetNode = {
  readonly name: string;
  readonly kind: NodeKind;
  /** Marks or weightage where the board publishes it (`P2-S-15`). */
  readonly marks?: number;
  readonly children?: readonly PresetNode[];
};

export type PresetSubject = {
  readonly name: string;
  /** A doodle slug. Falls back to the generic note icon when absent. */
  readonly icon?: string;
  readonly nodes: readonly PresetNode[];
};

/** A grade, class, stream or diploma level within a board. */
export type PresetProgramme = {
  readonly id: string;
  readonly label: string;
  /** Shown under the label — the assessment shape, where it is worth saying. */
  readonly note?: string;
  readonly subjects: readonly PresetSubject[];
};

export type BoardPreset = {
  readonly id: string;
  readonly name: string;
  readonly region?: string;
  readonly note?: string;
  readonly programmes: readonly PresetProgramme[];
};

/* ------------------------------------------------------------------ */
/* The compact constructors the table below is written in              */
/* ------------------------------------------------------------------ */

const chapters = (...names: readonly string[]): PresetNode[] =>
  names.map((name) => ({ name, kind: "chapter" as const }));

const units = (...names: readonly string[]): PresetNode[] =>
  names.map((name) => ({ name, kind: "unit" as const }));

const book = (name: string, children: readonly PresetNode[]): PresetNode => ({
  name,
  kind: "book",
  children,
});

const subject = (name: string, icon: string, nodes: readonly PresetNode[]): PresetSubject => ({
  name,
  icon,
  nodes,
});

/* ------------------------------------------------------------------ */
/* CBSE — the priority board (`P2-S-05`), Classes 9 to 12              */
/* ------------------------------------------------------------------ */

const cbseEnglish9 = subject("English", "file-text", [
  book(
    "Beehive",
    chapters(
      "The Fun They Had",
      "The Sound of Music",
      "The Little Girl",
      "A Truly Beautiful Mind",
      "The Snake and the Mirror",
      "My Childhood",
      "Reach for the Top",
      "Kathmandu",
      "If I Were You",
    ),
  ),
  book(
    "Moments",
    chapters(
      "The Lost Child",
      "The Adventures of Toto",
      "Iswaran the Storyteller",
      "In the Kingdom of Fools",
      "The Happy Prince",
      "Weathering the Storm in Ersama",
      "The Last Leaf",
      "A House Is Not a Home",
      "The Beggar",
    ),
  ),
  book("Grammar and Writing", units("Tenses", "Modals", "Subject-Verb Concord", "Reported Speech")),
]);

const cbseScience9 = subject(
  "Science",
  "flask",
  chapters(
    "Matter in Our Surroundings",
    "Is Matter Around Us Pure",
    "Atoms and Molecules",
    "Structure of the Atom",
    "The Fundamental Unit of Life",
    "Tissues",
    "Motion",
    "Force and Laws of Motion",
    "Gravitation",
    "Work and Energy",
    "Sound",
    "Improvement in Food Resources",
  ),
);

const cbseMaths9 = subject(
  "Mathematics",
  "calculator",
  chapters(
    "Number Systems",
    "Polynomials",
    "Coordinate Geometry",
    "Linear Equations in Two Variables",
    "Introduction to Euclid's Geometry",
    "Lines and Angles",
    "Triangles",
    "Quadrilaterals",
    "Circles",
    "Heron's Formula",
    "Surface Areas and Volumes",
    "Statistics",
  ),
);

const cbseSocial9 = subject("Social Science", "globe", [
  book(
    "India and the Contemporary World – I",
    chapters(
      "The French Revolution",
      "Socialism in Europe and the Russian Revolution",
      "Nazism and the Rise of Hitler",
      "Forest Society and Colonialism",
      "Pastoralists in the Modern World",
    ),
  ),
  book(
    "Contemporary India – I",
    chapters(
      "India – Size and Location",
      "Physical Features of India",
      "Drainage",
      "Climate",
      "Natural Vegetation and Wildlife",
      "Population",
    ),
  ),
  book(
    "Democratic Politics – I",
    chapters(
      "What is Democracy? Why Democracy?",
      "Constitutional Design",
      "Electoral Politics",
      "Working of Institutions",
      "Democratic Rights",
    ),
  ),
  book(
    "Economics",
    chapters(
      "The Story of Village Palampur",
      "People as Resource",
      "Poverty as a Challenge",
      "Food Security in India",
    ),
  ),
]);

const cbseHindi = (kshitij: string, kritika: string) =>
  subject("Hindi", "file-text", [
    book(kshitij, units("गद्य खंड", "काव्य खंड")),
    book(kritika, units("गद्य खंड")),
    book("व्याकरण", units("शब्द और पद", "समास", "मुहावरे", "अलंकार")),
  ]);

const cbseScience10 = subject(
  "Science",
  "flask",
  chapters(
    "Chemical Reactions and Equations",
    "Acids, Bases and Salts",
    "Metals and Non-metals",
    "Carbon and its Compounds",
    "Life Processes",
    "Control and Coordination",
    "How do Organisms Reproduce?",
    "Heredity",
    "Light – Reflection and Refraction",
    "The Human Eye and the Colourful World",
    "Electricity",
    "Magnetic Effects of Electric Current",
    "Our Environment",
  ),
);

const cbseMaths10 = subject(
  "Mathematics",
  "calculator",
  chapters(
    "Real Numbers",
    "Polynomials",
    "Pair of Linear Equations in Two Variables",
    "Quadratic Equations",
    "Arithmetic Progressions",
    "Triangles",
    "Coordinate Geometry",
    "Introduction to Trigonometry",
    "Some Applications of Trigonometry",
    "Circles",
    "Areas Related to Circles",
    "Surface Areas and Volumes",
    "Statistics",
    "Probability",
  ),
);

const cbseSocial10 = subject("Social Science", "globe", [
  book(
    "India and the Contemporary World – II",
    chapters(
      "The Rise of Nationalism in Europe",
      "Nationalism in India",
      "The Making of a Global World",
      "The Age of Industrialisation",
      "Print Culture and the Modern World",
    ),
  ),
  book(
    "Contemporary India – II",
    chapters(
      "Resources and Development",
      "Forest and Wildlife Resources",
      "Water Resources",
      "Agriculture",
      "Minerals and Energy Resources",
      "Manufacturing Industries",
      "Lifelines of National Economy",
    ),
  ),
  book(
    "Democratic Politics – II",
    chapters(
      "Power Sharing",
      "Federalism",
      "Gender, Religion and Caste",
      "Political Parties",
      "Outcomes of Democracy",
    ),
  ),
  book(
    "Understanding Economic Development",
    chapters(
      "Development",
      "Sectors of the Indian Economy",
      "Money and Credit",
      "Globalisation and the Indian Economy",
      "Consumer Rights",
    ),
  ),
]);

const cbseEnglish10 = subject("English", "file-text", [
  book(
    "First Flight",
    chapters(
      "A Letter to God",
      "Nelson Mandela: Long Walk to Freedom",
      "Two Stories about Flying",
      "From the Diary of Anne Frank",
      "Glimpses of India",
      "Mijbil the Otter",
      "Madam Rides the Bus",
      "The Sermon at Benares",
      "The Proposal",
    ),
  ),
  book(
    "Footprints without Feet",
    chapters(
      "A Triumph of Surgery",
      "The Thief's Story",
      "The Midnight Visitor",
      "A Question of Trust",
      "Footprints without Feet",
      "The Making of a Scientist",
      "The Necklace",
      "Bholi",
      "The Book That Saved the Earth",
    ),
  ),
  book("Grammar and Writing", units("Tenses", "Modals", "Determiners", "Reported Speech")),
]);

const cbsePhysics11 = subject(
  "Physics",
  "zap",
  chapters(
    "Units and Measurements",
    "Motion in a Straight Line",
    "Motion in a Plane",
    "Laws of Motion",
    "Work, Energy and Power",
    "System of Particles and Rotational Motion",
    "Gravitation",
    "Mechanical Properties of Solids",
    "Mechanical Properties of Fluids",
    "Thermal Properties of Matter",
    "Thermodynamics",
    "Kinetic Theory",
    "Oscillations",
    "Waves",
  ),
);

const cbseChemistry11 = subject(
  "Chemistry",
  "flask",
  chapters(
    "Some Basic Concepts of Chemistry",
    "Structure of Atom",
    "Classification of Elements and Periodicity in Properties",
    "Chemical Bonding and Molecular Structure",
    "Thermodynamics",
    "Equilibrium",
    "Redox Reactions",
    "Organic Chemistry – Some Basic Principles and Techniques",
    "Hydrocarbons",
  ),
);

const cbseBiology11 = subject(
  "Biology",
  "tree",
  chapters(
    "The Living World",
    "Biological Classification",
    "Plant Kingdom",
    "Animal Kingdom",
    "Morphology of Flowering Plants",
    "Anatomy of Flowering Plants",
    "Structural Organisation in Animals",
    "Cell: The Unit of Life",
    "Biomolecules",
    "Cell Cycle and Cell Division",
    "Photosynthesis in Higher Plants",
    "Respiration in Plants",
    "Plant Growth and Development",
    "Breathing and Exchange of Gases",
    "Body Fluids and Circulation",
    "Excretory Products and their Elimination",
    "Locomotion and Movement",
    "Neural Control and Coordination",
    "Chemical Coordination and Integration",
  ),
);

const cbseMaths11 = subject(
  "Mathematics",
  "calculator",
  chapters(
    "Sets",
    "Relations and Functions",
    "Trigonometric Functions",
    "Complex Numbers and Quadratic Equations",
    "Linear Inequalities",
    "Permutations and Combinations",
    "Binomial Theorem",
    "Sequences and Series",
    "Straight Lines",
    "Conic Sections",
    "Introduction to Three Dimensional Geometry",
    "Limits and Derivatives",
    "Statistics",
    "Probability",
  ),
);

const cbsePhysics12 = subject(
  "Physics",
  "zap",
  chapters(
    "Electric Charges and Fields",
    "Electrostatic Potential and Capacitance",
    "Current Electricity",
    "Moving Charges and Magnetism",
    "Magnetism and Matter",
    "Electromagnetic Induction",
    "Alternating Current",
    "Electromagnetic Waves",
    "Ray Optics and Optical Instruments",
    "Wave Optics",
    "Dual Nature of Radiation and Matter",
    "Atoms",
    "Nuclei",
    "Semiconductor Electronics",
  ),
);

const cbseChemistry12 = subject(
  "Chemistry",
  "flask",
  chapters(
    "Solutions",
    "Electrochemistry",
    "Chemical Kinetics",
    "The d- and f-Block Elements",
    "Coordination Compounds",
    "Haloalkanes and Haloarenes",
    "Alcohols, Phenols and Ethers",
    "Aldehydes, Ketones and Carboxylic Acids",
    "Amines",
    "Biomolecules",
  ),
);

const cbseBiology12 = subject(
  "Biology",
  "tree",
  chapters(
    "Sexual Reproduction in Flowering Plants",
    "Human Reproduction",
    "Reproductive Health",
    "Principles of Inheritance and Variation",
    "Molecular Basis of Inheritance",
    "Evolution",
    "Human Health and Disease",
    "Microbes in Human Welfare",
    "Biotechnology: Principles and Processes",
    "Biotechnology and its Applications",
    "Organisms and Populations",
    "Ecosystem",
    "Biodiversity and Conservation",
  ),
);

const cbseMaths12 = subject(
  "Mathematics",
  "calculator",
  chapters(
    "Relations and Functions",
    "Inverse Trigonometric Functions",
    "Matrices",
    "Determinants",
    "Continuity and Differentiability",
    "Application of Derivatives",
    "Integrals",
    "Application of Integrals",
    "Differential Equations",
    "Vector Algebra",
    "Three Dimensional Geometry",
    "Linear Programming",
    "Probability",
  ),
);

const cbseEnglishCore = (flamingo: readonly string[], vistas: readonly string[]) =>
  subject("English Core", "file-text", [
    book("Flamingo", chapters(...flamingo)),
    book("Vistas", chapters(...vistas)),
    book("Writing and Grammar", units("Notice and Advertisement", "Letters", "Article and Report")),
  ]);

const cbseAccountancy12 = subject("Accountancy", "bill", [
  book(
    "Partnership and Company Accounts",
    chapters(
      "Accounting for Partnership Firms – Fundamentals",
      "Change in Profit Sharing Ratio",
      "Admission of a Partner",
      "Retirement and Death of a Partner",
      "Dissolution of a Partnership Firm",
      "Accounting for Share Capital",
      "Issue and Redemption of Debentures",
    ),
  ),
  book(
    "Analysis of Financial Statements",
    chapters(
      "Financial Statements of a Company",
      "Analysis of Financial Statements",
      "Accounting Ratios",
      "Cash Flow Statement",
    ),
  ),
]);

const cbseBusiness12 = subject(
  "Business Studies",
  "suitcase",
  chapters(
    "Nature and Significance of Management",
    "Principles of Management",
    "Business Environment",
    "Planning",
    "Organising",
    "Staffing",
    "Directing",
    "Controlling",
    "Financial Management",
    "Financial Markets",
    "Marketing Management",
    "Consumer Protection",
  ),
);

const cbseEconomics12 = subject("Economics", "analytics", [
  book(
    "Introductory Macroeconomics",
    chapters(
      "National Income and Related Aggregates",
      "Money and Banking",
      "Determination of Income and Employment",
      "Government Budget and the Economy",
      "Balance of Payments",
    ),
  ),
  book(
    "Indian Economic Development",
    chapters(
      "Indian Economy on the Eve of Independence",
      "Indian Economy 1950–1990",
      "Liberalisation, Privatisation and Globalisation",
      "Human Capital Formation in India",
      "Rural Development",
      "Employment: Growth, Informalisation and Other Issues",
      "Environment and Sustainable Development",
      "Comparative Development Experiences of India and its Neighbours",
    ),
  ),
]);

const cbseComputerScience12 = subject(
  "Computer Science",
  "chip",
  chapters(
    "Python Revision Tour",
    "Functions",
    "File Handling",
    "Data Structures – Stack",
    "Computer Networks",
    "Database Concepts",
    "Structured Query Language",
    "Interface Python with MySQL",
  ),
);

const cbsePhysicalEducation = subject(
  "Physical Education",
  "heart-beat",
  chapters(
    "Management of Sporting Events",
    "Children and Women in Sports",
    "Yoga as Preventive Measure",
    "Physical Education and Sports for CWSN",
    "Sports and Nutrition",
    "Test, Measurement and Evaluation",
    "Physiology and Injuries in Sports",
    "Biomechanics and Sports",
    "Psychology and Sports",
    "Training in Sports",
  ),
);

/* ------------------------------------------------------------------ */
/* The table                                                           */
/* ------------------------------------------------------------------ */

/**
 * Every board shipped at P2 (`P2-S-05`).
 *
 * `generic` is the DEFAULT and it is deliberately empty: a student who wants to
 * type "Physics → Rotational Motion" and start must never be routed through a
 * board picker first (`P2-S-01`, `ZF-1`). Every board not listed here is
 * reachable through Generic plus manual entry, so no student is ever blocked by
 * an absent preset.
 */
export const BOARD_PRESETS: readonly BoardPreset[] = [
  {
    id: "generic",
    name: "No board",
    note: "Start from nothing and add what you actually study.",
    programmes: [{ id: "generic-blank", label: "Blank", subjects: [] }],
  },
  {
    id: "cbse",
    name: "CBSE",
    region: "India",
    note: "Theory plus internal assessment. Board papers at Class 10 and 12.",
    programmes: [
      {
        id: "cbse-9",
        label: "Class 9",
        subjects: [
          cbseEnglish9,
          cbseHindi("क्षितिज भाग 1", "कृतिका भाग 1"),
          cbseMaths9,
          cbseScience9,
          cbseSocial9,
        ],
      },
      {
        id: "cbse-10",
        label: "Class 10",
        note: "80 theory + 20 internal in each subject.",
        subjects: [
          cbseEnglish10,
          cbseHindi("क्षितिज भाग 2", "कृतिका भाग 2"),
          cbseMaths10,
          cbseScience10,
          cbseSocial10,
        ],
      },
      {
        id: "cbse-11-science",
        label: "Class 11 · Science",
        subjects: [
          cbseEnglishCore(
            [
              "The Portrait of a Lady",
              "We're Not Afraid to Die",
              "Discovering Tut",
              "The Ailing Planet",
              "The Browning Version",
            ],
            ["The Summer of the Beautiful White Horse", "The Address", "Mother's Day"],
          ),
          cbsePhysics11,
          cbseChemistry11,
          cbseMaths11,
          cbseBiology11,
          cbseComputerScience12,
        ],
      },
      {
        id: "cbse-12-science",
        label: "Class 12 · Science",
        note: "Five subjects: two languages plus three stream subjects.",
        subjects: [
          cbseEnglishCore(
            [
              "The Last Lesson",
              "Lost Spring",
              "Deep Water",
              "The Rattrap",
              "Indigo",
              "Poets and Pancakes",
              "The Interview",
              "Going Places",
            ],
            ["The Third Level", "The Tiger King", "Journey to the End of the Earth", "The Enemy"],
          ),
          cbsePhysics12,
          cbseChemistry12,
          cbseMaths12,
          cbseBiology12,
          cbseComputerScience12,
          cbsePhysicalEducation,
        ],
      },
      {
        id: "cbse-11-commerce",
        label: "Class 11 · Commerce",
        subjects: [
          cbseEnglishCore(
            [
              "The Portrait of a Lady",
              "We're Not Afraid to Die",
              "Discovering Tut",
              "The Ailing Planet",
              "The Browning Version",
            ],
            ["The Summer of the Beautiful White Horse", "The Address", "Mother's Day"],
          ),
          subject(
            "Accountancy",
            "bill",
            chapters(
              "Introduction to Accounting",
              "Theory Base of Accounting",
              "Recording of Transactions",
              "Bank Reconciliation Statement",
              "Depreciation, Provisions and Reserves",
              "Bills of Exchange",
              "Financial Statements of Sole Proprietorship",
              "Accounts from Incomplete Records",
            ),
          ),
          subject(
            "Business Studies",
            "suitcase",
            chapters(
              "Nature and Purpose of Business",
              "Forms of Business Organisation",
              "Public, Private and Global Enterprises",
              "Business Services",
              "Emerging Modes of Business",
              "Social Responsibility of Business",
              "Formation of a Company",
              "Sources of Business Finance",
              "Small Business and Entrepreneurship",
              "Internal Trade",
              "International Business",
            ),
          ),
          subject("Economics", "analytics", [
            book(
              "Statistics for Economics",
              chapters(
                "Introduction",
                "Collection of Data",
                "Organisation of Data",
                "Presentation of Data",
                "Measures of Central Tendency",
                "Correlation",
                "Index Numbers",
              ),
            ),
            book(
              "Indian Economic Development",
              chapters(
                "Indian Economy on the Eve of Independence",
                "Indian Economy 1950–1990",
                "Liberalisation, Privatisation and Globalisation",
              ),
            ),
          ]),
          cbseMaths11,
        ],
      },
      {
        id: "cbse-12-commerce",
        label: "Class 12 · Commerce",
        subjects: [
          cbseEnglishCore(
            [
              "The Last Lesson",
              "Lost Spring",
              "Deep Water",
              "The Rattrap",
              "Indigo",
              "Poets and Pancakes",
              "The Interview",
              "Going Places",
            ],
            ["The Third Level", "The Tiger King", "Journey to the End of the Earth", "The Enemy"],
          ),
          cbseAccountancy12,
          cbseBusiness12,
          cbseEconomics12,
          cbseMaths12,
        ],
      },
      {
        id: "cbse-12-humanities",
        label: "Class 12 · Humanities",
        subjects: [
          cbseEnglishCore(
            [
              "The Last Lesson",
              "Lost Spring",
              "Deep Water",
              "The Rattrap",
              "Indigo",
              "Poets and Pancakes",
              "The Interview",
              "Going Places",
            ],
            ["The Third Level", "The Tiger King", "Journey to the End of the Earth", "The Enemy"],
          ),
          subject("History", "globe", [
            book(
              "Themes in Indian History – I",
              chapters(
                "Bricks, Beads and Bones",
                "Kings, Farmers and Towns",
                "Kinship, Caste and Class",
                "Thinkers, Beliefs and Buildings",
              ),
            ),
            book(
              "Themes in Indian History – II",
              chapters(
                "Through the Eyes of Travellers",
                "Bhakti–Sufi Traditions",
                "An Imperial Capital: Vijayanagara",
                "Peasants, Zamindars and the State",
                "Kings and Chronicles",
              ),
            ),
            book(
              "Themes in Indian History – III",
              chapters(
                "Colonialism and the Countryside",
                "Rebels and the Raj",
                "Mahatma Gandhi and the Nationalist Movement",
                "Framing the Constitution",
              ),
            ),
          ]),
          subject("Political Science", "globe", [
            book(
              "Contemporary World Politics",
              chapters(
                "The Cold War Era",
                "The End of Bipolarity",
                "US Hegemony in World Politics",
                "Alternative Centres of Power",
                "Contemporary South Asia",
                "International Organisations",
                "Security in the Contemporary World",
                "Environment and Natural Resources",
                "Globalisation",
              ),
            ),
            book(
              "Politics in India Since Independence",
              chapters(
                "Challenges of Nation Building",
                "Era of One-Party Dominance",
                "Politics of Planned Development",
                "India's External Relations",
                "Challenges to and Restoration of the Congress System",
                "The Crisis of Democratic Order",
                "Regional Aspirations",
                "Recent Developments in Indian Politics",
              ),
            ),
          ]),
          subject(
            "Geography",
            "globe",
            chapters(
              "Human Geography: Nature and Scope",
              "The World Population",
              "Human Development",
              "Primary Activities",
              "Secondary Activities",
              "Tertiary and Quaternary Activities",
              "Transport and Communication",
              "International Trade",
              "Population: Distribution and Growth",
              "Migration in India",
              "Land Resources and Agriculture",
              "Planning and Sustainable Development",
            ),
          ),
          cbseEconomics12,
          cbsePhysicalEducation,
        ],
      },
    ],
  },
  {
    id: "cisce",
    name: "CISCE (ICSE / ISC)",
    region: "India",
    note: "ICSE at Class 10, ISC at Class 12. Internal assessment carries real weight.",
    programmes: [
      {
        id: "icse-10",
        label: "ICSE · Class 10",
        subjects: [
          subject(
            "English",
            "book",
            units("Language Paper 1", "Literature Paper 2 – Drama", "Literature Paper 2 – Poetry"),
          ),
          subject("Mathematics", "calculator", [
            book(
              "Commercial Mathematics",
              chapters("Goods and Services Tax", "Banking", "Shares and Dividends"),
            ),
            book(
              "Algebra",
              chapters(
                "Linear Inequations",
                "Quadratic Equations",
                "Ratio and Proportion",
                "Factorisation of Polynomials",
                "Matrices",
                "Arithmetic Progression",
                "Coordinate Geometry",
              ),
            ),
            book("Geometry", chapters("Similarity", "Circles", "Constructions")),
            book("Mensuration", chapters("Cylinder, Cone and Sphere")),
            book("Trigonometry", chapters("Trigonometric Identities", "Heights and Distances")),
            book("Statistics and Probability", chapters("Statistics", "Probability")),
          ]),
          subject(
            "Physics",
            "zap",
            chapters(
              "Force",
              "Work, Energy and Power",
              "Machines",
              "Refraction of Light at Plane Surfaces",
              "Refraction through a Lens",
              "Spectrum",
              "Sound",
              "Current Electricity",
              "Electro-magnetism",
              "Calorimetry",
              "Radioactivity",
            ),
          ),
          subject(
            "Chemistry",
            "flask",
            chapters(
              "Periodic Properties",
              "Chemical Bonding",
              "Study of Acids, Bases and Salts",
              "Analytical Chemistry",
              "Mole Concept and Stoichiometry",
              "Electrolysis",
              "Metallurgy",
              "Study of Compounds – Hydrogen Chloride",
              "Study of Compounds – Ammonia",
              "Study of Compounds – Nitric Acid",
              "Study of Compounds – Sulphuric Acid",
              "Organic Chemistry",
            ),
          ),
          subject(
            "Biology",
            "tree",
            chapters(
              "Cell Cycle and Cell Division",
              "Structure of Chromosomes",
              "Genetics",
              "Absorption by Roots",
              "Transpiration",
              "Photosynthesis",
              "Circulatory System",
              "Excretory System",
              "Nervous System",
              "Endocrine System",
              "The Reproductive System",
              "Population",
              "Human Evolution",
              "Pollution",
            ),
          ),
          subject("History and Civics", "globe", [
            book(
              "Civics",
              chapters("The Union Legislature", "The Union Executive", "The Judiciary"),
            ),
            book(
              "History",
              chapters(
                "The First War of Independence 1857",
                "Growth of Nationalism",
                "First Phase of the Indian National Movement",
                "Second Phase of the Indian National Movement",
                "Mass Phase of the National Movement",
                "Independence and Partition",
                "The First World War",
                "Rise of Dictatorships",
                "The Second World War",
                "United Nations",
                "Non-Aligned Movement",
              ),
            ),
          ]),
          subject(
            "Geography",
            "globe",
            chapters(
              "Map Work",
              "Location and Physical Features of India",
              "Climate",
              "Soil Resources",
              "Natural Vegetation",
              "Water Resources",
              "Minerals and Energy Resources",
              "Agriculture",
              "Industries",
              "Transport",
              "Waste Management",
            ),
          ),
        ],
      },
      {
        id: "isc-12-science",
        label: "ISC · Class 12 · Science",
        subjects: [
          subject("English", "file-text", units("Language Paper 1", "Literature Paper 2")),
          subject("Physics", "zap", [
            book(
              "Paper I – Theory",
              chapters(
                "Electrostatics",
                "Current Electricity",
                "Magnetic Effects of Current and Magnetism",
                "Electromagnetic Induction and Alternating Currents",
                "Electromagnetic Waves",
                "Optics",
                "Dual Nature of Radiation and Matter",
                "Atoms and Nuclei",
                "Electronic Devices",
              ),
            ),
            book("Paper II – Practical", units("Experiments", "Project", "Practical File")),
          ]),
          subject("Chemistry", "flask", [
            book(
              "Paper I – Theory",
              chapters(
                "Solid State",
                "Solutions",
                "Electrochemistry",
                "Chemical Kinetics",
                "Surface Chemistry",
                "p-Block Elements",
                "d- and f-Block Elements",
                "Coordination Compounds",
                "Haloalkanes and Haloarenes",
                "Alcohols, Phenols and Ethers",
                "Aldehydes, Ketones and Carboxylic Acids",
                "Organic Compounds Containing Nitrogen",
                "Biomolecules",
                "Polymers",
                "Chemistry in Everyday Life",
              ),
            ),
            book("Paper II – Practical", units("Titrations", "Qualitative Analysis", "Project")),
          ]),
          subject(
            "Mathematics",
            "calculator",
            chapters(
              "Relations and Functions",
              "Inverse Trigonometric Functions",
              "Matrices and Determinants",
              "Continuity and Differentiability",
              "Applications of Derivatives",
              "Integrals",
              "Differential Equations",
              "Vectors",
              "Three Dimensional Geometry",
              "Probability",
              "Linear Regression",
              "Linear Programming",
            ),
          ),
          subject(
            "Biology",
            "tree",
            chapters(
              "Reproduction in Plants",
              "Human Reproduction",
              "Reproductive Health",
              "Principles of Inheritance",
              "Molecular Basis of Inheritance",
              "Evolution",
              "Human Health and Disease",
              "Microbes in Human Welfare",
              "Biotechnology",
              "Ecology and Environment",
            ),
          ),
        ],
      },
      {
        id: "isc-12-commerce",
        label: "ISC · Class 12 · Commerce",
        subjects: [
          subject("English", "file-text", units("Language Paper 1", "Literature Paper 2")),
          subject(
            "Accounts",
            "bill",
            chapters(
              "Partnership Accounts – Fundamentals",
              "Goodwill",
              "Admission of a Partner",
              "Retirement and Death of a Partner",
              "Dissolution of Partnership",
              "Company Accounts – Share Capital",
              "Debentures",
              "Financial Statement Analysis",
              "Cash Flow Statement",
            ),
          ),
          subject(
            "Commerce",
            "suitcase",
            chapters(
              "Business Environment",
              "Financing",
              "Management",
              "Marketing",
              "Human Resource Management",
              "Consumer Protection",
            ),
          ),
          subject(
            "Economics",
            "analytics",
            chapters(
              "Micro Economics – Demand and Supply",
              "Elasticity",
              "Forms of Market",
              "National Income",
              "Money and Banking",
              "Government Budget",
              "Balance of Payments",
              "Indian Economic Development",
            ),
          ),
        ],
      },
    ],
  },
  {
    id: "wb",
    name: "West Bengal (WBBSE / WBCHSE)",
    region: "India",
    note: "Madhyamik at Class 10, Higher Secondary at Class 12.",
    programmes: [
      {
        id: "wbbse-10",
        label: "Madhyamik · Class 10",
        subjects: [
          subject("Bengali", "file-text", units("গদ্য", "পদ্য", "নাটক", "ব্যাকরণ", "রচনা")),
          subject("English", "file-text", units("Prose", "Poetry", "Grammar and Writing")),
          subject(
            "Mathematics",
            "calculator",
            chapters(
              "Quadratic Equations in One Variable",
              "Simple Interest",
              "Theorems Related to Circle",
              "Rectangular Parallelopiped",
              "Ratio and Proportion",
              "Compound Interest and Uniform Rate",
              "Theorems Related to Angles in a Circle",
              "Right Circular Cylinder",
              "Quadratic Surd",
              "Theorems Related to Cyclic Quadrilateral",
              "Construction of Circumcircle and Incircle",
              "Sphere",
              "Variation",
              "Partnership Business",
              "Theorems Related to Tangent",
              "Right Circular Cone",
              "Similarity",
              "Trigonometry",
              "Heights and Distances",
              "Statistics",
            ),
          ),
          subject("Physical Science", "zap", [
            book(
              "Physics",
              chapters(
                "Concerns about our Environment",
                "Behaviour of Gases",
                "Heat",
                "Light",
                "Current Electricity",
                "Atomic Nucleus",
              ),
            ),
            book(
              "Chemistry",
              chapters(
                "Periodic Table and Periodicity",
                "Ionic and Covalent Bonding",
                "Electricity and Chemical Reactions",
                "Inorganic Chemistry in the Laboratory and Industry",
                "Metallurgy",
                "Organic Chemistry",
              ),
            ),
          ]),
          subject(
            "Life Science",
            "tree",
            chapters(
              "Control and Coordination in Living Organisms",
              "Continuity of Life",
              "Heredity and Common Genetic Diseases",
              "Evolution and Adaptation",
              "Environment, its Resources and their Conservation",
            ),
          ),
          subject("History", "globe", units("Modern India", "Nationalism", "Post-Independence")),
          subject("Geography", "globe", units("Physical Geography", "India", "Map Work")),
        ],
      },
      {
        id: "wbchse-12-science",
        label: "Higher Secondary · Class 12 · Science",
        subjects: [
          subject("Bengali", "file-text", units("গদ্য", "পদ্য", "সাহিত্যের ইতিহাস", "ভাষা")),
          subject("English", "file-text", units("Prose", "Poetry", "Grammar and Writing")),
          subject(
            "Physics",
            "zap",
            chapters(
              "Electrostatics",
              "Current Electricity",
              "Magnetic Effect of Current and Magnetism",
              "Electromagnetic Induction and Alternating Current",
              "Electromagnetic Waves",
              "Optics",
              "Dual Nature of Matter and Radiation",
              "Atoms and Nuclei",
              "Electronic Devices",
            ),
          ),
          subject(
            "Chemistry",
            "flask",
            chapters(
              "Solid State",
              "Solutions",
              "Electrochemistry",
              "Chemical Kinetics",
              "Surface Chemistry",
              "General Principles of Extraction of Elements",
              "p-Block Elements",
              "d- and f-Block Elements",
              "Coordination Compounds",
              "Haloalkanes and Haloarenes",
              "Alcohols, Phenols and Ethers",
              "Aldehydes, Ketones and Carboxylic Acids",
              "Amines",
              "Biomolecules and Polymers",
            ),
          ),
          subject(
            "Mathematics",
            "calculator",
            chapters(
              "Relations and Functions",
              "Inverse Trigonometric Functions",
              "Matrices and Determinants",
              "Continuity and Differentiability",
              "Applications of Derivatives",
              "Integrals and their Applications",
              "Differential Equations",
              "Vectors and Three Dimensional Geometry",
              "Probability",
              "Linear Programming",
            ),
          ),
          subject(
            "Biology",
            "tree",
            chapters(
              "Reproduction",
              "Genetics and Evolution",
              "Biology and Human Welfare",
              "Biotechnology and its Applications",
              "Ecology and Environment",
            ),
          ),
        ],
      },
    ],
  },
  {
    id: "maharashtra",
    name: "Maharashtra State Board",
    region: "India",
    note: "SSC at Class 10, HSC at Class 12.",
    programmes: [
      {
        id: "msbshse-10",
        label: "SSC · Class 10",
        subjects: [
          subject(
            "English",
            "file-text",
            units("Prose", "Poetry", "Language Study", "Writing Skills"),
          ),
          subject("Mathematics", "calculator", [
            book(
              "Part I – Algebra",
              chapters(
                "Linear Equations in Two Variables",
                "Quadratic Equations",
                "Arithmetic Progression",
                "Financial Planning",
                "Probability",
                "Statistics",
              ),
            ),
            book(
              "Part II – Geometry",
              chapters(
                "Similarity",
                "Pythagoras Theorem",
                "Circle",
                "Geometric Constructions",
                "Coordinate Geometry",
                "Trigonometry",
                "Mensuration",
              ),
            ),
          ]),
          subject("Science and Technology", "flask", [
            book(
              "Part I",
              chapters(
                "Gravitation",
                "Periodic Classification of Elements",
                "Chemical Reactions and Equations",
                "Effects of Electric Current",
                "Heat",
                "Refraction of Light",
                "Lenses",
                "Metallurgy",
                "Carbon Compounds",
                "Space Missions",
              ),
            ),
            book(
              "Part II",
              chapters(
                "Heredity and Evolution",
                "Life Processes in Living Organisms",
                "Environmental Management",
                "Towards Green Energy",
                "Life Processes – Part 2",
                "Animal Classification",
                "Introduction to Microbiology",
                "Cell Biology and Biotechnology",
                "Social Health",
                "Disaster Management",
              ),
            ),
          ]),
          subject("Social Science", "globe", [
            book(
              "History and Political Science",
              chapters(
                "Historiography: Development in the West",
                "Historiography: Indian Tradition",
                "Applied History",
                "History of Indian Arts",
                "Mass Media and History",
                "Entertainment and History",
                "Sports and History",
                "Tourism and History",
                "Heritage Management",
              ),
            ),
            book(
              "Geography",
              chapters(
                "Field Visit",
                "Location and Extent",
                "Physiography and Drainage",
                "Climate",
                "Natural Vegetation and Wildlife",
                "Population",
                "Human Settlements",
                "Economy and Occupations",
                "Tourism, Transport and Communication",
              ),
            ),
          ]),
        ],
      },
      {
        id: "msbshse-12-science",
        label: "HSC · Class 12 · Science",
        subjects: [
          subject(
            "English",
            "file-text",
            units("Prose", "Poetry", "Writing Skills", "Genre – Drama"),
          ),
          subject(
            "Physics",
            "zap",
            chapters(
              "Rotational Dynamics",
              "Mechanical Properties of Fluids",
              "Kinetic Theory of Gases and Radiation",
              "Thermodynamics",
              "Oscillations",
              "Superposition of Waves",
              "Wave Optics",
              "Electrostatics",
              "Current Electricity",
              "Magnetic Fields due to Electric Current",
              "Magnetic Materials",
              "Electromagnetic Induction",
              "AC Circuits",
              "Dual Nature of Radiation and Matter",
              "Structure of Atoms and Nuclei",
              "Semiconductor Devices",
            ),
          ),
          subject(
            "Chemistry",
            "flask",
            chapters(
              "Solid State",
              "Solutions",
              "Ionic Equilibria",
              "Chemical Thermodynamics",
              "Electrochemistry",
              "Chemical Kinetics",
              "Elements of Groups 16, 17 and 18",
              "Transition and Inner Transition Elements",
              "Coordination Compounds",
              "Halogen Derivatives",
              "Alcohols, Phenols and Ethers",
              "Aldehydes, Ketones and Carboxylic Acids",
              "Amines",
              "Biomolecules",
              "Introduction to Polymer Chemistry",
              "Green Chemistry and Nanochemistry",
            ),
          ),
          subject("Mathematics", "calculator", [
            book(
              "Part I",
              chapters(
                "Mathematical Logic",
                "Matrices",
                "Trigonometric Functions",
                "Pair of Straight Lines",
                "Vectors",
                "Line and Plane",
                "Linear Programming",
              ),
            ),
            book(
              "Part II",
              chapters(
                "Differentiation",
                "Applications of Derivatives",
                "Indefinite Integration",
                "Definite Integration",
                "Application of Definite Integration",
                "Differential Equations",
                "Probability Distributions",
                "Binomial Distribution",
              ),
            ),
          ]),
          subject("Biology", "tree", [
            book(
              "Botany",
              chapters(
                "Reproduction in Lower and Higher Plants",
                "Inheritance and Variation",
                "Molecular Basis of Inheritance",
                "Plant Water Relation",
                "Photosynthesis in Higher Plants",
                "Respiration and Energy Transfer",
                "Enhancement in Food Production",
              ),
            ),
            book(
              "Zoology",
              chapters(
                "Reproduction in Lower and Higher Animals",
                "Origin and Evolution of Life",
                "Human Health and Diseases",
                "Circulation and Excretion",
                "Control and Coordination",
                "Biotechnology",
                "Organisms and Populations",
                "Ecosystems and Energy Flow",
                "Biodiversity, Conservation and Environmental Issues",
              ),
            ),
          ]),
        ],
      },
    ],
  },
  {
    id: "cambridge",
    name: "Cambridge International",
    region: "International",
    note: "Subject-by-subject. Combinations are loose and specialisation is early.",
    programmes: [
      {
        id: "cambridge-igcse",
        label: "IGCSE",
        subjects: [
          subject(
            "Mathematics (0580)",
            "calculator",
            units(
              "Number",
              "Algebra and Graphs",
              "Coordinate Geometry",
              "Geometry",
              "Mensuration",
              "Trigonometry",
              "Transformations and Vectors",
              "Probability",
              "Statistics",
            ),
          ),
          subject(
            "Physics (0625)",
            "zap",
            units(
              "Motion, Forces and Energy",
              "Thermal Physics",
              "Waves",
              "Electricity and Magnetism",
              "Nuclear Physics",
              "Space Physics",
            ),
          ),
          subject(
            "Chemistry (0620)",
            "flask",
            units(
              "States of Matter",
              "Atoms, Elements and Compounds",
              "Stoichiometry",
              "Electrochemistry",
              "Chemical Energetics",
              "Chemical Reactions",
              "Acids, Bases and Salts",
              "The Periodic Table",
              "Metals",
              "Chemistry of the Environment",
              "Organic Chemistry",
              "Experimental Techniques and Chemical Analysis",
            ),
          ),
          subject(
            "Biology (0610)",
            "tree",
            units(
              "Characteristics and Classification of Living Organisms",
              "Organisation of the Organism",
              "Movement into and out of Cells",
              "Biological Molecules",
              "Enzymes",
              "Plant Nutrition",
              "Human Nutrition",
              "Transport in Plants",
              "Transport in Animals",
              "Diseases and Immunity",
              "Gas Exchange in Humans",
              "Respiration",
              "Excretion in Humans",
              "Coordination and Response",
              "Drugs",
              "Reproduction",
              "Inheritance",
              "Variation and Selection",
              "Organisms and their Environment",
              "Human Influences on Ecosystems",
              "Biotechnology and Genetic Modification",
            ),
          ),
          subject(
            "English Language (0500)",
            "book",
            units("Reading", "Directed Writing", "Composition", "Coursework Portfolio"),
          ),
          subject(
            "Economics (0455)",
            "analytics",
            units(
              "The Basic Economic Problem",
              "The Allocation of Resources",
              "Microeconomic Decision Makers",
              "Government and the Macroeconomy",
              "Economic Development",
              "International Trade and Globalisation",
            ),
          ),
          subject(
            "Computer Science (0478)",
            "chip",
            units(
              "Data Representation",
              "Data Transmission",
              "Hardware",
              "Software",
              "The Internet and its Uses",
              "Automated and Emerging Technologies",
              "Algorithms, Programming and Logic",
            ),
          ),
        ],
      },
      {
        id: "cambridge-alevel",
        label: "AS & A Level",
        note: "AS carried forward, or the full A Level assessed at the end.",
        subjects: [
          subject("Mathematics (9709)", "calculator", [
            book(
              "Pure Mathematics 1",
              units(
                "Quadratics",
                "Functions",
                "Coordinate Geometry",
                "Circular Measure",
                "Trigonometry",
                "Series",
                "Differentiation",
                "Integration",
              ),
            ),
            book(
              "Pure Mathematics 3",
              units(
                "Algebra",
                "Logarithmic and Exponential Functions",
                "Trigonometry",
                "Differentiation",
                "Integration",
                "Numerical Solution of Equations",
                "Vectors",
                "Differential Equations",
                "Complex Numbers",
              ),
            ),
            book(
              "Mechanics",
              units(
                "Forces and Equilibrium",
                "Kinematics of Motion in a Straight Line",
                "Momentum",
                "Newton's Laws of Motion",
                "Energy, Work and Power",
              ),
            ),
            book(
              "Probability & Statistics 1",
              units(
                "Representation of Data",
                "Permutations and Combinations",
                "Probability",
                "Discrete Random Variables",
                "The Normal Distribution",
              ),
            ),
          ]),
          subject("Physics (9702)", "zap", [
            book(
              "AS Level",
              units(
                "Physical Quantities and Units",
                "Kinematics",
                "Dynamics",
                "Forces, Density and Pressure",
                "Work, Energy and Power",
                "Deformation of Solids",
                "Waves",
                "Superposition",
                "Electricity",
                "D.C. Circuits",
                "Particle Physics",
              ),
            ),
            book(
              "A Level",
              units(
                "Motion in a Circle",
                "Gravitational Fields",
                "Temperature",
                "Ideal Gases",
                "Thermodynamics",
                "Oscillations",
                "Electric Fields",
                "Capacitance",
                "Magnetic Fields",
                "Alternating Currents",
                "Quantum Physics",
                "Nuclear Physics",
                "Medical Physics",
                "Astronomy and Cosmology",
              ),
            ),
          ]),
          subject("Chemistry (9701)", "flask", [
            book(
              "Physical Chemistry",
              units(
                "Atomic Structure",
                "Atoms, Molecules and Stoichiometry",
                "Chemical Bonding",
                "States of Matter",
                "Chemical Energetics",
                "Electrochemistry",
                "Equilibria",
                "Reaction Kinetics",
              ),
            ),
            book(
              "Inorganic Chemistry",
              units(
                "The Periodic Table",
                "Group 2",
                "Group 17",
                "Nitrogen and Sulfur",
                "Transition Elements",
              ),
            ),
            book(
              "Organic Chemistry",
              units(
                "Introduction to Organic Chemistry",
                "Hydrocarbons",
                "Halogen Compounds",
                "Hydroxy Compounds",
                "Carbonyl Compounds",
                "Carboxylic Acids and Derivatives",
                "Nitrogen Compounds",
                "Polymerisation",
                "Analytical Techniques",
              ),
            ),
          ]),
          subject("Biology (9700)", "tree", [
            book(
              "AS Level",
              units(
                "Cell Structure",
                "Biological Molecules",
                "Enzymes",
                "Cell Membranes and Transport",
                "The Mitotic Cell Cycle",
                "Nucleic Acids and Protein Synthesis",
                "Transport in Plants",
                "Transport in Mammals",
                "Gas Exchange",
                "Infectious Disease",
                "Immunity",
              ),
            ),
            book(
              "A Level",
              units(
                "Energy and Respiration",
                "Photosynthesis",
                "Homeostasis",
                "Control and Coordination",
                "Inherited Change",
                "Selection and Evolution",
                "Classification, Biodiversity and Conservation",
                "Genetic Technology",
              ),
            ),
          ]),
          subject("Economics (9708)", "analytics", [
            book(
              "AS Level",
              units(
                "Basic Economic Ideas and Resource Allocation",
                "The Price System and the Microeconomy",
                "Government Microeconomic Intervention",
                "The Macroeconomy",
                "Government Macroeconomic Intervention",
              ),
            ),
            book(
              "A Level",
              units(
                "Utility and Indifference Curves",
                "Market Failure and Government Intervention",
                "The Macroeconomy – Advanced",
                "Economic Growth and Development",
                "Policies towards Development",
              ),
            ),
          ]),
        ],
      },
    ],
  },
  {
    id: "ib",
    name: "International Baccalaureate",
    region: "International",
    note: "MYP, and the DP: six subject groups plus a compulsory assessed core.",
    programmes: [
      {
        id: "ib-myp",
        label: "MYP (Years 1–5)",
        subjects: [
          subject(
            "Language and Literature",
            "file-text",
            units("Reading", "Writing", "Speaking", "Listening"),
          ),
          subject(
            "Language Acquisition",
            "file-text",
            units(
              "Comprehending Spoken Text",
              "Comprehending Written Text",
              "Communicating",
              "Using Language",
            ),
          ),
          subject(
            "Individuals and Societies",
            "globe",
            units(
              "Knowing and Understanding",
              "Investigating",
              "Communicating",
              "Thinking Critically",
            ),
          ),
          subject(
            "Sciences",
            "flask",
            units(
              "Knowing and Understanding",
              "Inquiring and Designing",
              "Processing and Evaluating",
              "Reflecting on the Impacts of Science",
            ),
          ),
          subject(
            "Mathematics",
            "calculator",
            units("Number", "Algebra", "Geometry and Trigonometry", "Statistics and Probability"),
          ),
          subject(
            "Arts",
            "paint-brush",
            units(
              "Knowing and Understanding",
              "Developing Skills",
              "Thinking Creatively",
              "Responding",
            ),
          ),
          subject(
            "Physical and Health Education",
            "heart-beat",
            units(
              "Knowing and Understanding",
              "Planning for Performance",
              "Applying and Performing",
              "Reflecting and Improving",
            ),
          ),
          subject(
            "Design",
            "pencil-ruler",
            units(
              "Inquiring and Analysing",
              "Developing Ideas",
              "Creating the Solution",
              "Evaluating",
            ),
          ),
          subject(
            "Personal Project",
            "note",
            units("Investigating", "Planning", "Taking Action", "Reflecting"),
          ),
        ],
      },
      {
        id: "ib-dp",
        label: "Diploma Programme",
        note: "Three HL, three SL, and the core — TOK, the Extended Essay and CAS.",
        subjects: [
          /*
           * THE ASSESSED CORE IS NOT A SUBJECT AND IS NOT OPTIONAL.
           *
           * TOK and the Extended Essay carry up to three points between them and a
           * failing condition in either can cost the diploma; CAS is a completion
           * requirement with no points at all. A data model built around CBSE's
           * five-papers shape has nowhere to put any of that. Here it is three
           * ordinary subjects made of ordinary nodes — which is the entire point
           * of `P2-S-06`: the recursion holds it without a special case.
           */
          subject(
            "Theory of Knowledge",
            "note",
            units(
              "Core Theme – Knowledge and the Knower",
              "Optional Theme 1",
              "Optional Theme 2",
              "Areas of Knowledge",
              "TOK Exhibition",
              "TOK Essay",
            ),
          ),
          subject(
            "Extended Essay",
            "note",
            units(
              "Choosing a Subject and Topic",
              "Research Question",
              "Research and Sources",
              "First Draft",
              "Reflection Sessions",
              "Final Submission",
            ),
          ),
          subject(
            "CAS",
            "heart-beat",
            units("Creativity", "Activity", "Service", "CAS Project", "Portfolio and Reflections"),
          ),
          subject(
            "Group 1 · Language A",
            "file-text",
            units(
              "Readers, Writers and Texts",
              "Time and Space",
              "Intertextuality",
              "Individual Oral",
              "Paper 1 – Guided Analysis",
              "Paper 2 – Comparative Essay",
              "HL Essay",
            ),
          ),
          subject(
            "Group 2 · Language B",
            "file-text",
            units(
              "Identities",
              "Experiences",
              "Human Ingenuity",
              "Social Organisation",
              "Sharing the Planet",
              "Individual Oral",
            ),
          ),
          subject(
            "Group 3 · Individuals and Societies",
            "globe",
            units(
              "Prescribed Subject",
              "World History Topics",
              "HL Options",
              "Internal Assessment",
            ),
          ),
          subject(
            "Group 4 · Physics",
            "zap",
            units(
              "Space, Time and Motion",
              "The Particulate Nature of Matter",
              "Wave Behaviour",
              "Fields",
              "Nuclear and Quantum Physics",
              "Internal Assessment",
            ),
          ),
          subject(
            "Group 4 · Chemistry",
            "flask",
            units(
              "Models of the Particulate Nature of Matter",
              "Models of Bonding and Structure",
              "Classification of Matter",
              "What Drives Chemical Reactions",
              "How Much and How Fast",
              "What Are the Mechanisms of Chemical Change",
              "Internal Assessment",
            ),
          ),
          subject(
            "Group 4 · Biology",
            "tree",
            units(
              "Unity and Diversity",
              "Form and Function",
              "Interaction and Interdependence",
              "Continuity and Change",
              "Internal Assessment",
            ),
          ),
          subject(
            "Group 5 · Mathematics",
            "calculator",
            units(
              "Number and Algebra",
              "Functions",
              "Geometry and Trigonometry",
              "Statistics and Probability",
              "Calculus",
              "Internal Assessment – Exploration",
            ),
          ),
          subject(
            "Group 6 · Visual Arts",
            "paint-brush",
            units("Comparative Study", "Process Portfolio", "Exhibition"),
          ),
        ],
      },
    ],
  },
  {
    id: "ap",
    name: "Advanced Placement",
    region: "United States",
    note: "One exam per course, scored 1–5, each course independent of the others.",
    programmes: [
      {
        id: "ap-courses",
        label: "AP Courses",
        subjects: [
          subject(
            "AP Calculus AB",
            "calculator",
            units(
              "Limits and Continuity",
              "Differentiation: Definition and Fundamental Properties",
              "Differentiation: Composite, Implicit and Inverse Functions",
              "Contextual Applications of Differentiation",
              "Analytical Applications of Differentiation",
              "Integration and Accumulation of Change",
              "Differential Equations",
              "Applications of Integration",
            ),
          ),
          subject(
            "AP Physics 1",
            "zap",
            units(
              "Kinematics",
              "Force and Translational Dynamics",
              "Work, Energy and Power",
              "Linear Momentum",
              "Torque and Rotational Dynamics",
              "Energy and Momentum of Rotating Systems",
              "Oscillations",
              "Fluids",
            ),
          ),
          subject(
            "AP Chemistry",
            "flask",
            units(
              "Atomic Structure and Properties",
              "Compound Structure and Properties",
              "Properties of Substances and Mixtures",
              "Chemical Reactions",
              "Kinetics",
              "Thermodynamics",
              "Equilibrium",
              "Acids and Bases",
              "Applications of Thermodynamics",
            ),
          ),
          subject(
            "AP Biology",
            "tree",
            units(
              "Chemistry of Life",
              "Cell Structure and Function",
              "Cellular Energetics",
              "Cell Communication and Cell Cycle",
              "Heredity",
              "Gene Expression and Regulation",
              "Natural Selection",
              "Ecology",
            ),
          ),
          subject(
            "AP English Language",
            "file-text",
            units(
              "Rhetorical Situation – Reading",
              "Rhetorical Situation – Writing",
              "Claims and Evidence",
              "Reasoning and Organisation",
              "Style",
              "Synthesis Essay",
              "Rhetorical Analysis",
              "Argument Essay",
            ),
          ),
          subject(
            "AP US History",
            "globe",
            units(
              "1491–1607",
              "1607–1754",
              "1754–1800",
              "1800–1848",
              "1844–1877",
              "1865–1898",
              "1890–1945",
              "1945–1980",
              "1980–Present",
            ),
          ),
          subject(
            "AP Computer Science A",
            "chip",
            units(
              "Primitive Types",
              "Using Objects",
              "Boolean Expressions and If Statements",
              "Iteration",
              "Writing Classes",
              "Array",
              "ArrayList",
              "2D Array",
              "Inheritance",
              "Recursion",
            ),
          ),
          subject(
            "AP Statistics",
            "analytics",
            units(
              "Exploring One-Variable Data",
              "Exploring Two-Variable Data",
              "Collecting Data",
              "Probability, Random Variables and Probability Distributions",
              "Sampling Distributions",
              "Inference for Categorical Data: Proportions",
              "Inference for Quantitative Data: Means",
              "Inference for Categorical Data: Chi-Square",
              "Inference for Quantitative Data: Slopes",
            ),
          ),
        ],
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Pure readers — generic over the table, blind to any board's identity */
/* ------------------------------------------------------------------ */

export const boardById = (id: string): BoardPreset | undefined =>
  BOARD_PRESETS.find((b) => b.id === id);

export const programmeById = (boardId: string, programmeId: string): PresetProgramme | undefined =>
  boardById(boardId)?.programmes.find((p) => p.id === programmeId);

/** One node in a flattened seed plan, ready to be written as an ordinary row. */
export type SeedNode = {
  readonly name: string;
  readonly kind: NodeKind;
  readonly marks: number | null;
  /** Index into the same array, or `null` for a node directly under the subject. */
  readonly parentIndex: number | null;
  readonly planningUnit: boolean;
};

export type SeedSubject = {
  readonly name: string;
  readonly icon: string;
  readonly nodes: readonly SeedNode[];
};

/**
 * Flatten a preset into the rows a repository would write (`P2-S-02`).
 *
 * WHICH NODES ARE PLANNING UNITS (`P2-S-04`, `P2-S-07`). The default is the
 * `chapter`-kind node; where a subject has none — Cambridge's syllabi are units
 * of learning objectives, IB's are themes — the LEAVES take the flag instead, so
 * every subject is loggable the moment it is seeded. This is computed per
 * subject, not globally, because one board legitimately mixes both shapes.
 *
 * The flag is a starting position and nothing more: `P2-S-07` lets the student
 * move it at any time, and because every statistic is derived on read
 * (`P2-S-47`) moving it rewrites no history — the same sessions simply
 * re-aggregate at the new level.
 */
export function seedPlan(programme: PresetProgramme): readonly SeedSubject[] {
  return programme.subjects.map((s) => {
    const flat: {
      name: string;
      kind: NodeKind;
      marks: number | null;
      parentIndex: number | null;
    }[] = [];
    const hasChild = new Set<number>();

    const walk = (nodes: readonly PresetNode[], parentIndex: number | null) => {
      for (const n of nodes) {
        const index = flat.length;
        if (parentIndex !== null) hasChild.add(parentIndex);
        flat.push({
          name: n.name,
          kind: n.kind,
          marks: n.marks ?? null,
          parentIndex,
        });
        if (n.children && n.children.length > 0) walk(n.children, index);
      }
    };
    walk(s.nodes, null);

    const anyChapter = flat.some((n) => n.kind === "chapter");
    return {
      name: s.name,
      icon: s.icon ?? "note",
      nodes: flat.map((n, i) => ({
        ...n,
        planningUnit: anyChapter ? n.kind === "chapter" : !hasChild.has(i),
      })),
    };
  });
}

/** How much a programme will create, for the confirmation readout before it does. */
export function seedSize(programme: PresetProgramme): {
  readonly subjects: number;
  readonly nodes: number;
  readonly planningUnits: number;
} {
  const plan = seedPlan(programme);
  return {
    subjects: plan.length,
    nodes: plan.reduce((n, s) => n + s.nodes.length, 0),
    planningUnits: plan.reduce((n, s) => n + s.nodes.filter((x) => x.planningUnit).length, 0),
  };
}
