/**
 * Single source of truth for every word, link and number on the site.
 * Edit this file to update the portfolio; components only render what is here.
 *
 * Rule: everything in this file must be true. If you want to add something you
 * can't back up yet, leave it as a `TODO:` comment instead of inventing it.
 */

export type ObjectId = "monogram" | "braces" | "database" | "lock" | "lens";

export type Link = { label: string; href: string };

export type Stat = { value: string; label: string };

export type ProjectSlug = "maplepath" | "pomodoro" | "artboard";

export type Project = {
  slug: ProjectSlug;
  title: string;
  category: string;
  status: string;
  summary: string;
  stack: string[];
  links: { github: string; demo: string };
  /** Clay object from the hero that "docks" into this project. */
  object?: ObjectId;
  /** TODO: add a screenshot or short video (put the file in /public/projects). */
  preview: { src: string; alt: string; width: number; height: number } | null;
  /** Content for the /work/[slug] "Architecture & Specs" page. */
  specs: {
    stats: Stat[];
    features: string[];
    architecture: string;
    challenges: string[];
    testing: string;
    takeaway: string;
  };
};

export const site = {
  url: "https://esthertran.dev",
  name: "Esther Tran",
  role: "CS Student & Junior Software Engineer",
  footerRole: "Junior Software Engineer",
  availability: "Actively seeking Summer 2027 Software Engineering Internships",
  valueStatement:
    "Fourth-year Computer Science student who writes clean, typed and well-tested code that scales predictably, from retrieval pipelines to two-factor auth.",
  bio: "I'm a fourth-year Computer Science student with a strong foundation in data structures, algorithms and web systems. I care deeply about writing clean, typed and well-tested code that scales predictably. When I'm not coding, you'll find me practicing LeetCode patterns or reading engineering postmortems.",
  location: "Calgary, AB, Canada",
  workPreference: "Open to remote or relocation",
  responseNote: "I check email daily",
  email: "thimytuyen.tran@ucalgary.ca",
  resume: "/Esther_Tran_Resume.pdf",
  socials: {
    github: {
      label: "github.com/estherdev03",
      href: "https://github.com/estherdev03",
    },
    linkedin: {
      label: "linkedin.com/in/esthertran",
      href: "https://www.linkedin.com/in/esthertran",
    },
  },
  seo: {
    title: "Esther Tran",
    description:
      "Esther Tran is a fourth-year Computer Science student at the University of Calgary seeking Summer 2027 software engineering internships. Full-stack TypeScript and Python, RAG retrieval, and secure auth.",
  },
} as const;

export const heroStats: Stat[] = [
  { value: "3.76", label: "GPA" },
  { value: "Dean's Honors", label: "List 2023–2025" },
  { value: "+0.108", label: "NDCG@10 · MaplePath" },
  { value: "3", label: "full-stack projects, live demos" },
];

export const nav: Link[] = [
  { label: "Work", href: "#work" },
  { label: "Principles", href: "#principles" },
  { label: "Skills", href: "#skills" },
  { label: "Education", href: "#education" },
  { label: "Contact", href: "#contact" },
];

/* ------------------------------------------------------------------------ */
/* Projects                                                                 */
/* ------------------------------------------------------------------------ */

