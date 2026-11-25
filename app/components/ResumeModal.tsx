"use client";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { MdOutlineClose, MdOutlineFileDownload } from "react-icons/md";

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mt-4 mb-1.5 border-b-[1.5px] border-[#1f3864] pb-0.5 text-[15px] font-bold uppercase text-[#1f3864]">
    {children}
  </h2>
);

const Bullets = ({ items }: { items: React.ReactNode[] }) => (
  <ul className="ml-4 list-none">
    {items.map((item, i) => (
      <li
        key={i}
        className="relative pl-3 before:absolute before:left-0 before:content-['•']"
      >
        {item}
      </li>
    ))}
  </ul>
);

const ResumeLink = ({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) => (
  <a
    href={href}
    target="_blank"
    rel="noreferrer"
    className="text-[#0563c1] underline not-italic"
  >
    {children}
  </a>
);

const Project = ({
  title,
  date,
  stack,
  source,
  demo,
  bullets,
}: {
  title: string;
  date: string;
  stack: string;
  source: string;
  demo: string;
  bullets: React.ReactNode[];
}) => (
  <div className="mb-2">
    <div className="flex flex-wrap justify-between gap-x-4">
      <span className="font-bold">{title}</span>
      <span className="font-bold">{date}</span>
    </div>
    <div className="italic">
      {stack} | <ResumeLink href={source}>Source</ResumeLink> |{" "}
      <ResumeLink href={demo}>Live Demo</ResumeLink>
    </div>
    <Bullets items={bullets} />
  </div>
);

const ResumeModal = ({ closeModal }: { closeModal: () => void }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.classList.add("overflow-hidden");
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("overflow-hidden");
    };
  }, [closeModal]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-0 sm:p-6"
      onClick={(e) => {
        if (e.target == e.currentTarget) {
          closeModal();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Resume"
        className="w-full max-w-232 h-full sm:h-auto max-h-full sm:max-h-[92vh] bg-[#111] border border-[#333] rounded-none sm:rounded-2xl flex flex-col overflow-hidden animate-[et-in_.22s_ease-out]"
      >
        <div className="px-5 py-3 bg-[#111] border-b border-neutral-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400"></span>
            <span className="text-sm font-medium text-neutral-50 truncate">
              Esther Tran&apos;s Resume
            </span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/Esther_Tran_Resume.pdf"
              download="Esther_Tran_Resume.pdf"
              className="flex items-center gap-2 bg-neutral-50 px-3.5 h-9 text-neutral-950 rounded-[10px] text-sm font-medium cursor-pointer hover:bg-neutral-200 transition-colors"
            >
              <MdOutlineFileDownload className="text-lg" />
              <span className="whitespace-nowrap">Download Resume</span>
            </a>
            <button
              aria-label="Close"
              className="w-9 h-9 shrink-0 flex items-center justify-center border border-[#333] rounded-[10px] text-neutral-300 text-lg cursor-pointer hover:bg-neutral-800 hover:text-white transition-colors"
              onClick={closeModal}
            >
              <MdOutlineClose />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto bg-[#111] p-3 sm:p-6">
          <article className="mx-auto max-w-[8.5in] bg-white px-[clamp(16px,6vw,64px)] py-[clamp(20px,5vw,48px)] font-[Arial,Helvetica,sans-serif] text-[13px] leading-[1.35] text-black shadow-xl">
            {/* Header */}
            <header className="text-center">
              <h1 className="text-[28px] font-bold tracking-wide text-[#1f3864]">
                ESTHER TRAN
              </h1>
              <div>
                Calgary, AB (open to remote/relocation) | (587) 830-6106 |{" "}
                <ResumeLink href="mailto:thimytuyen.tran@ucalgary.ca">
                  thimytuyen.tran@ucalgary.ca
                </ResumeLink>
              </div>
              <div>
                <ResumeLink href="https://www.linkedin.com/in/esthertran">
                  linkedin.com/in/esthertran
                </ResumeLink>{" "}
                |{" "}
                <ResumeLink href="https://github.com/estherdev03">
                  github.com/estherdev03
                </ResumeLink>{" "}
                |{" "}
                <ResumeLink href="https://esthertran.dev">
                  esthertran.dev
                </ResumeLink>
              </div>
            </header>

            <SectionTitle>Highlights of Qualifications</SectionTitle>
            <Bullets
              items={[
                <>
                  <b>Full-Stack Development:</b> Designed, built and deployed 3
                  production web applications end to end with TypeScript,
                  React/Next.js, NestJS, Express and FastAPI, shipping frontends
                  on Vercel, containerized backends on Railway and a serverless
                  Express API on Vercel.
                </>,
                <>
                  <b>AI &amp; Information Retrieval:</b> Built a RAG pipeline
                  over 516 NOC occupation groups that improved ranking quality
                  by +0.108 NDCG@10 over keyword search, chosen from 4
                  approaches benchmarked on 300 labelled job descriptions.
                </>,
                <>
                  <b>Application Security:</b> Implemented JWT, bcrypt, TOTP
                  two-factor authentication, Google/GitHub OAuth2 and an
                  httpOnly-cookie BFF proxy, backed by coursework in Network
                  Systems Security.
                </>,
                <>
                  <b>Code Quality:</b> Writes strictly typed, testable code
                  (TypeScript, Pydantic, Zod) with automated test suites (195
                  pytest tests, 94% backend coverage) to catch defects before
                  production.
                </>,
              ]}
            />

            <SectionTitle>Education</SectionTitle>
            <div className="flex flex-wrap justify-between gap-x-4">
              <span className="font-bold">
                Bachelor of Science in Computer Science, Minor in Mathematics
              </span>
              <span className="font-bold">Expected graduation: May 2027</span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-4">
              <span className="italic">University of Calgary, Calgary, AB</span>
              <span className="font-bold">GPA: 3.76/4.00</span>
            </div>
            <Bullets
              items={[
                <>
                  <b>Awards:</b> Dean&apos;s Honours List (2023-2025), Weeratne
                  Memorial Scholarship (2024), President&apos;s Admission
                  Scholarship (2022)
                </>,
                <>
                  <b>Relevant Courses:</b> Data Structures &amp; Algorithms,
                  Design &amp; Analysis of Algorithms, Operating Systems,
                  Database Management Systems, Network Systems Security, Machine
                  Learning
                </>,
              ]}
            />

            <SectionTitle>Technical Skills</SectionTitle>
            <Bullets
              items={[
                <>
                  <b>Languages:</b> TypeScript, JavaScript, Python, SQL
                </>,
                <>
                  <b>Frontend:</b> React, Next.js, Tailwind CSS, Zustand, React
                  Hook Form, Zod, Vite
                </>,
                <>
                  <b>Backend &amp; AI:</b> Node.js, NestJS, Express, FastAPI,
                  LangGraph, REST APIs, OAuth2/JWT
                </>,
                <>
                  <b>Databases:</b> PostgreSQL, pgvector, MongoDB, TypeORM,
                  SQLAlchemy
                </>,
                <>
                  <b>DevOps &amp; Tools:</b> Git/GitHub, Docker, Docker Compose,
                  Jest, Linux, Vercel, Railway, pytest, Postman
                </>,
              ]}
            />

            <SectionTitle>Projects</SectionTitle>
            <Project
              title="MaplePath - AI Express Entry Immigration Assistant"
              date="Jun 2026 - Present"
              stack="Python, FastAPI, LangGraph, OpenAI, PostgreSQL/pgvector, Next.js, Docker, pytest"
              source="https://github.com/estherdev03/MaplePath"
              demo="https://maple-path-black.vercel.app"
              bullets={[
                "Architected a LangGraph agent workflow with typed state that routes intake through LLM extraction, user confirmation, NOC retrieval and classification, CRS and eligibility scoring, and personalized advice.",
                "Implemented and benchmarked 4 retrieval pipelines (BM25, pgvector, Reciprocal Rank Fusion, Cohere-reranked hybrid) over 516 NOC 2021 groups on 300 labelled job descriptions, then shipped pgvector semantic search (0.609 NDCG@10, 99% top-10 hit rate), +0.108 over keyword search (0.501) and ahead of the hybrid (0.583).",
                "Engineered a 100% deterministic Pydantic rule engine for CRS scoring, the FSW 67-point grid and 5 language-test-to-CLB conversions, with 100% test coverage of the CRS and API modules.",
              ]}
            />
            <Project
              title="Pomodoro App - Productivity & Session Tracking Platform"
              date="Feb 2026 - Mar 2026"
              stack="TypeScript, NestJS, TypeORM, PostgreSQL, Next.js, Zustand, Passport.js, Docker"
              source="https://github.com/estherdev03/pomodoro-app"
              demo="https://pomodoro-murex-beta.vercel.app"
              bullets={[
                "Developed a modular NestJS REST API with 17 endpoints, including a full session lifecycle (start, end, current, history), using TypeORM migrations and Docker Compose.",
                "Secured user accounts with bcrypt, JWT access tokens, optional TOTP two-factor authentication and Google/GitHub OAuth2 behind an httpOnly-cookie Backend-for-Frontend proxy.",
                "Built a Next.js frontend validated with React Hook Form + Zod and mirrored server-side DTOs, deployed to Vercel with the containerized API and PostgreSQL on Railway.",
              ]}
            />
            <Project
              title="Artboard - Browser-Based Graphic Design Tool"
              date="Feb 2026 - Mar 2026"
              stack="React, Node.js, Express, MongoDB/Mongoose, Tailwind CSS, Cloudinary API, Passport.js"
              source="https://github.com/estherdev03/artboard"
              demo="https://artboard-navy.vercel.app"
              bullets={[
                "Built a multi-layer canvas editor in React with real-time drag, resize, rotate, layering, font and colour controls, plus high-resolution PNG/JPEG export.",
                "Architected an Express media pipeline integrated with the Cloudinary API for image upload, asset management and optimized image delivery.",
                "Designed 6 Mongoose data models for users, designs and reusable templates and implemented JWT email/password and Google OAuth 2.0 login via Passport.js.",
              ]}
            />
          </article>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default ResumeModal;
