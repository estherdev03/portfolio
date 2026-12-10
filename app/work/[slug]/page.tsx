import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { projects, site, type ProjectSlug } from "@/content/content";

const isSlug = (s: string): s is ProjectSlug => s in projects;

export function generateStaticParams() {
  return Object.keys(projects).map((slug) => ({ slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) return {};
  const p = projects[slug];
  return {
    title: `${p.title}: Architecture & Specs`,
    description: p.summary,
    alternates: { canonical: `/work/${slug}` },
  };
}

const pill =
  "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium uppercase tracking-widest transition-colors";

/** Full case study for one project, in the home page's dark style. */
export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  const p = projects[slug];
  const { specs } = p;

  return (
    <div className="min-h-screen bg-[#0C0C0C] text-[#D7E2EA]" style={{ overflowX: "clip" }}>
      <main className="mx-auto max-w-6xl px-6 md:px-10 pt-8 pb-24">
        <Link
          href="/#projects"
          className="inline-flex items-center gap-2 font-medium uppercase tracking-wider text-sm md:text-base transition-opacity duration-200 hover:opacity-70"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to portfolio
        </Link>

        <p className="mt-14 flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.25em] text-[#D7E2EA]/55">
          <span className="h-1.5 w-1.5 rounded-full bg-[#B600A8]" />
          {p.category} · {p.status}
        </p>
        <h1
          className="hero-heading mt-4 font-black uppercase leading-none tracking-tight"
          style={{ fontSize: "clamp(3rem, 10vw, 136px)" }}
        >
          {p.title}
        </h1>
        <p className="mt-6 max-w-3xl text-base sm:text-lg font-light leading-relaxed text-[#D7E2EA]/80">
          {p.summary}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href={p.links.demo}
            target="_blank"
            rel="noreferrer"
            className={`${pill} bg-[#D7E2EA] font-semibold text-[#0C0C0C] hover:bg-white`}
          >
            Live Demo <ArrowUpRight className="h-4 w-4" />
          </a>
          <a
            href={p.links.github}
            target="_blank"
            rel="noreferrer"
            className={`${pill} border border-[#D7E2EA]/35 text-[#D7E2EA] hover:bg-[#D7E2EA]/10`}
          >
            Source on GitHub <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        <div className="relative mt-12 aspect-video overflow-hidden rounded-[24px] sm:rounded-[34px] md:rounded-[40px] border border-[#D7E2EA]/15 bg-[#13151B]">
          <Image
            src={`/projects/${slug}.jpg`}
            alt={`Abstract 3D artwork for ${p.title}`}
            fill
            priority
            sizes="(min-width: 1152px) 1072px, 100vw"
            className="object-cover"
          />
        </div>

        <ul className="mt-10 grid gap-3 sm:grid-cols-3" aria-label="Highlights">
          {specs.stats.map((s) => (
            <li key={s.label} className="rounded-2xl border border-[#D7E2EA]/12 bg-[#13151B] p-6">
              <span className="block text-xs text-[#D7E2EA]/55">{s.label}</span>
              <b className="mt-2 block text-xl sm:text-2xl font-bold tracking-tight text-[#D7E2EA]">{s.value}</b>
            </li>
          ))}
        </ul>

        <div className="mt-16 grid gap-x-14 gap-y-12 lg:grid-cols-12">
          <div className="flex flex-col gap-12 lg:col-span-7">
            <Block title="System architecture">
              <p>{specs.architecture}</p>
            </Block>
            <Block title="What I built">
              <List items={specs.features} />
            </Block>
            <Block title="Technical challenges">
              <List items={specs.challenges} />
            </Block>
          </div>
          <div className="flex flex-col gap-12 lg:col-span-5">
            <Block title="Testing">
              <p>{specs.testing}</p>
            </Block>
            <Block title="What I learned">
              <p>{specs.takeaway}</p>
            </Block>
            <Block title="Stack">
              <ul className="flex flex-wrap gap-2">
                {p.stack.map((s) => (
                  <li
                    key={s}
                    className="rounded-full border border-[#D7E2EA]/20 px-3 py-1.5 font-mono-code text-xs text-[#BBCCD7]"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </Block>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#D7E2EA]/12 px-6 md:px-10 py-6 text-center text-xs sm:text-sm text-[#D7E2EA]/55">
        © {new Date().getFullYear()} {site.name} · {site.location}
      </footer>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-[#D7E2EA]/12 pt-6 text-sm sm:text-base font-light leading-relaxed text-[#D7E2EA]/80">
      <h2 className="mb-4 font-mono-code text-[11px] font-normal uppercase tracking-[0.2em] text-[#D7E2EA]/55">
        {title}
      </h2>
      {children}
    </section>
  );
}

function List({ items }: { items: readonly string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((t) => (
        <li key={t} className="flex items-start gap-3">
          <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#BBCCD7]" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}