export const projects: Record<ProjectSlug, Project> = {
  maplepath: {
    slug: "maplepath",
    title: "MaplePath",
    category: "AI & RAG",
    status: "Featured case study",
    summary: "An auditable Express Entry immigration assistant for Canada.",
    stack: [
      "Python 3.12",
      "LangGraph",
      "FastAPI",
      "pgvector",
      "PostgreSQL",
      "OpenAI",
      "Cohere Rerank (benchmarked)",
      "Next.js",
      "Docker",
      "pytest",
    ],
    links: {
      github: "https://github.com/estherdev03/MaplePath",
      demo: "https://maple-path-black.vercel.app",
    },
    object: "lens",
    preview: null, // TODO: add a MaplePath screenshot or demo video
    specs: {
      stats: [
        { value: "4 pipelines · 300 labels", label: "Retrieval benchmark" },
        { value: "7-node LangGraph", label: "Orchestration" },
        { value: "100% auditable CRS", label: "Scoring engine" },
      ],
      features: [
        "Architected a LangGraph agent workflow with typed state that routes intake through LLM extraction, user confirmation, NOC retrieval and classification, CRS and eligibility scoring, and personalized advice.",
        "Implemented and benchmarked 4 retrieval pipelines (BM25, pgvector, Reciprocal Rank Fusion, Cohere-reranked hybrid) over 516 NOC 2021 groups on 300 labelled job descriptions.",
        "Shipped the measured winner, pgvector semantic search: 0.609 NDCG@10 and a 99% top-10 hit rate, +0.108 over keyword search (0.501) and ahead of the reranked hybrid (0.583).",
        "Engineered a 100% deterministic, auditable rule engine with Pydantic for CRS points, language conversions (IELTS, CELPIP, PTE, TEF, TCF to CLB), and FSW 67-point grid checks, with 100% test coverage of the CRS and API modules.",
        "Shipped a responsive Next.js frontend with live interactive CRS simulation and NOC code exploration.",
      ],
      architecture:
        "Decouples probabilistic AI capabilities from regulatory immigration rules. The FastAPI backend orchestrates a LangGraph state machine: unstructured user text is parsed into typed Pydantic models with constrained field extraction; after the user confirms the profile, candidate NOC 2021 job unit groups are retrieved via pgvector semantic search; the LLM chooses strictly among those official candidate groups to prevent hallucinations; pure Python rule engines deterministically calculate CRS points and eligibility; and a final LLM step turns the computed results into personalized advice.",
      challenges: [
        "Eliminating LLM hallucination of non-existent Canadian NOC job codes, resolved by passing candidate context strictly from the retrieval layer and forcing the model to select from candidates.",
        "Handling official language test score conversions across 5 testing systems (IELTS, CELPIP, PTE, TEF, TCF) into Canadian Language Benchmarks (CLB / NCLC).",
        "Choosing the retrieval method by evidence rather than assumption: benchmarked BM25, pgvector, RRF and a Cohere-reranked hybrid on 300 labelled job descriptions with NDCG@10 and hit rate. The simpler pgvector search (0.609) beat the reranked hybrid (0.583), so it shipped; runs are cached by the labels file's hash to stay within Cohere's rate limits.",
      ],
      testing:
        "195 pytest tests mirroring the backend architecture, covering graph routing, deterministic CRS point conversions, eligibility rules, the API layer and the retrieval benchmark, with 94% backend coverage and 100% coverage of the CRS and API modules.",
      takeaway:
        "Modern agentic workflow patterns with LangGraph, the value of measuring retrieval quality before choosing a method (the simpler vector search beat a reranked hybrid), and the practice of isolating AI reasoning from auditable deterministic business logic.",
    },
  },
  pomodoro: {
    slug: "pomodoro",
    title: "Pomodoro App",
    category: "Backend & Security",
    status: "Production deployed",
    summary:
      "Full-stack focus-session tracker with TOTP two-factor authentication, Google and GitHub OAuth2, and a NestJS API behind a Next.js proxy.",
    stack: [
      "TypeScript",
      "Next.js",
      "React",
      "NestJS",
      "PostgreSQL",
      "TypeORM",
      "Docker",
      "Zustand",
      "TailwindCSS",
      "PassportJS",
    ],
    links: {
      github: "https://github.com/estherdev03/pomodoro-app",
      demo: "https://pomodoro-murex-beta.vercel.app",
    },
    object: "lock",
    preview: null, // TODO: add a Pomodoro App screenshot or demo video
    specs: {
      stats: [
        { value: "2FA (TOTP) + OAuth2", label: "Authentication" },
        { value: "17 REST endpoints", label: "NestJS API" },
        { value: "httpOnly cookie proxy", label: "Next.js BFF layer" },
      ],
      features: [
        "Developed a modular NestJS 11 backend with TypeORM, PostgreSQL migrations, and Docker Compose for reproducible local and containerized development.",
        "Engineered authentication featuring bcrypt hashing, JWT access tokens, optional two-factor authentication (TOTP authenticator QR code generation and verification), and Google + GitHub OAuth2 strategies.",
        "Implemented the Pomodoro session lifecycle API (/pomodoro-session/start, /end, /current, /history) managing focus (25m), short breaks (5m) and long breaks (15m).",
        "Built a reactive Next.js 16 frontend with a Zustand store and React Hook Form + Zod client validation, backed by class-validator DTOs on the server.",
        "Deployed with the frontend on Vercel and the containerized backend + PostgreSQL on Railway.",
      ],
      architecture:
        "A decoupled client-server architecture. The NestJS backend provides modular services (auth, users, pomodoro-session) that talk to PostgreSQL through TypeORM entities. The Next.js frontend calls the API through a type-safe HTTP client with automatic token refreshing and Zustand global state.",
      challenges: [
        "Implementing the full TOTP lifecycle: secret generation, QR code generation, provisional secret verification and permanent activation.",
        "Synchronizing active session timers between client state and server records to prevent session loss on page refresh or network interruption.",
        "Managing cross-origin cookie authentication and OAuth callback redirection between the Vercel frontend and Railway backend domains.",
      ],
      testing:
        "Jest unit and e2e harness scaffolded for every NestJS module (auth, users, pomodoro-session), with a global ValidationPipe enforcing class-validator DTOs on all API payloads and Zod schemas validating auth forms on the client.",
      takeaway:
        "NestJS dependency-injection patterns, auth protocols (TOTP, OAuth2, JWT), and deploying full-stack containerized applications to cloud platforms.",
    },
  },
  artboard: {
    slug: "artboard",
    title: "Artboard",
    category: "Full Stack & Graphics",
    status: "Live interactive app",
    summary:
      "Browser design tool with a multi-layer canvas editor, Cloudinary asset storage, Google OAuth and PNG/JPEG export.",
    stack: [
      "React",
      "Vite",
      "Node.js",
      "Express",
      "MongoDB",
      "Mongoose",
      "TailwindCSS",
      "Cloudinary",
      "Passport.js",
      "html-to-image",
    ],
    links: {
      github: "https://github.com/estherdev03/artboard",
      demo: "https://artboard-navy.vercel.app",
    },
    preview: null, // TODO: add an Artboard screenshot or demo video
    specs: {
      stats: [
        { value: "Drag · resize · rotate", label: "Canvas editor" },
        { value: "17 REST endpoints", label: "Express 5 API" },
        { value: "3x PNG / JPEG", label: "Export" },
      ],
      features: [
        "Built a multi-layer canvas editor in React 19 with drag, resize and free rotation (atan2 angle around the element centre), plus per-element opacity, z-index, colour, font size/weight and image corner radius.",
        "Kept dragging smooth by mutating the element's DOM style on every mousemove and committing the final position to React state only on mouseup, avoiding a full canvas re-render per frame.",
        "Built an Express 5 media pipeline: multipart forms are parsed with formidable and pushed to Cloudinary server-side, so API secrets never reach the browser. Images are served with automatic format and quality (f_auto, q_auto), and stale thumbnails are deleted on every save.",
        "Rasterized the canvas with html-to-image for high-resolution (3x) PNG and JPEG export, plus auto-generated thumbnails on the dashboard's recent-designs carousel.",
        "Implemented email/password sign-up (bcrypt + JWT) alongside Google OAuth 2.0 via Passport.js, linking Google sign-ins to existing accounts by email.",
        "Deployed the Express API as a Vercel serverless function with a cached MongoDB Atlas connection promise to handle cold starts.",
      ],
      architecture:
        "A MERN app deployed as a single Vercel project: the Vite-built React 19 SPA is served statically, and the Express 5 app is exported as a serverless function behind an /api rewrite. A middleware awaits a cached MongoDB connection promise before any route runs, so cold starts don't fail. The editor holds the design as an array of components (frame, shapes, text, images), each with position, size, rotation, opacity and z-index. Saving sends that array as JSON plus an html-to-image thumbnail in one multipart request; the server uploads the thumbnail to Cloudinary and stores both on the Mongoose Design document. Templates are cloned into a new user design on selection.",
      challenges: [
        "Keeping drag and resize smooth on a React canvas: pointer moves update the element's inline style directly, and the final coordinates are written back to component state on mouseup.",
        "Getting the Express API working as a Vercel serverless function: fixed duplicate /api prefixes, cold-start database errors (solved with a shared connection promise), and HTML error pages (replaced with a JSON error handler for /api routes).",
        "Renamed the project from “MERN Canva” to Artboard and removed all third-party brand assets after a corporate web filter flagged the deployed site as possible brand impersonation.",
      ],
      testing:
        "No automated test suite yet. Auth (email and Google OAuth redirects), save/load round-trips, template cloning and PNG/JPEG export were verified manually against the deployed app, and a /api/ping health-check endpoint confirms the serverless API is reachable after each deploy.",
      takeaway:
        "Managing interactive canvas state in React without per-frame re-renders, keeping cloud media credentials server-side, and adapting a long-running Express server to serverless hosting.",
    },
  },
};

