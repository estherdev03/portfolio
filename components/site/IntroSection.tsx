"use client";

import { useEffect, useState } from "react";
import { focusAreas, heroPrompts, site } from "@/content/content";

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/** Types each prompt (38ms/char), holds 2.6s, deletes 2 chars per 14ms, then moves on. */
function useTypedPrompts(prompts: readonly string[]) {
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let alive = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Reduced motion: show the first prompt in full, no typing loop.
      const id = window.setTimeout(() => setText(prompts[0]), 0);
      return () => window.clearTimeout(id);
    }
    (async () => {
      for (let i = 0; alive; i = (i + 1) % prompts.length) {
        const t = prompts[i];
        setIndex(i);
        for (let k = 0; k <= t.length && alive; k++) {
          setText(t.slice(0, k));
          await sleep(38);
        }
        await sleep(2600);
        for (let k = t.length; k > 0 && alive; k -= 2) {
          setText(t.slice(0, k));
          await sleep(14);
        }
        setText("");
        await sleep(250);
      }
    })();
    return () => {
      alive = false;
    };
  }, [prompts]);

  return { text, next: prompts[(index + 1) % prompts.length] };
}

export function IntroSection() {
  const { text, next } = useTypedPrompts(heroPrompts);
  const [first, ...rest] = site.name.split(" ");

  return (
    <section className="full intro" id="intro" data-label="INTRO" aria-label="Introduction">
      <div className="prompt dx rv d1">
        <div className="tab" aria-hidden="true">
          “
        </div>
        <div className="box">
          <span className="brk tl" />
          <span className="brk tr" />
          <span className="brk bl" />
          <span className="brk br" />
          <span aria-hidden="true">{text}</span>
          <span className="sr-only">{heroPrompts.join(" ")}</span>
          <span className="caret" aria-hidden="true" />
        </div>
        <div className="next" aria-hidden="true">
          <em>Next ›</em> <span>{next}</span>
        </div>
      </div>
      <div className="hrule top dx rv d2" />
      <ul className="feat dx rv d2">
        {focusAreas.map((f) => (
          <li key={f}>{f}</li>
        ))}
        <li className="dim">And much more</li>
      </ul>

      <div className="hero">
        <div className="kick dx rv d1">{site.role}</div>
        <h1 className="hl rv d2">
          <span className="gbox g1 cut">
            <span className="dt">{first}</span>
          </span>
          <span className="gbox g2">
            <span className="dt">{rest.join(" ")}</span>
          </span>
        </h1>
      </div>
      <p className="subline dx rv d3">
        Fourth-year Computer Science at the University of Calgary, writing clean, typed, well-tested code.
      </p>
      <a className="scrolll mono rv d4" href="#stack">
        <span className="brk tl" />
        <span className="brk tr" />
        <span className="brk bl" />
        <span className="brk br" />
        Scroll
        <svg viewBox="0 0 10 12" aria-hidden="true">
          <path d="M5 0v10M1 6.5 5 10.5 9 6.5" fill="none" stroke="#141414" strokeWidth="1.2" />
        </svg>
      </a>
      <div className="hrule bot dx rv d3" />
    </section>
  );
}
