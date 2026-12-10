'use client';

import React, { useEffect, useRef } from 'react';
import { MARQUEE_ROW_1, MARQUEE_ROW_2, type MarqueeTile } from '@/content/portfolio';

function TileArtwork({ pattern, accent }: { pattern: MarqueeTile['pattern']; accent: string }) {
  switch (pattern) {
    case 'graph':
      return (
        <svg viewBox="0 0 360 160" className="h-full w-full" aria-hidden="true">
          <g stroke={accent} strokeOpacity="0.35" strokeWidth="1.2" fill="none">
            <line x1="48" y1="112" x2="132" y2="54" />
            <line x1="132" y1="54" x2="224" y2="88" />
            <line x1="224" y1="88" x2="310" y2="42" />
            <line x1="132" y1="54" x2="210" y2="28" />
            <line x1="48" y1="112" x2="156" y2="128" />
            <line x1="156" y1="128" x2="224" y2="88" />
          </g>
          {[
            [48, 112, 6],
            [132, 54, 8],
            [224, 88, 7],
            [310, 42, 6],
            [210, 28, 5],
            [156, 128, 5],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill={accent} fillOpacity={i === 1 ? 0.9 : 0.45} />
          ))}
        </svg>
      );
    case 'rings':
      return (
        <svg viewBox="0 0 360 160" className="h-full w-full" aria-hidden="true">
          <g transform="translate(180, 80)" fill="none" stroke={accent}>
            <circle r="62" strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray="6 6" />
            <circle r="44" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="110 38" />
            <circle r="26" strokeOpacity="0.85" strokeWidth="1.5" />
            <circle r="7" fill={accent} fillOpacity="0.8" stroke="none" />
          </g>
        </svg>
      );
    case 'layers':
      return (
        <svg viewBox="0 0 360 160" className="h-full w-full" aria-hidden="true">
          <g fill="none" stroke={accent} strokeWidth="1.4">
            <polygon points="180,26 286,62 180,98 74,62" fill={accent} fillOpacity="0.08" strokeOpacity="0.7" />
            <polygon points="180,50 286,86 180,122 74,86" fill={accent} fillOpacity="0.05" strokeOpacity="0.45" />
            <polygon points="180,74 286,110 180,146 74,110" strokeOpacity="0.25" />
          </g>
        </svg>
      );
    case 'conduit':
      return (
        <svg viewBox="0 0 360 160" className="h-full w-full" aria-hidden="true">
          <g fill="none" stroke={accent} strokeWidth="1.6">
            <path d="M 24 80 C 110 80, 120 34, 210 34 L 336 34" strokeOpacity="0.65" />
            <path d="M 24 80 L 336 80" strokeOpacity="0.35" strokeDasharray="4 6" />
            <path d="M 24 80 C 110 80, 120 126, 210 126 L 336 126" strokeOpacity="0.65" />
          </g>
          <rect x="148" y="60" width="40" height="40" rx="8" fill="#141720" stroke={accent} strokeWidth="1.5" />
          <circle cx="168" cy="80" r="6" fill={accent} />
        </svg>
      );
    case 'wave':
      return (
        <svg viewBox="0 0 360 160" className="h-full w-full" aria-hidden="true">
          <g fill="none" stroke={accent} strokeWidth="1.5">
            <path d="M 20 88 Q 75 28 130 88 T 240 88 T 340 88" strokeOpacity="0.75" />
            <path d="M 20 100 Q 75 48 130 100 T 240 100 T 340 100" strokeOpacity="0.35" />
            <path d="M 20 112 Q 75 68 130 112 T 240 112 T 340 112" strokeOpacity="0.18" />
          </g>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 360 160" className="h-full w-full" aria-hidden="true">
          <g stroke={accent} strokeOpacity="0.24" strokeWidth="1">
            {[60, 120, 180, 240, 300].map((x) => (
              <line key={x} x1={x} y1="16" x2={x} y2="144" />
            ))}
            {[40, 80, 120].map((y) => (
              <line key={y} x1="28" y1={y} x2="332" y2={y} />
            ))}
          </g>
          <rect x="120" y="40" width="120" height="80" rx="10" fill={accent} fillOpacity="0.1" stroke={accent} strokeOpacity="0.7" />
        </svg>
      );
  }
}

