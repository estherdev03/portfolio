import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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

export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  const p = projects[slug];
  const { specs } = p;

  return (
    <>
      <article className="work">
        <div className="work-in">
          <Link href="/#projects" className="back">
            ← Back to portfolio
          </Link>

          <div className="tags">
            <span className="tag hot">{p.category}</span>
            <span className="tag">{p.status}</span>
          </div>
          <h1>
            <span className="gbox g1 cut">{p.title}</span>
            <span className="gbox g2">Architecture &amp; Specs</span>
          </h1>
          <p className="lead">{p.summary}</p>
          <div className="acts">
            <a className="fill" href={p.links.demo} target="_blank" rel="noopener noreferrer">
              Live demo ↗
            </a>
            <a href={p.links.github} target="_blank" rel="noopener noreferrer">
              Source on GitHub ↗
            </a>
          </div>

          <ul className="stats" aria-label="Highlights">
            {specs.stats.map((s) => (
              <li key={s.label}>
                <b>{s.value}</b>
                <span>{s.label}</span>
              </li>
            ))}
          </ul>

          <div className="cols">
            <div>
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
            <div>
              <Block title="Testing">
                <p>{specs.testing}</p>
              </Block>
              <Block title="What I learned">
                <p>{specs.takeaway}</p>
              </Block>
              <Block title="Stack">
                <ul className="chips">
                  {p.stack.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </Block>
            </div>
          </div>
        </div>
      </article>
      <footer className="work-foot">
        {site.name.toUpperCase()} · {new Date().getFullYear()}
      </footer>
    </>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="blk">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function List({ items }: { items: readonly string[] }) {
  return (
    <ul>
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}
