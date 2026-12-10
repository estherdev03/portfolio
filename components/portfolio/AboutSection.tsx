'use client';

import React from 'react';
import { AnimatedText, FadeIn } from './MotionPrimitives';
import { ContactButton } from './Buttons';
import { PORTFOLIO_PROFILE } from '@/content/portfolio';

interface AboutSectionProps {
  onCompanionContactHover: (entering: boolean) => void;
}

function SculpturalAccent({ variant }: { variant: 'orb' | 'prism' | 'cube' | 'torus' }) {
  if (variant === 'orb') {
    return (
      <svg viewBox="0 0 180 180" className="w-full h-auto opacity-65" aria-hidden="true">
        <defs>
          <radialGradient id="aboutOrb" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#D7E2EA" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#646973" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#0C0C0C" stopOpacity="0.05" />
          </radialGradient>
        </defs>
        <circle cx="90" cy="90" r="68" fill="url(#aboutOrb)" stroke="#BBCCD7" strokeOpacity="0.28" strokeWidth="1.2" />
        <ellipse cx="90" cy="90" rx="68" ry="22" fill="none" stroke="#BBCCD7" strokeOpacity="0.22" strokeWidth="1" transform="rotate(-22 90 90)" />
      </svg>
    );
  }
  if (variant === 'cube') {
    return (
      <svg viewBox="0 0 180 180" className="w-full h-auto opacity-65" aria-hidden="true">
        <g fill="none" stroke="#BBCCD7" strokeWidth="1.3">
          <polygon points="90,22 152,56 152,124 90,158 28,124 28,56" fill="#BBCCD7" fillOpacity="0.05" strokeOpacity="0.4" />
          <line x1="90" y1="22" x2="90" y2="90" strokeOpacity="0.35" />
          <line x1="90" y1="90" x2="152" y2="56" strokeOpacity="0.35" />
          <line x1="90" y1="90" x2="28" y2="56" strokeOpacity="0.35" />
          <line x1="90" y1="90" x2="90" y2="158" strokeOpacity="0.45" />
        </g>
      </svg>
    );
  }
  if (variant === 'prism') {
    return (
      <svg viewBox="0 0 180 180" className="w-full h-auto opacity-60" aria-hidden="true">
        <g fill="none" stroke="#C084FC" strokeWidth="1.2">
          <polygon points="90,20 156,136 24,136" fill="#C084FC" fillOpacity="0.06" strokeOpacity="0.45" />
          <polygon points="90,48 134,124 46,124" strokeOpacity="0.3" />
          <line x1="90" y1="20" x2="90" y2="136" strokeOpacity="0.25" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 180" className="w-full h-auto opacity-60" aria-hidden="true">
      <g fill="none" stroke="#93C5FD" strokeWidth="1.2">
        <circle cx="90" cy="90" r="62" strokeOpacity="0.28" />
        <circle cx="90" cy="90" r="42" strokeOpacity="0.45" strokeDasharray="8 6" />
        <circle cx="90" cy="90" r="20" fill="#93C5FD" fillOpacity="0.1" strokeOpacity="0.65" />
      </g>
    </svg>
  );
}

export function AboutSection({ onCompanionContactHover }: AboutSectionProps) {
  return (
    <section
      id="about"
      data-section="about"
      className="relative flex min-h-screen flex-col items-center justify-center bg-[#0C0C0C] px-5 sm:px-8 md:px-10 py-24 overflow-hidden"
    >
      {/* Four corner architectural accents */}
      <div className="pointer-events-none absolute top-[5%] left-[2%] md:left-[4%] w-[100px] sm:w-[150px] md:w-[190px]">
        <FadeIn delay={0.1} x={-70} y={0} duration={0.9}>
          <SculpturalAccent variant="orb" />
        </FadeIn>
      </div>
      <div className="pointer-events-none absolute bottom-[8%] left-[3%] sm:left-[6%] md:left-[9%] w-[90px] sm:w-[130px] md:w-[165px]">
        <FadeIn delay={0.25} x={-70} y={0} duration={0.9}>
          <SculpturalAccent variant="prism" />
        </FadeIn>
      </div>
      <div className="pointer-events-none absolute top-[5%] right-[2%] md:right-[4%] w-[100px] sm:w-[150px] md:w-[190px]">
        <FadeIn delay={0.15} x={70} y={0} duration={0.9}>
          <SculpturalAccent variant="cube" />
        </FadeIn>
      </div>
      <div className="pointer-events-none absolute bottom-[8%] right-[3%] sm:right-[6%] md:right-[9%] w-[110px] sm:w-[150px] md:w-[195px]">
        <FadeIn delay={0.3} x={70} y={0} duration={0.9}>
          <SculpturalAccent variant="torus" />
        </FadeIn>
      </div>

      {/* Centered Editorial Narrative */}
      <div className="relative z-10 flex flex-col items-center gap-16 sm:gap-20 md:gap-24">
        <div className="flex flex-col items-center gap-10 sm:gap-12 md:gap-14">
          <FadeIn delay={0} y={40}>
            <h2
              className="hero-heading font-black uppercase leading-none tracking-tight text-center"
              style={{ fontSize: 'clamp(3rem, 11vw, 150px)' }}
            >
              About me
            </h2>
          </FadeIn>

          <AnimatedText
            text={PORTFOLIO_PROFILE.aboutParagraph}
            className="text-[#D7E2EA] font-medium text-center leading-relaxed max-w-[600px]"
          />

          {/* Clean unboxed academic & credential metadata */}
          <FadeIn delay={0.2} y={16}>
            <div className="flex flex-col items-center gap-1.5 text-center text-xs sm:text-sm text-[#D7E2EA]/65 tracking-wide">
              <p>{PORTFOLIO_PROFILE.university}</p>
              <p className="font-mono-code text-[#BBCCD7]">
                GPA {PORTFOLIO_PROFILE.gpa} · {PORTFOLIO_PROFILE.honors}
              </p>
            </div>
          </FadeIn>
        </div>

        <FadeIn delay={0.25} y={24}>
          <ContactButton href="#contact" onCompanionHover={onCompanionContactHover} />
        </FadeIn>
      </div>
    </section>
  );
}