function ShowcaseTile({ tile }: { tile: MarqueeTile }) {
  return (
    <div className="relative flex h-[240px] sm:h-[270px] w-[340px] sm:w-[420px] shrink-0 flex-col justify-between overflow-hidden rounded-2xl border border-[#D7E2EA]/12 bg-[#13151B] p-6 select-none">
      <div className="flex items-center justify-between text-xs text-[#D7E2EA]/60">
        <span>{tile.category}</span>
        <span className="font-mono-code text-[#D7E2EA]/80">{tile.metric}</span>
      </div>

      <div className="my-2 h-[116px] w-full">
        <TileArtwork pattern={tile.pattern} accent={tile.accent} />
      </div>

      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#D7E2EA] truncate">
          {tile.title}
        </h3>
        <span className="text-xs text-[#D7E2EA]/55 whitespace-nowrap shrink-0">
          {tile.stack}
        </span>
      </div>
    </div>
  );
}

export function MarqueeSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const row1Ref = useRef<HTMLDivElement>(null);
  const row2Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rows = [row1Ref.current, row2Ref.current];
    const sec = sectionRef.current;
    if (!sec || rows.some((r) => !r)) return;

    /** Pixels per second; the belts roll on their own, whatever the page scroll does. */
    const BASE_SPEED = 38;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Width of one copy of a row's tiles: the distance from the first tile to the first
    // tile of the next copy. Shifting by exactly this much looks identical, so the
    // belt can wrap around without a visible jump.
    const setWidths = [0, 0];
    const measure = () => {
      rows.forEach((row, i) => {
        const perSet = i === 0 ? MARQUEE_ROW_1.length : MARQUEE_ROW_2.length;
        const first = row!.children[0] as HTMLElement | undefined;
        const nextSet = row!.children[perSet] as HTMLElement | undefined;
        setWidths[i] = first && nextSet ? nextSet.offsetLeft - first.offsetLeft : 0;
      });
    };
    measure();
    const resizeObserver = new ResizeObserver(measure);
    rows.forEach((row) => resizeObserver.observe(row!));

    let visible = true;
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    intersection.observe(sec);

    let travelled = 0;

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      if (!reduceMotion.matches) travelled += BASE_SPEED * dt;

      // Row 1 rolls left, row 2 rolls right.
      rows.forEach((row, i) => {
        const w = setWidths[i];
        if (!w) return;
        const shift = travelled % w;
        const x = i === 0 ? -shift : shift - w;
        row!.style.transform = `translate3d(${x}px, 0, 0)`;
      });
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
    };
  }, []);

  const row1Items = [...MARQUEE_ROW_1, ...MARQUEE_ROW_1, ...MARQUEE_ROW_1];
  const row2Items = [...MARQUEE_ROW_2, ...MARQUEE_ROW_2, ...MARQUEE_ROW_2];

  return (
    <section
      id="marquee"
      data-section="marquee"
      ref={sectionRef}
      className="relative bg-[#0C0C0C] pt-24 sm:pt-32 md:pt-40 pb-10 overflow-hidden"
    >
      <div className="flex flex-col gap-3">
        <div
          ref={row1Ref}
          className="flex gap-3"
          style={{ willChange: 'transform' }}
        >
          {row1Items.map((tile, idx) => (
            <ShowcaseTile key={`r1-${tile.id}-${idx}`} tile={tile} />
          ))}
        </div>

        <div
          ref={row2Ref}
          className="flex gap-3"
          style={{ willChange: 'transform' }}
        >
          {row2Items.map((tile, idx) => (
            <ShowcaseTile key={`r2-${tile.id}-${idx}`} tile={tile} />
          ))}
        </div>
      </div>
    </section>
  );
}
