"use client";

import { useEffect, useState } from "react";

const RAIL_POS = ["0%", "31%", "62%", "93%"];

/**
 * Home page effects that span sections:
 * - reveals each section's `.rv` blocks the first time it scrolls into view;
 * - the right-hand rail, whose label follows the section that is more than half visible.
 */
export function PageEffects() {
  const [active, setActive] = useState(0);
  const [label, setLabel] = useState("INTRO");

  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>("[data-label]")];

    const reveal = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("in");
          reveal.unobserve(e.target);
        }
      },
      { threshold: 0.15 },
    );
    const rail = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || e.intersectionRatio < 0.5) continue;
          const el = e.target as HTMLElement;
          setActive(sections.indexOf(el));
          setLabel(el.dataset.label ?? "");
        }
      },
      { threshold: [0.5, 0.6] },
    );
    for (const s of sections) {
      reveal.observe(s);
      rail.observe(s);
    }
    return () => {
      reveal.disconnect();
      rail.disconnect();
    };
  }, []);

  return (
    <aside className="rail" aria-hidden="true">
      <div className="dots">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div className="lab" style={{ top: RAIL_POS[active] ?? "0%" }}>
        <svg viewBox="0 0 12 12">
          <circle cx="6" cy="6" r="5" fill="none" stroke="#141414" />
          <path d="M6 6 9 3.4" stroke="#141414" strokeLinecap="round" />
          <circle cx="6" cy="6" r="1" fill="#141414" />
        </svg>
        <span>{label}</span>
      </div>
      <a className="menubtn mono" href="#contact" tabIndex={-1}>
        ≡ Menu
      </a>
    </aside>
  );
}
