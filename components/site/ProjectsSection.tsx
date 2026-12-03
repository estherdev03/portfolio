"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { projectHighlights, projectOrder, projects, type ProjectSlug } from "@/content/content";

const AUTO_MS = 6000;
const list = projectOrder.map((slug) => projects[slug]);
const pad = (n: number) => String(n).padStart(2, "0");

function ProjectIcon({ slug }: { slug: ProjectSlug }) {
  const id = useId();
  const g = `url(#${id})`;
  return (
    <svg viewBox="0 0 56 56" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb347" />
          <stop offset=".5" stopColor="#ff8a3d" />
          <stop offset="1" stopColor="#ff3d8b" />
        </linearGradient>
      </defs>
      {slug === "maplepath" && (
        <>
          <path
            d="M28 9l3.2 8.6 5.6-3.4-1.6 9.2 7.8-1.4-4.4 6.8 3.4 2.6-10.4 1.8L31 43h-6l-.6-9.8L14 31.4l3.4-2.6-4.4-6.8 7.8 1.4-1.6-9.2 5.6 3.4z"
            fill={g}
          />
          <path d="M28 30v17" stroke="#141414" strokeWidth="1.4" />
        </>
      )}
      {slug === "pomodoro" && (
        <>
          <circle cx="28" cy="31" r="14" fill="none" stroke={g} strokeWidth="2.4" />
          <path d="M28 17c-2-4-6-5-9-4 3 0 6 2 9 4 3-2 6-4 9-4-3-1-7 0-9 4z" fill="#141414" />
          <path d="M28 31v-8M28 31l5.5 3" stroke="#141414" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {slug === "artboard" && (
        <>
          <rect x="19" y="10" width="26" height="20" rx="3" fill="none" stroke="rgba(20,20,20,.35)" strokeWidth="1.4" />
          <rect x="15" y="17" width="26" height="20" rx="3" fill="#efece6" stroke="#141414" strokeWidth="1.4" />
          <rect x="11" y="24" width="26" height="20" rx="3" fill={g} />
          <circle cx="18" cy="31" r="2.4" fill="#fff" />
          <path d="M13 42l8-6 5 4 4-3 7 5" fill="none" stroke="#fff" strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
}

export function ProjectsSection() {
  const [pi, setPi] = useState(0);
  const p = list[pi];
  const nextP = list[(pi + 1) % list.length];
  const [lead, ...more] = projectHighlights[p.slug].split(" · ");

  const sectionRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const busy = useRef(false);
  const dir = useRef(0);
  const elapsed = useRef(0);
  const hold = useRef(false);
  const inView = useRef(false);
  /** Elements that slide when the project changes, in stagger order. */
  const slides = () => [...(sectionRef.current?.querySelectorAll<HTMLElement>("[data-slide]") ?? [])];

  /** Slide: d = 1 → out to the left, in from the right; d = -1 → the reverse. */
  const go = useCallback((d: number) => {
    if (busy.current) return;
    busy.current = true;
    dir.current = d;
    elapsed.current = 0;
    const dist = Math.min(90, window.innerWidth * 0.06);
    for (const el of slides()) {
      el.style.transition = "opacity .38s ease, transform .42s cubic-bezier(.6,0,.4,1)";
      el.style.opacity = "0";
      el.style.transform = `translateX(${-d * dist}px)`;
    }
    window.setTimeout(() => setPi((i) => (i + d + list.length) % list.length), 420);
  }, []);

  // After the new project renders, bring it in from the other side.
  useLayoutEffect(() => {
    const d = dir.current;
    if (!d) return;
    const dist = Math.min(90, window.innerWidth * 0.06);
    const els = slides();
    for (const el of els) {
      el.style.transition = "none";
      el.style.transform = `translateX(${d * dist}px)`;
    }
    void document.body.offsetWidth;
    els.forEach((el, i) => {
      el.style.transition = `opacity .5s ease ${i * 0.04}s, transform .65s cubic-bezier(.2,.7,.2,1) ${i * 0.04}s`;
      el.style.opacity = "";
      el.style.transform = "";
    });
    const t = window.setTimeout(() => {
      for (const el of els) el.style.transition = "";
      busy.current = false;
    }, 900);
    return () => window.clearTimeout(t);
  }, [pi]);

  // Auto-advance every 6s while the section is on screen; pause while the visitor reads or uses the links.
  useEffect(() => {
    const sec = sectionRef.current;
    if (!sec) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) inView.current = e.intersectionRatio >= 0.5;
      },
      { threshold: [0, 0.5, 1] },
    );
    io.observe(sec);
    const holdEls = [...sec.querySelectorAll<HTMLElement>(".quote, .strip, .arrows")];
    const on = () => (hold.current = true);
    const off = () => (hold.current = false);
    for (const el of holdEls) {
      el.addEventListener("pointerenter", on);
      el.addEventListener("pointerleave", off);
      el.addEventListener("focusin", on);
      el.addEventListener("focusout", off);
    }
    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const dt = Math.min(500, now - last);
      last = now;
      if (!reduce && inView.current && !hold.current && !busy.current && !document.hidden) {
        elapsed.current += dt;
        if (elapsed.current >= AUTO_MS) go(1);
      }
      if (barRef.current) barRef.current.style.transform = `scaleX(${Math.min(1, elapsed.current / AUTO_MS)})`;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      for (const el of holdEls) {
        el.removeEventListener("pointerenter", on);
        el.removeEventListener("pointerleave", off);
        el.removeEventListener("focusin", on);
        el.removeEventListener("focusout", off);
      }
    };
  }, [go]);

  return (
    <section ref={sectionRef} className="full projects" id="projects" data-label="PROJECTS" aria-labelledby="proj-name">
      <div className="strip rv d1">
        <div className="tag dx">
          PRJCT{" "}
          <span className="n">
            <span className="brk tl" />
            <span className="brk tr" />
            <span className="brk bl" />
            <span className="brk br" />
            <span>{pad(pi + 1)}</span>
          </span>
        </div>
        <div className="ava" data-slide>
          <ProjectIcon slug={p.slug} />
        </div>
        <div className="who" data-slide>
          <i />
          <b className="dx" id="proj-name">
            {p.title}
          </b>
        </div>
        <div className="role dx" data-slide>
          {p.category} · {p.stack.slice(0, 4).join(", ")}
        </div>
      </div>

      <div className="quote dx rv d2">
        <div data-slide aria-live="polite">
          <p>“{p.summary}</p>
          <div className="metric">
            <b>{lead}</b>
            {more.map((m) => ` · ${m}`).join("")}
          </div>
          <div className="try">
            <a href={p.links.demo} target="_blank" rel="noopener noreferrer" data-wink>
              Live demo <span>(Click Here)</span>
            </a>
            <a href={p.links.github} target="_blank" rel="noopener noreferrer" data-wink>
              Source on GitHub ↗
            </a>
            <Link href={`/work/${p.slug}`} className="specs" data-wink>
              Architecture &amp; specs <span>→</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="ghost dx rv d3" aria-hidden="true">
        <div data-slide>{nextP.summary}</div>
      </div>

      <div className="arrows dx rv d3">
        <button type="button" aria-label="Previous project" onClick={() => go(-1)} data-wink>
          ←
        </button>
        <button type="button" aria-label="Next project" onClick={() => go(1)} data-wink>
          →
        </button>
        <span className="cnt">
          {pad(pi + 1)} / {pad(list.length)}
        </span>
        <span className="prog" aria-hidden="true">
          <i ref={barRef} />
        </span>
      </div>
    </section>
  );
}