/** The MaplePath scroll story (Chapter 1). */
export const maplePathStory = {
  problem: {
    title: "Problem",
    body: "Express Entry rules are precise, but people describe their jobs and test scores in messy free text. An assistant has to understand that text without ever guessing at points or job codes.",
  },
  architecture: {
    title: "Architecture",
    body: "LangGraph orchestrates the flow. The LLM only extracts, picks from retrieved candidates and explains; every point is computed by a deterministic, tested Python engine.",
  },
  results: {
    title: "Results",
    body: "I benchmarked 4 retrieval pipelines on 300 labelled job descriptions over 516 NOC 2021 groups and shipped the measured winner.",
    headline: { from: 0.501, to: 0.609, delta: "+0.108", metric: "NDCG@10" },
    hitRate: "99% top-10 hit rate",
    bars: [
      { label: "BM25 keyword", value: 0.501 },
      { label: "Cohere-reranked hybrid", value: 0.583 },
      { label: "pgvector (shipped)", value: 0.609, winner: true },
    ],
    footnote: "Reciprocal Rank Fusion was also benchmarked.",
  },
  stack: {
    title: "Stack",
    body: "Typed end to end, containerized, and covered by 195 pytest tests (94% backend coverage).",
  },
  /** Simplified workflow for the animated diagram. */
  diagram: [
    { id: "intake", label: "Intake", kind: "io" },
    { id: "extract", label: "Extract", sub: "LLM → Pydantic", kind: "llm" },
    { id: "confirm", label: "Confirm", sub: "user", kind: "io" },
    { id: "retrieve", label: "Retrieve", sub: "pgvector · NOC", kind: "data" },
    {
      id: "classify",
      label: "Classify",
      sub: "LLM picks candidate",
      kind: "llm",
    },
    { id: "score", label: "Score", sub: "deterministic CRS", kind: "rule" },
    { id: "advise", label: "Advise", sub: "LLM", kind: "llm" },
  ],
} as const;

