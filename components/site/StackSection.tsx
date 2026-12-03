"use client";

import { useEffect, useState } from "react";
import { learning, principles, toolkit } from "@/content/content";

const skills = toolkit.flatMap((g) => g.items.map((label) => ({ label, kind: g.group })));
const N = skills.length;
/** The first few tabs repeat at the end so the strip can loop without a visible jump. */
const tabs = [...skills, ...skills.slice(0, 3)];

const learningLine = learning.tracks
  .map((t, i) => `${i === 0 ? t.title : t.title[0].toLowerCase() + t.title.slice(1)} (${t.items.join(", ")})`)
  .reduce((acc, part, i, all) => (i === 0 ? part : `${acc}${i === all.length - 1 ? " and " : ", "}${part}`), "");

/** Slides one tab left every 2.4s; after the last real tab it snaps back to the start. */
function useCarousel() {
  const [idx, setIdx] = useState(0);
  const [snap, setSnap] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setIdx((i) => (i >= N ? i : i + 1));
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (idx !== N) return;
    let raf = 0;
    const t = window.setTimeout(() => {
      setSnap(true);
      setIdx(0);
      raf = requestAnimationFrame(() => requestAnimationFrame(() => setSnap(false)));
    }, 950);
    return () => {
      window.clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, [idx]);

  return { idx, snap };
}

export function StackSection() {
  const { idx, snap } = useCarousel();

  return (
    <section className="full stack" id="stack" data-label="STACK" aria-labelledby="stack-title">
      <div className="carousel dx rv d1">
        <ul
          className={`track${snap ? " snap" : ""}`}
          aria-label="Tech stack"
          style={{
            transform: `translateX(calc(${-idx} * var(--tabw, 33vw)))`,
            transition: snap ? "none" : "transform .9s cubic-bezier(.65,0,.2,1)",
          }}
        >
          {tabs.map((t, i) => (
            <li
              key={`${t.label}-${i}`}
              className={`ctab${i < idx ? " past" : i === idx ? " on" : ""}`}
              aria-hidden={i >= N ? true : undefined}
            >
              <span className="frame" aria-hidden="true">
                <span className="brk tl" />
                <span className="brk tr" />
                <span className="brk bl" />
                <span className="brk br" />
              </span>
              <span className="lbl">
                <b>{t.label}</b>
                <small>{t.kind}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="learn dx rv d2">
        <span className="mono">Currently learning</span>
        {learningLine}.
      </p>
      <div className="gate dx">
        <div className="kick mono rv d1" aria-hidden="true">
          ··
        </div>
        <h2 className="hl2 rv d2" id="stack-title">
          <span className="ob">Clean, Typed,</span>
          <br />
          Well-tested Code
        </h2>
      </div>
      <ul className="feat dx rv d3" aria-label="Principles">
        <li className="head">Principles</li>
        {principles.map((p, i) => (
          <li key={p.title} className={i === principles.length - 1 ? "dim" : undefined} title={p.tagline}>
            {p.title}
          </li>
        ))}
      </ul>
    </section>
  );
}
