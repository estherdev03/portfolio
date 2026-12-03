# Esther Tran — Portfolio

My personal software engineering portfolio, built with Next.js 16, React 19 and three.js.

**Live site:** [esthertran.dev](https://esthertran.dev)

## The design

A warm paper-white page with thin grid lines, mono labels, an orange-to-pink gradient accent, and a white-and-orange robot built entirely in three.js that stays behind the content. Scrolling moves the camera from the full robot to a close-up of its head; the head follows the cursor, and the robot blinks, winks and waves now and then. Hovering a link or button marked `data-wink` makes it wink.

The robot loads on the client after the page is interactive, so it never blocks the first paint. It is skipped when WebGL isn't available or the browser asks to save data; the page works the same without it.

The home page (`app/page.tsx`) has four parts:

- **Intro** (`#intro`): name, role, a typing prompt box and focus areas
- **Stack** (`#stack`): an auto-sliding strip of skills, what I'm currently learning, and my engineering principles
- **Projects** (`#projects`): a slider (auto-advances every 6s, pauses on hover) with live demo, source and "Architecture & specs" links
  - [MaplePath](https://github.com/estherdev03/MaplePath) ([demo](https://maple-path-black.vercel.app))
  - [Pomodoro App](https://github.com/estherdev03/pomodoro-app) ([demo](https://pomodoro-murex-beta.vercel.app))
  - [Artboard](https://github.com/estherdev03/artboard) ([demo](https://artboard-navy.vercel.app))
- **Contact** (`#contact`) and **Education** (`#education`): contact form, links, résumé viewer and education details

Each project also has a detail page at `/work/[slug]` (architecture, features, challenges, testing, stack).

## Editing content

Every word, link and number lives in [`content/content.ts`](content/content.ts). Components only render what is there, so update that file to change the site. The home page uses `site`, `projects`, `toolkit`, `learning`, `principles`, `education`, plus `homeNav`, `heroPrompts`, `focusAreas`, `projectOrder` and `projectHighlights` at the end of the file.

The résumé is `public/Esther_Tran_Resume.pdf` (path set in `site.resume`).

## Tech Stack

- [Next.js 16](https://nextjs.org) (App Router, Server Actions) and TypeScript
- [React 19](https://react.dev)
- [three.js](https://threejs.org) for the robot (`components/site/robot.ts`, loaded client-side after first paint)
- Plain CSS in `app/site.css`
- `next/font`: Schibsted Grotesk and IBM Plex Mono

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
├── layout.tsx             # Root layout: fonts, metadata, nav, résumé viewer
├── page.tsx               # Home page (Intro, Stack, Projects, Contact)
├── site.css               # All styles
├── work/[slug]/page.tsx   # Project detail pages
└── icon / apple-icon / opengraph-image / twitter-image / robots / sitemap
components/site/
├── Chrome.tsx             # Announcement bar + nav
├── Logo.tsx               # Gradient "C" logo with two eyes (nav)
├── brandMark.tsx          # Same logo for the generated favicon and Apple icon
├── RobotStage.tsx         # Canvas that loads robot.ts on the client
├── robot.ts               # The three.js robot scene
├── IntroSection.tsx, StackSection.tsx, ProjectsSection.tsx, ContactSection.tsx
├── PageEffects.tsx        # Scroll reveals + the right-hand section rail
└── ResumeDialog.tsx       # In-page résumé viewer (opens the PDF in a new tab on phones)
content/content.ts         # All site content
public/Esther_Tran_Resume.pdf
```

## Contact Form

The form calls the `sendEmail` server action in `app/actions.ts`. It checks that name, email and message are filled in, then posts the submission to Formspree; company is optional. If you fork this project, swap the Formspree endpoint in `actions.ts` for your own form ID.

## Deployment

The site is designed to deploy on [Vercel](https://vercel.com). Import the repository and use the default Next.js settings. You don't need to set any environment variables.