/* ------------------------------------------------------------------------ */
/* How I think                                                              */
/* ------------------------------------------------------------------------ */

export const principles = [
  {
    title: "Robustness",
    tagline: "Type safety & defensive engineering",
    body: "I use TypeScript and strict typing (Pydantic / Zod) to catch boundary bugs at compile time and make complex systems self-documenting for the team.",
    tags: ["TypeScript", "Pydantic", "Zod"],
    tone: "lavender",
  },
  {
    title: "Efficiency",
    tagline: "Performance & algorithmic rigor",
    body: "Whether it's retrieval ranking, database indexing or state machines, I consider resource limits and asymptotic complexity, and I measure before I optimize.",
    tags: ["Big-O", "Indexing", "Benchmarks"],
    tone: "peach",
  },
  {
    title: "Maintainability",
    tagline: "Clean architecture, decoupled logic",
    body: "I keep business rules deterministic and decoupled from probabilistic models or third-party I/O, so every calculation is explainable and testable.",
    tags: ["Clean architecture", "Pure functions"],
    tone: "mint",
  },
  {
    title: "Growth mindset",
    tagline: "Curiosity & ownership",
    body: "As an aspiring junior engineer, my strength is diving into unfamiliar frameworks, reading source code and building working systems from scratch.",
    tags: ["Curiosity", "Ownership"],
    tone: "butter",
  },
] as const;

export const commits = [
  { type: "feat", message: "ship small, iterate often" },
  { type: "fix", message: "root cause over quick patches" },
  { type: "test", message: "break it before users do" },
  { type: "perf", message: "measure first, optimize second" },
  { type: "docs", message: "comment the why, not the what" },
  { type: "chore", message: "leave it cleaner than I found it" },
] as const;

/* ------------------------------------------------------------------------ */
/* Toolkit                                                                  */
/* ------------------------------------------------------------------------ */

