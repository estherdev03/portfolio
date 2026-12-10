# Esther Tran — Portfolio

My personal software engineering portfolio, built with Next.js 16, React 19, Tailwind CSS 4, Motion and three.js.

**Live site:** [esthertran.dev](https://esthertran.dev)

## The design

A dark editorial page with oversized uppercase headings (Kanit), mono details (JetBrains Mono) and scroll-driven motion. A 3D chibi "mini Esther" walks along beside the content as you scroll. She greets you in the hero, then walks to the bottom-right corner of the screen and stays there, changing her gesture and speech bubble for each section. She reacts when you hover or open a project, hover the contact buttons, copy the email address or click on her.

A page loader waits for the fonts and her 3D model before the page slides in. If something is slow, it gives up after 12 seconds. When the visitor asks for reduced motion, she stands still instead of walking.

The home page (`components/portfolio/HomeApp.tsx`) has six sections:

- **Hero**: name, tagline and a contact button
- **Marquee**: two rows of scrolling tiles with project metrics and stacks
- **About** (`#about`): a short bio, school, GPA and honours
- **Expertise**: what I work on, as a numbered list
- **Projects** (`#projects`): stacked cards that pin and shrink as you scroll. "Inspect Build" opens a details panel with links to the full case study, GitHub and the live demo.
  - [MaplePath](https://github.com/estherdev03/MaplePath) ([demo](https://maple-path-black.vercel.app))
  - [Pomodoro App](https://github.com/estherdev03/pomodoro-app) ([demo](https://pomodoro-murex-beta.vercel.app))
  - [Artboard](https://github.com/estherdev03/artboard) ([demo](https://artboard-navy.vercel.app))
- **Contact** (`#contact`): contact form, copy-email button, and a footer with GitHub, LinkedIn, email and résumé links

Each project also has a detail page at `/work/[slug]` (architecture, features, challenges, testing, stack).

## Editing content

Site content lives in two files:

- [`content/content.ts`](content/content.ts): the source data, including name, bio, SEO title and description, socials, education, projects and the case-study pages.
- [`content/portfolio.ts`](content/portfolio.ts): what the home page shows, mostly built from `content.ts`. It holds the profile (`PORTFOLIO_PROFILE`, including the About paragraph), the marquee tiles, the expertise list and the project cards.

The companion's speech, reactions and positions for each section are in [`lib/companionConfig.ts`](lib/companionConfig.ts). Her walking speed and movement are in [`lib/three/companionEngine.ts`](lib/three/companionEngine.ts).

The résumé is `public/Esther_Tran_Resume.pdf` (path set in `site.resume`). Project artwork is in `public/projects/`.

## The companion

- The model is `public/models/companion.glb`, loaded with three.js `GLTFLoader` (Draco and Meshopt supported) in `lib/three/glbCompanionAdapter.ts`.
- Her animation clips are matched to gestures (walk, wave and so on) by name, using the keyword lists in `COMPANION_CONFIG`.
- **Companion Studio (development only):** with `npm run dev`, a dock at the bottom of the page lets you load a different `.glb` model and play each gesture. Press `H` to open it, or drag a `.glb` file onto the page. The model is kept in the browser's IndexedDB (`lib/three/modelStorage.ts`) until you reset it to the default. The Studio is left out of production builds, so visitors never see it.

## Tech Stack

- [Next.js 16](https://nextjs.org) (App Router, Server Actions) and TypeScript
- [React 19](https://react.dev)
- [Tailwind CSS 4](https://tailwindcss.com) (`app/globals.css`)
- [Motion](https://motion.dev) for scroll and entrance animations
- [three.js](https://threejs.org) for the 3D companion
- [Lucide](https://lucide.dev) icons
- `next/font`: Kanit and JetBrains Mono

## Getting Started

You'll need Node.js 20 or later.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command         | Description                      |
| --------------- | -------------------------------- |
| `npm run dev`   | Start the development server     |
| `npm run build` | Create a production build        |
| `npm run start` | Serve the production build       |
| `npm run lint`  | Run ESLint                       |

## Project Structure

```
app/
├── actions.ts             # Server action for the contact form (Formspree)
├── layout.tsx             # Root layout: fonts and metadata
├── page.tsx               # Home page + structured data
├── globals.css            # Tailwind and global styles
├── work/[slug]/page.tsx   # Project detail pages
└── icon / apple-icon / opengraph-image / twitter-image / robots / sitemap
components/portfolio/
├── HomeApp.tsx            # Puts the sections, loader and companion together
├── PageLoader.tsx         # Loading screen
├── HeroSection.tsx, MarqueeSection.tsx, AboutSection.tsx,
│   ExpertiseSection.tsx, ProjectsSection.tsx, ContactSection.tsx
├── ContactForm.tsx        # Contact form
├── CompanionOverlay.tsx   # Canvas for the 3D companion, speech bubble, model dock
├── Buttons.tsx            # Shared buttons
└── MotionPrimitives.tsx   # FadeIn and AnimatedText helpers
content/
├── content.ts             # Source content
└── portfolio.ts           # Home page content
lib/
├── companionConfig.ts     # Companion lines, reactions and positions
└── three/
    ├── companionEngine.ts     # three.js scene, walking, gestures
    ├── glbCompanionAdapter.ts # Loads the .glb and maps clips and body zones
    └── modelStorage.ts        # Saves a custom model in IndexedDB
public/
├── models/companion.glb
├── projects/              # Project artwork
└── Esther_Tran_Resume.pdf
```

## Contact Form

The form calls the `sendEmail` server action in `app/actions.ts`. It checks that name, email and message are filled in, then posts the submission to Formspree; company is optional. If you fork this project, swap the Formspree endpoint in `actions.ts` for your own form ID.

## Deployment

The site is designed to deploy on [Vercel](https://vercel.com). Import the repository and use the default Next.js settings. You don't need to set any environment variables.
