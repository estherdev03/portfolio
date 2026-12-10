'use client';

import React from 'react';
import { Eye, Hand, MousePointerClick, Send, Zap } from 'lucide-react';
import { FadeIn } from './MotionPrimitives';
import { ContactButton } from './Buttons';
import { PORTFOLIO_PROFILE } from '@/content/portfolio';

interface HeroSectionProps {
  onCompanionContactHover: (entering: boolean) => void;
}

/** Little "how to play" card beside her in the hero. */
const PLAY_TIPS = [
  { icon: Hand, action: 'Drag & let go', result: 'she stumbles' },
  { icon: MousePointerClick, action: 'Click her', result: 'head, arms, legs' },
  { icon: Eye, action: 'Move your mouse', result: 'she watches' },
  { icon: Zap, action: 'Poke fast', result: 'try it…' },
];

const NAV_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Expertise', href: '#expertise' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contact', href: '#contact' },
];

export function HeroSection({ onCompanionContactHover }: HeroSectionProps) {
  return (
    <section
      id="hero"
      data-section="hero"
      className="relative flex h-screen min-h-[680px] flex-col justify-between bg-[#0C0C0C] px-6 md:px-10 pt-6 md:pt-8 pb-7 sm:pb-8 md:pb-10"
      style={{ overflowX: 'clip' }}
    >
      {/* Subtle radial atmospheric stage glow behind the centered 3D companion */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[420px] w-[420px] sm:h-[540px] sm:w-[540px] rounded-full opacity-30"
        style={{
          background:
            'radial-gradient(circle, rgba(147, 197, 253, 0.22) 0%, rgba(168, 85, 247, 0.14) 45%, rgba(12, 12, 12, 0) 72%)',
        }}
      />

      {/* Top Navigation */}
      <div className="relative z-20">
        <FadeIn delay={0} y={-20}>
          <nav
            aria-label="Primary navigation"
            className="flex w-full items-center justify-between gap-4"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-[#D7E2EA] font-medium uppercase tracking-wider text-sm md:text-lg lg:text-[1.4rem] whitespace-nowrap shrink-0 transition-opacity duration-200 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7E2EA]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </FadeIn>

        {/* Massive Gradient Display Heading */}
        <div className="overflow-hidden mt-6 sm:mt-4 md:-mt-3">
          <FadeIn delay={0.15} y={40}>
            <h1 className="hero-heading w-full text-center font-black uppercase tracking-tight leading-none whitespace-nowrap select-none text-[12.6vw] sm:text-[13.6vw] md:text-[14.2vw] lg:text-[14.8vw]">
              Hi, i&apos;m {PORTFOLIO_PROFILE.firstName}
            </h1>
          </FadeIn>
        </div>
      </div>

      {/* How to play with her: beside her on wide screens, one line on small ones */}
      <div className="pointer-events-none absolute left-6 md:left-10 top-1/2 z-20 hidden -translate-y-1/2 md:block">
        <FadeIn delay={0.65} x={-16} y={0}>
          <p className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.25em] text-[#D7E2EA]/55">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B600A8] animate-pulse" />
            Play with mini me
          </p>
          <ul className="mt-4 flex flex-col gap-3 border-l border-[#D7E2EA]/12 pl-4">
            {PLAY_TIPS.map(({ icon: Icon, action, result }) => (
              <li key={action} className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0 text-[#BBCCD7]" aria-hidden="true" />
                <span className="text-sm text-[#D7E2EA]">{action}</span>
                <span className="font-mono-code text-[11px] uppercase tracking-wider text-[#D7E2EA]/45">
                  {result}
                </span>
              </li>
            ))}
          </ul>
        </FadeIn>
      </div>

      {/* Central breathing room intentionally open for the fixed 3D Interactive Living Companion */}
      <div className="flex-1 pointer-events-none" aria-hidden="true" />

      <FadeIn delay={0.65} y={10} className="relative z-20 mb-4 md:hidden">
        <p className="text-center font-mono-code text-[11px] uppercase tracking-[0.2em] text-[#D7E2EA]/55">
          Drag me, poke me, or tap my head
        </p>
      </FadeIn>

      {/* Bottom Bar */}
      <div className="relative z-20 flex items-end justify-between gap-6">
        <FadeIn delay={0.35} y={20}>
          <p
            className="text-[#D7E2EA] font-light uppercase tracking-wide leading-snug max-w-[180px] sm:max-w-[260px] md:max-w-[320px]"
            style={{ fontSize: 'clamp(0.75rem, 1.35vw, 1.45rem)' }}
          >
            {PORTFOLIO_PROFILE.heroTagline}
          </p>
        </FadeIn>

        <FadeIn delay={0.5} y={20}>
          <ContactButton
            label="Send Me a Message"
            icon={<Send className="h-4 w-4" aria-hidden="true" />}
            onCompanionHover={onCompanionContactHover}
          />
        </FadeIn>
      </div>
    </section>
  );
}