export const toolkit = [
  {
    group: "Languages",
    tone: "lavender",
    items: ["TypeScript", "JavaScript", "Python"],
  },
  {
    group: "Frontend",
    tone: "peach",
    items: ["React", "Next.js", "Vite", "TailwindCSS"],
  },
  {
    group: "Backend & Databases",
    tone: "mint",
    items: [
      "Node.js",
      "NestJS",
      "Express",
      "FastAPI",
      "SQLAlchemy",
      "MongoDB",
      "PostgreSQL",
    ],
  },
  {
    group: "DevOps & Tools",
    tone: "butter",
    items: ["Git / GitHub", "Docker", "Linux / Unix shell", "Postman"],
  },
  {
    group: "Fundamentals",
    tone: "lavender",
    items: ["Data Structures & Algorithms", "Object-Oriented Design"],
  },
] as const;

/* ------------------------------------------------------------------------ */
/* Education                                                                */
/* ------------------------------------------------------------------------ */

export const education = {
  school: "University of Calgary",
  degree: "B.Sc. Computer Science",
  minor: "Minor in Mathematics",
  gpa: "3.76 / 4.0",
  graduation: "Expected May 2027",
  year: "4th year",
  honors: [
    { title: "Dean's Honors List", year: "2023–2025" },
    { title: "Weeratne Memorial Scholarship", year: "2024" },
    { title: "President's Admission Scholarship", year: "2022" },
  ],
  coursework: [
    { code: "CPSC 331", name: "Data Structures & Algorithms" },
    { code: "CPSC 413", name: "Design & Analysis of Algorithms" },
    { code: "CPSC 351", name: "Theoretical Foundations of CS" },
    { code: "CPSC 449", name: "Programming Paradigms" },
    { code: "CPSC 457", name: "Operating Systems" },
    { code: "CPSC 471", name: "Database Management Systems" },
    { code: "CPSC 526", name: "Network Systems Security" },
    { code: "CPSC 544", name: "Machine Learning" },
  ],
} as const;

/* ------------------------------------------------------------------------ */
/* What's next                                                              */
/* ------------------------------------------------------------------------ */

export const learning = {
  intro:
    "Self-directed learning I'm doing now, outside of coursework and projects. This is study, not production experience.",
  tracks: [
    {
      title: "AWS cloud",
      items: ["ECS", "Lambda", "S3", "DynamoDB", "IAM / VPC"],
      tone: "peach",
    },
    {
      title: "Distributed systems",
      items: ["Raft", "CAP theorem", "Sharding", "Kafka / SQS"],
      tone: "mint",
    },
    {
      title: "System design",
      items: ["DDD", "Microservices", "gRPC / Protobuf", "Resilience patterns"],
      tone: "lavender",
    },
  ],
  habits: ["Practicing LeetCode patterns", "Reading engineering postmortems"],
} as const;

export type Tone = "lavender" | "peach" | "mint" | "butter";

/* ------------------------------------------------------------------------ */
/* Robot home page                                                          */
/* ------------------------------------------------------------------------ */

/** Sections of the home page, in order (also used by the nav and the side rail). */
export const homeNav: Link[] = [
  { label: "About", href: "#intro" },
  { label: "Stack", href: "#stack" },
  { label: "Projects", href: "#projects" },
  { label: "Education", href: "#education" },
  { label: "Contact", href: "#contact" },
];

/** Prompts typed out in the intro box, one after another. */
export const heroPrompts = [
  "Build a RAG assistant for Canada's Express Entry system.",
  "Add TOTP two-factor auth and OAuth2 to a NestJS API.",
  "Ship a multi-layer canvas editor in React.",
  "Find a Summer 2027 software engineering intern.",
] as const;

/** The short list beside the intro box. */
export const focusAreas = [
  "Full-stack web",
  "AI & RAG systems",
  "Backend & security",
] as const;

/** Project order in the slider. */
export const projectOrder: ProjectSlug[] = [
  "maplepath",
  "pomodoro",
  "artboard",
];

/** One-line proof point per project, shown under its description (taken from `specs` above). */
export const projectHighlights: Record<ProjectSlug, string> = {
  maplepath: "+0.108 NDCG@10 over keyword search · 99% top-10 hit rate",
  pomodoro: "17 REST endpoints · TOTP 2FA + Google / GitHub OAuth2",
  artboard: "17 REST endpoints · 3x PNG / JPEG export",
};
