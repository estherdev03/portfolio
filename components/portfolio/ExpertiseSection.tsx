'use client';

import React from 'react';
import { FadeIn } from './MotionPrimitives';
import { EXPERTISE_ITEMS } from '@/content/portfolio';

export function ExpertiseSection() {
  return (
    <section
      id="expertise"
      data-section="expertise"
      className="relative bg-white text-[#0C0C0C] rounded-t-[40px] sm:rounded-t-[50px] md:rounded-t-[60px] px-5 sm:px-8 md:px-10 py-20 sm:py-24 md:py-32 pb-28 sm:pb-36"
    >
      <FadeIn delay={0} y={40}>
        <h2
          className="font-black uppercase leading-none tracking-tight text-center text-[#0C0C0C] mb-16 sm:mb-20 md:mb-28"
          style={{ fontSize: 'clamp(3rem, 11vw, 150px)' }}
        >
          Expertise
        </h2>
      </FadeIn>

      <div className="mx-auto max-w-5xl">
        {EXPERTISE_ITEMS.map((item, idx) => (
          <FadeIn key={item.number} delay={idx * 0.08} y={28}>
            <div
              className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-10 md:gap-14 py-8 sm:py-10 md:py-12"
              style={{
                borderTop: '1px solid rgba(12, 12, 12, 0.15)',
                borderBottom:
                  idx === EXPERTISE_ITEMS.length - 1
                    ? '1px solid rgba(12, 12, 12, 0.15)'
                    : 'none',
              }}
            >
              <span
                className="font-black leading-none text-[#0C0C0C] shrink-0 tabular-nums"
                style={{ fontSize: 'clamp(3rem, 9vw, 132px)' }}
              >
                {item.number}
              </span>

              <div className="flex flex-col gap-2.5">
                <h3
                  className="font-medium uppercase tracking-tight text-[#0C0C0C]"
                  style={{ fontSize: 'clamp(1.1rem, 2.2vw, 2.1rem)' }}
                >
                  {item.name}
                </h3>
                <p
                  className="font-light leading-relaxed max-w-2xl text-[#0C0C0C]/65"
                  style={{ fontSize: 'clamp(0.9rem, 1.45vw, 1.2rem)' }}
                >
                  {item.description}
                </p>
                <p className="font-mono-code text-xs sm:text-sm text-[#0C0C0C]/45 pt-1">
                  {item.stack}
                </p>
              </div>
            </div>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}
