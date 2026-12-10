/**
 * Home page content, in the shapes the page's sections use.
 * Every fact comes from `content.ts` (the single source of truth), so edit that file first;
 * this file only arranges those facts into tiles, rows and cards.
 */
import {
  education,
  learning,
  projects,
  site,
  type ProjectSlug,
} from "./content";

export interface MarqueeTile {
  id: string;
  title: string;
  category: string;
  metric: string;
  stack: string;
  accent: string;
  pattern: "graph" | "rings" | "layers" | "conduit" | "grid" | "wave";
}

export interface ExpertiseItem {
  number: string;
  name: string;
  description: string;
  stack: string;
}

export interface ProjectItem {
  number: string;
  slug: ProjectSlug;
  category: string;
  /** Shown where a year would be: the project's status. */
  status: string;
  name: string;
  tagline: string;
  summary: string;
  architecture: readonly string[];
  stack: string;
  repoUrl: string;
  liveUrl: string;
  image: string;
  highlights: { label: string; value: string }[];
}

export const PORTFOLIO_PROFILE = {
  name: site.name,
  firstName: "esther",
  role: site.role,
  location: site.location,
  workPreference: site.workPreference,
  availability: site.availability,
  university: `${education.school} · ${education.degree} (Math Minor)`,
  gpa: education.gpa,
  honors:
    "Dean's Honor List (2023–2025) · Weeratne Memorial Scholarship · President's Admission Scholarship",
  coursework: education.coursework.map((c) => c.name).join(" · "),
  email: site.email,
  github: site.socials.github.href,
  linkedin: site.socials.linkedin.href,
  resume: site.resume,
  heroTagline:
    "a software engineer crafting resilient systems, ai pipelines & secure auth",
  aboutParagraph:
    "I'm a Computer Science student at the University of Calgary and full-stack software engineer focused on type-safe architecture, hybrid-search AI pipelines, and scalable backend APIs. From OAuth2 and TOTP security to semantic search and retrieval, I love building reliable software that feels alive. Let's build something incredible together!",
};

export const MARQUEE_ROW_1: MarqueeTile[] = [
  {
    id: "retrieval",
    title: "pgvector Retrieval",
    category: "MaplePath · AI & RAG",
    metric: "0.609 NDCG@10",
    stack: "Python · pgvector · FastAPI",
    accent: "#93C5FD",
    pattern: "graph",
  },
  {
    id: "auth",
    title: "TOTP 2FA + OAuth2",
    category: "Pomodoro · Security",
    metric: "Google & GitHub",
    stack: "NestJS · Passport · JWT",
    accent: "#C084FC",
    pattern: "rings",
  },
  {
    id: "canvas",
    title: "Multi-Layer Canvas",
    category: "Artboard · Graphics",
    metric: "Drag · Resize · Rotate",
    stack: "React 19 · TypeScript",
    accent: "#67E8F9",
    pattern: "layers",
  },
  {
    id: "media",
    title: "Cloudinary Pipeline",
    category: "Artboard · Media",
    metric: "Server-Side Uploads",
    stack: "Express 5 · formidable",
    accent: "#FDBA74",
    pattern: "conduit",
  },
  {
    id: "agent",
    title: "LangGraph Workflow",
    category: "MaplePath · Orchestration",
    metric: "7-Node Graph",
    stack: "Python · Pydantic · OpenAI",
    accent: "#BBCCD7",
    pattern: "grid",
  },
  {
    id: "tests",
    title: "195 pytest Tests",
    category: "MaplePath · Testing",
    metric: "94% Coverage",
    stack: "100% CRS & API modules",
    accent: "#F472B6",
    pattern: "wave",
  },
];

