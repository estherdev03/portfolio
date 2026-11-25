"use client";
import TechTag from "./TechTag";
import ProjectCard from "./ProjectCard";
import Container from "./Container";
import SectionHeading from "./SectionHeading";
import ProjectDetailModal, { ProjectDetailProps } from "./ProjectDetailModal";
import { useEffect, useState } from "react";

export enum ProjectName {
  maplepath = "maplepath",
  pomodoro = "pomodoro",
  artboard = "artboard",
}

const Projects = () => {
  // ------ MaplePath -----
  const maplePathFeatures = (
    <>
      <li>
        Architected a LangGraph agent workflow with typed state that routes
        intake through LLM extraction, user confirmation, NOC retrieval and
        classification, CRS and eligibility scoring, and personalized advice.
      </li>
      <li>
        Implemented and benchmarked 4 retrieval pipelines (BM25, pgvector,
        Reciprocal Rank Fusion, Cohere-reranked hybrid) over 516 NOC 2021 groups
        on 300 labelled job descriptions.
      </li>
      <li>
        Shipped the measured winner, pgvector semantic search: 0.609 NDCG@10 and
        a 99% top-10 hit rate, +0.108 over keyword search (0.501) and ahead of
        the reranked hybrid (0.583).
      </li>
      <li>
        Engineered a 100% deterministic, auditable rule engine with Pydantic for
        CRS points, language conversions (IELTS, CELPIP, PTE, TEF, TCF to CLB),
        and FSW 67-point grid checks, with 100% test coverage of the CRS and API
        modules.
      </li>
      <li>
        Shipped a responsive Next.js frontend with live interactive CRS
        simulation and NOC code exploration.
      </li>
    </>
  );
  const maplePathTechTags = (
    <>
      <TechTag>Python 3.12</TechTag>
      <TechTag>LangGraph</TechTag>
      <TechTag>FastAPI</TechTag>
      <TechTag>pgvector</TechTag>
      <TechTag>PostgreSQL</TechTag>
      <TechTag>OpenAI</TechTag>
      <TechTag>NextJS</TechTag>
      <TechTag>Docker</TechTag>
      <TechTag>pytest</TechTag>
    </>
  );
  const maplePathBenchmark = (
    <>
      <div className="highlight-tile">
        <div>+0.108 NDCG@10</div>
        <div>vs. keyword search</div>
      </div>
      <div className="highlight-tile">
        <div>LangGraph State</div>
        <div>Orchestration</div>
      </div>
      <div className="highlight-tile">
        <div>100% Auditable CRS</div>
        <div>Scoring engine</div>
      </div>
    </>
  );
  // ------ Pomodoro -----
  const pomodoroFeatures = (
    <>
      <li>
        Developed a modular NestJS 11 backend with TypeORM, PostgreSQL
        migrations, and Docker Compose for reproducible local and containerized
        development.
      </li>
      <li>
        Engineered enterprise authentication featuring bcrypt hashing, JWT
        access tokens, optional Two-Factor Authentication (TOTP authenticator
        app QR code generation and verification), and Google + GitHub OAuth2
        strategies.
      </li>
      <li>
        Implemented Pomodoro session lifecycle API (/pomodoro-session/start,
        /end, /current, /history) managing focus (25m), short breaks (5m), and
        long breaks (15m).
      </li>
      <li>
        Built reactive Next.js 16 frontend with Zustand state store, React Hook
        Form + Zod client validation, backed by class-validator DTOs on the
        server.
      </li>
      <li>
        Deployed distributed production architecture with frontend hosted on
        Vercel and containerized backend + PostgreSQL on Railway.
      </li>
    </>
  );
  const pomodoroTechTags = (
    <>
      <TechTag>TypeScript</TechTag>
      <TechTag>NextJS</TechTag>
      <TechTag>React</TechTag>
      <TechTag>NestJS</TechTag>
      <TechTag>PostgreSQL</TechTag>
      <TechTag>TypeORM</TechTag>
      <TechTag>Docker</TechTag>
      <TechTag>2FA (TOTP)</TechTag>
      <TechTag>Zustand</TechTag>
      <TechTag>TailwindCSS</TechTag>
      <TechTag>PassportJS</TechTag>
    </>
  );
  const pomodoroBenchmark = (
    <>
      <div className="highlight-tile">
        <div>17 REST Endpoints</div>
        <div>NestJS API</div>
      </div>
      <div className="highlight-tile">
        <div>httpOnly Cookie Proxy</div>
        <div>Next.js BFF Layer</div>
      </div>
      <div className="highlight-tile">
        <div>25 / 5 / 15 min</div>
        <div>Session Lifecycle</div>
      </div>
    </>
  );
  // ------ Artboard -----
  const artboardFeatures = (
    <>
      <li>
        Built a multi-layer canvas editor in React 19 with drag, resize, and
        free rotation (atan2 angle around the element centre), plus per-element
        opacity, z-index, colour, font size/weight, and image corner radius.
      </li>
      <li>
        Kept dragging smooth by mutating the element&apos;s DOM style on every
        mousemove and committing the final position to React state only on
        mouseup, avoiding a full canvas re-render per frame.
      </li>
      <li>
        Built an Express 5 media pipeline: multipart forms are parsed with
        formidable and pushed to Cloudinary server-side, so API secrets never
        reach the browser. Images are served with automatic format and quality
        (f_auto, q_auto), and stale design thumbnails are deleted on every save.
      </li>
      <li>
        Rasterized the canvas with html-to-image for high-resolution (3x) PNG
        and JPEG export, plus auto-generated thumbnails shown on the
        dashboard&apos;s recent-designs carousel.
      </li>
      <li>
        Implemented email/password sign-up (bcrypt + JWT) alongside Google OAuth
        2.0 via Passport.js, linking Google sign-ins to existing accounts by
        email.
      </li>
      <li>
        Deployed the Express API as a Vercel serverless function with a cached
        MongoDB Atlas connection promise to handle cold starts.
      </li>
    </>
  );
  const artboardTechTags = (
    <>
      <TechTag>React</TechTag>
      <TechTag>Vite</TechTag>
      <TechTag>NodeJS</TechTag>
      <TechTag>Express</TechTag>
      <TechTag>MongoDB</TechTag>
      <TechTag>Mongoose</TechTag>
      <TechTag>TailwindCSS</TechTag>
      <TechTag>Cloudinary API</TechTag>
      <TechTag>PassportJS</TechTag>
      <TechTag>html-to-image</TechTag>
    </>
  );
  const artboardBenchmark = (
    <>
      <div className="highlight-tile">
        <div>Drag · Resize · Rotate</div>
        <div>Canvas Editor</div>
      </div>
      <div className="highlight-tile">
        <div>17 REST Endpoints</div>
        <div>Express 5 API</div>
      </div>
      <div className="highlight-tile">
        <div>3x PNG / JPEG</div>
        <div>Export</div>
      </div>
    </>
  );

  // Project Detail List for Project Detail Modal
  const ProjectsDetailList: {
    maplepath: ProjectDetailProps;
    pomodoro: ProjectDetailProps;
    artboard: ProjectDetailProps;
  } = {
    maplepath: {
      main_tag: "AI & RAG",
      secondary_tag: "Featured Architecture",
      title: "MaplePath AI",
      description: `Production AI Express Entry assistant: LangGraph multi-step
          orchestration, benchmark-selected pgvector retrieval, and
          deterministic CRS scoring`,
      techTags: maplePathTechTags,
      category: (
        <>
          <div className="stat-tile">
            <div>4 Pipelines · 300 Labels</div>
            <div>Retrieval Benchmark</div>
          </div>
          <div className="stat-tile">
            <div>7-Node LangGraph</div>
            <div>Orchestration</div>
          </div>
          <div className="stat-tile">
            <div>100% Auditable CRS</div>
            <div>Scoring Engine</div>
          </div>
        </>
      ),
      architect: ` Decouples probabilistic AI capabilities from regulatory immigration
            rules. The FastAPI backend orchestrates a LangGraph state machine:
            unstructured user text is parsed into typed Pydantic models with
            constrained field extraction; after the user confirms the profile,
            candidate NOC 2021 job unit groups are retrieved via pgvector
            semantic search; the LLM chooses strictly among those official
            candidate groups to prevent hallucinations; pure Python rule
            engines deterministically calculate CRS points and eligibility; and
            a final LLM step turns the computed results into personalized
            advice.`,
      technical: (
        <>
          <li>
            Eliminating LLM hallucination of non-existent Canadian NOC job codes
            (resolved by passing candidate context strictly from the retrieval
            layer and forcing the model to select from candidates).
          </li>
          <li>
            Handling complex official language test score conversions across 5
            distinct testing systems (IELTS, CELPIP, PTE, TEF, TCF) into
            Canadian Language Benchmarks (CLB / NCLC).
          </li>
          <li>
            Choosing the retrieval method by evidence rather than assumption:
            benchmarked BM25, pgvector, RRF and a Cohere-reranked hybrid on 300
            labelled job descriptions with NDCG@10 and hit rate. The simpler
            pgvector search (0.609) beat the reranked hybrid (0.583), so it
            shipped; runs are cached by the labels file&apos;s hash to stay
            within Cohere&apos;s rate limits.
          </li>
        </>
      ),
      testing: `195 pytest tests mirroring the backend architecture (tests/),
            covering graph routing, deterministic CRS point conversions,
            eligibility rules, the API layer, and the retrieval benchmark, with
            94% backend coverage and 100% coverage of the CRS and API modules.`,
      takeaway: ` Mastered modern agentic workflow patterns with LangGraph, the
              value of measuring retrieval quality before choosing a method
              (the simpler vector search beat a reranked hybrid), and the
              crucial software engineering practice of isolating AI reasoning
              from auditable deterministic business logic.`,
      github_url: "https://github.com/estherdev03/MaplePath",
      demo_url: "https://maple-path-black.vercel.app",
    },
    pomodoro: {
      main_tag: "Backend & Security",
      secondary_tag: "Production Deployed",
      title: "Pomodoro App",
      description: `Full-stack productivity & session tracking system with 2FA (TOTP), multi-provider OAuth2, and containerized PostgreSQL`,
      techTags: (
        <>
          <TechTag>TypeScript</TechTag>
          <TechTag>NextJS</TechTag>
          <TechTag>React</TechTag>
          <TechTag>NestJS</TechTag>
          <TechTag>PostgreSQL</TechTag>
          <TechTag>TypeORM</TechTag>
          <TechTag>Docker</TechTag>
          <TechTag>2FA (TOTP)</TechTag>
          <TechTag>Zustand</TechTag>
          <TechTag>TailwindCSS</TechTag>
          <TechTag>PassportJS</TechTag>
        </>
      ),
      category: (
        <>
          <div className="stat-tile">
            <div>2FA (TOTP) + OAuth2</div>
            <div>Authentication</div>
          </div>
          <div className="stat-tile">
            <div>NestJS + TypeORM</div>
            <div>Backend API</div>
          </div>
          <div className="stat-tile">
            <div>Vercel + Railway</div>
            <div>Deployment</div>
          </div>
        </>
      ),
      architect: `Designed with a clean decoupled client-server architecture. The NestJS backend provides specialized modular services (auth, users, pomodoro-session) communicating with PostgreSQL through TypeORM entities. The Next.js frontend interacts via a type-safe HTTP client with automatic token refreshing and Zustand global state management.`,
      technical: (
        <>
          <li>
            Implementing secure Two-Factor Authentication (TOTP) lifecycle:
            secret generation, QR code generation, provisional secret
            verification, and permanent activation.
          </li>
          <li>
            Synchronizing active session timers between client state and server
            database records to prevent session loss on page refresh or network
            interruption.
          </li>
          <li>
            Managing cross-origin cookie authentication and OAuth callback
            redirection between Vercel frontend and Railway backend domains.
          </li>
        </>
      ),
      testing: `Jest unit and e2e harness scaffolded for every NestJS module (auth, users, pomodoro-session), with a global ValidationPipe enforcing class-validator DTOs on all API payloads and Zod schemas validating auth forms on the client.`,
      takeaway: ` Deepened proficiency in NestJS dependency injection patterns, enterprise auth protocols (TOTP, OAuth2, JWT), and deploying full-stack containerized applications to cloud platforms.`,
      github_url: "https://github.com/estherdev03/pomodoro-app",
      demo_url: "https://pomodoro-murex-beta.vercel.app",
    },
    artboard: {
      main_tag: "Full Stack & Graphics",
      secondary_tag: "Live Interactive App",
      title: "Artboard",
      description: `Full-stack browser design tool with a multi-layer canvas editor, template library, Cloudinary asset storage & Google OAuth`,
      techTags: artboardTechTags,
      category: (
        <>
          <div className="stat-tile">
            <div>Z-Indexed DOM Layers</div>
            <div>Canvas State</div>
          </div>
          <div className="stat-tile">
            <div>f_auto · q_auto</div>
            <div>Cloudinary Delivery</div>
          </div>
          <div className="stat-tile">
            <div>Serverless + Atlas</div>
            <div>Vercel Deployment</div>
          </div>
        </>
      ),
      architect: `A MERN app deployed as a single Vercel project: the Vite-built React 19 SPA is served statically, and the Express 5 app is exported as a serverless function behind an /api rewrite. A middleware awaits a cached MongoDB connection promise before any route runs, so cold starts don't fail. The editor holds the design as an array of components (frame, shapes, text, images), each with position, size, rotation, opacity and z-index. Saving sends that array as JSON plus an html-to-image thumbnail in one multipart request; the server uploads the thumbnail to Cloudinary and stores both on the Mongoose Design document. Templates are cloned into a new user design on selection.`,
      technical: (
        <>
          <li>
            Keeping drag and resize smooth on a React canvas: pointer moves
            update the element&apos;s inline style directly, and the final
            coordinates are written back to component state on mouseup.
          </li>
          <li>
            Getting the Express API working as a Vercel serverless function:
            fixed duplicate /api prefixes, cold-start database errors (solved
            with a shared connection promise), and HTML error pages (replaced
            with a JSON error handler for /api routes).
          </li>
          <li>
            Renamed the project from &quot;MERN Canva&quot; to Artboard and
            removed all third-party brand assets after Fortinet&apos;s web
            filter flagged the deployed site as possible brand impersonation.
          </li>
        </>
      ),
      testing: `No automated test suite yet. Auth (email and Google OAuth redirects), save/load round-trips, template cloning and PNG/JPEG export were verified manually against the deployed app, and a /api/ping health-check endpoint confirms the serverless API is reachable after each deploy.`,
      takeaway: `Learned how to manage interactive canvas state in React without per-frame re-renders, keep cloud media credentials server-side, and adapt a long-running Express server to serverless hosting.`,
      github_url: "https://github.com/estherdev03/artboard",
      demo_url: "https://artboard-navy.vercel.app",
    },
  };

  const [showDetailModal, setShowDetailModal] = useState(false);
  const [projectDetail, setProjectDetail] = useState<ProjectDetailProps>(
    ProjectsDetailList["maplepath"], //Maplepath is the default detail
  );

  const openModal = (projectName: ProjectName) => {
    setProjectDetail({ ...ProjectsDetailList[projectName] });
    setShowDetailModal(true);
  };

  const closeModal = () => {
    setShowDetailModal(false);
  };

  useEffect(() => {
    document.body.classList.toggle("overflow-hidden", showDetailModal);
    return () => document.body.classList.remove("overflow-hidden"); //clean up
  }, [showDetailModal]);

  return (
    <>
      <Container id="projects">
        <SectionHeading eyebrow="03 / Projects" title="Featured Projects" />
        <div className="flex flex-col gap-6">
          <ProjectCard
            id={ProjectName.maplepath}
            mainHeader="AI & RAG"
            secondaryHeader="Featured Architecture"
            title="MaplePath"
            description="Production AI Express Entry assistant: LangGraph multi-step
              orchestration, benchmark-selected pgvector retrieval, and
              deterministic CRS scoring"
            githubRepo="https://github.com/estherdev03/MaplePath"
            demoUrl="https://maple-path-black.vercel.app"
            detail="An intelligent, auditable immigration assistant for Canada's
          Express Entry skilled immigration system. Converts applicant natural
          language into validated profile schemas, retrieves and classifies NOC
          2021 occupation codes with pgvector semantic search, and deterministically
          computes Comprehensive Ranking System (CRS) points and FSW/CEC/FST
          eligibility."
            features={maplePathFeatures}
            techtags={maplePathTechTags}
            benchmark={maplePathBenchmark}
            handleClick={openModal}
          />
          <ProjectCard
            id={ProjectName.pomodoro}
            mainHeader="Backend & Security"
            secondaryHeader="Production Deployed"
            title="Pomodoro App"
            description="Full-stack productivity & session tracking system with 2FA (TOTP), multi-provider OAuth2, and containerized PostgreSQL"
            githubRepo="https://github.com/estherdev03/pomodoro-app"
            demoUrl="https://pomodoro-murex-beta.vercel.app"
            detail="A full-stack productivity web application built around the Pomodoro technique. Delivers structured focus session tracking, 
          short & long break intervals, persistent session history, and enterprise-grade security including JWT authentication, two-factor 
          authentication (TOTP), and Google/GitHub OAuth2."
            features={pomodoroFeatures}
            techtags={pomodoroTechTags}
            benchmark={pomodoroBenchmark}
            handleClick={openModal}
          />
          <ProjectCard
            id={ProjectName.artboard}
            mainHeader="Full Stack & Graphics"
            secondaryHeader="Live Interactive App"
            title="Artboard"
            description="Full-stack browser design tool with a multi-layer canvas editor, template library, Cloudinary asset storage & Google OAuth"
            githubRepo="https://github.com/estherdev03/artboard"
            demoUrl="https://artboard-navy.vercel.app"
            detail="A full-stack graphic design web app. Users pick a canvas size or start from a template, compose designs from text, shapes, uploaded images and background images, then save to the cloud or download as a high-resolution PNG or JPEG. Designs, thumbnails and uploads are stored per user in MongoDB and Cloudinary."
            features={artboardFeatures}
            techtags={artboardTechTags}
            benchmark={artboardBenchmark}
            handleClick={openModal}
          />
        </div>
      </Container>
      {showDetailModal && (
        <ProjectDetailModal {...projectDetail} closeModal={closeModal} />
      )}
    </>
  );
};

export default Projects;