export const MARQUEE_ROW_2: MarqueeTile[] = [
  {
    id: "typed",
    title: "Typed Boundaries",
    category: "Robustness",
    metric: "Pydantic · Zod",
    stack: "TypeScript · class-validator",
    accent: "#BBCCD7",
    pattern: "grid",
  },
  {
    id: "data",
    title: "Data Modeling",
    category: "Databases",
    metric: "SQL & NoSQL",
    stack: "PostgreSQL · MongoDB · TypeORM",
    accent: "#93C5FD",
    pattern: "layers",
  },
  {
    id: "api",
    title: "REST APIs",
    category: "Backend Systems",
    metric: "17 Endpoints",
    stack: "NestJS · Express 5 · FastAPI",
    accent: "#FDBA74",
    pattern: "conduit",
  },
  {
    id: "deploy",
    title: "Containers & Deploys",
    category: "DevOps",
    metric: "Docker Compose",
    stack: "Vercel · Railway · Linux",
    accent: "#C084FC",
    pattern: "graph",
  },
  {
    id: "learning",
    title: "AWS Cloud",
    category: "Learning Now",
    metric: "Self-Directed Study",
    stack: learning.tracks[0].items.slice(0, 4).join(" · "),
    accent: "#67E8F9",
    pattern: "wave",
  },
  {
    id: "education",
    title: "CS & Math Minor",
    category: education.school,
    metric: `GPA ${education.gpa}`,
    stack: `${education.honors[0].title} · ${education.honors[0].year}`,
    accent: "#F472B6",
    pattern: "rings",
  },
];

export const EXPERTISE_ITEMS: ExpertiseItem[] = [
  {
    number: "01",
    name: "Full-Stack Web",
    description:
      "End-to-end TypeScript applications with React, Next.js, NestJS and Express: typed API clients, validated forms, global state, and deploys to Vercel and Railway.",
    stack: "TypeScript · React · Next.js · NestJS · Express",
  },
  {
    number: "02",
    name: "AI & RAG Systems",
    description:
      "LangGraph workflows where the LLM only extracts, picks from retrieved candidates and explains, while deterministic Python engines compute every result. I choose retrieval methods by benchmark, not assumption.",
    stack: "Python · LangGraph · FastAPI · pgvector · OpenAI",
  },
  {
    number: "03",
    name: "Backend & Security",
    description:
      "Modular APIs with TOTP two-factor authentication, Google and GitHub OAuth2, bcrypt + JWT, an httpOnly-cookie proxy, and cloud media credentials that never leave the server.",
    stack: "NestJS · PassportJS · PostgreSQL · MongoDB · Docker",
  },
  {
    number: "04",
    name: "Clean, Tested Code",
    description:
      "Strict typing at every boundary, business rules kept apart from models and third-party I/O, and measuring before optimizing. MaplePath ships with 195 pytest tests and 94% backend coverage.",
    stack: "Pydantic · Zod · pytest · Jest",
  },
  {
    number: "05",
    name: "Currently Learning",
    description: `${learning.intro} Right now: AWS cloud, distributed systems and system design.`,
    stack: learning.tracks.flatMap((t) => t.items.slice(0, 2)).join(" · "),
  },
];

const card = (
  number: string,
  slug: ProjectSlug,
  tagline: string,
  summary: string,
): ProjectItem => {
  const p = projects[slug];
  return {
    number,
    slug,
    category: p.category,
    status: p.status,
    name: p.title,
    tagline,
    summary,
    architecture: p.specs.features,
    stack: p.stack.join(" · "),
    repoUrl: p.links.github,
    liveUrl: p.links.demo,
    image: `/projects/${slug}.jpg`,
    highlights: p.specs.stats.map((s) => ({ label: s.label, value: s.value })),
  };
};

export const PROJECTS_DATA: ProjectItem[] = [
  card(
    "01",
    "maplepath",
    projects.maplepath.summary,
    "A LangGraph workflow turns free-text profiles into typed Pydantic models, retrieves NOC 2021 job groups with pgvector, and scores CRS points with a deterministic, fully tested rule engine.",
  ),
  card(
    "02",
    "pomodoro",
    "Focus-session tracker with TOTP 2FA and Google / GitHub OAuth2.",
    "A modular NestJS 11 API on PostgreSQL, behind a Next.js frontend proxy that keeps tokens in httpOnly cookies. Frontend on Vercel, containerized backend on Railway.",
  ),
  card(
    "03",
    "artboard",
    "A browser design tool with a multi-layer canvas editor.",
    "A React 19 editor with drag, resize and free rotation, an Express 5 pipeline that uploads to Cloudinary server-side, Google OAuth, and 3x PNG / JPEG export.",
  ),
];
