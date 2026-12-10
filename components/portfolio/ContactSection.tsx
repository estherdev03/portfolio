"use client";

import React, { useState } from "react";
import { ArrowUpRight, Check, Copy, Send } from "lucide-react";
import { FadeIn } from "./MotionPrimitives";
import { ContactButton } from "./Buttons";
import { PORTFOLIO_PROFILE } from "@/content/portfolio";

interface ContactSectionProps {
  onCompanionContactHover: (entering: boolean) => void;
  onCompanionEmailCopied?: () => void;
  onCompanionEmailHover?: () => void;
}

export function ContactSection({
  onCompanionContactHover,
  onCompanionEmailCopied,
  onCompanionEmailHover,
}: ContactSectionProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PORTFOLIO_PROFILE.email);
      setCopied(true);
      onCompanionEmailCopied?.();
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      window.location.href = `mailto:${PORTFOLIO_PROFILE.email}`;
    }
  };

  return (
    <section
      id="contact"
      data-section="contact"
      className="relative flex min-h-[82vh] flex-col justify-between bg-[#0C0C0C] px-6 md:px-10 pt-24 pb-28 border-t border-[#D7E2EA]/10"
    >
      <div className="flex flex-col items-center text-center gap-6">
        <FadeIn delay={0} y={36}>
          <h2
            className="hero-heading font-black uppercase leading-none tracking-tight"
            style={{ fontSize: "clamp(3rem, 11vw, 148px)" }}
          >
            Let&apos;s build
          </h2>
        </FadeIn>

        <FadeIn delay={0.12} y={20}>
          <p className="max-w-xl text-base sm:text-lg font-light text-[#D7E2EA]/75 leading-relaxed">
            Open to software engineering internships and collaborations
            <br />
            Based in {PORTFOLIO_PROFILE.location}
            <br />
          </p>
        </FadeIn>

        <FadeIn delay={0.22} y={20}>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <ContactButton
              label="Send a Message"
              icon={<Send className="h-4 w-4" aria-hidden="true" />}
              onCompanionHover={onCompanionContactHover}
            />
            <button
              type="button"
              onClick={handleCopyEmail}
              onPointerEnter={onCompanionEmailHover}
              className="inline-flex items-center gap-2 rounded-full border border-[#D7E2EA]/25 px-5 py-3 text-xs sm:text-sm font-mono-code text-[#D7E2EA]/85 hover:bg-[#D7E2EA]/10 transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{PORTFOLIO_PROFILE.email}</span>
            </button>
          </div>
        </FadeIn>
      </div>

      {/* The 3D companion stands here (centred, above the footer) for her farewell cheer */}
      {/* Tall enough for her full height (a third of the screen) plus headroom below the buttons */}
      <div
        className="pointer-events-none"
        style={{ height: "calc(33vh + 72px)" }}
        aria-hidden="true"
        data-companion-spot="contact"
      />

      {/* Quiet Editorial Footer */}
      <footer className="relative z-20 flex w-full flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#D7E2EA]/12 pt-6 text-xs sm:text-sm text-[#D7E2EA]/55">
        <span>
          © {new Date().getFullYear()} {PORTFOLIO_PROFILE.name} ·{" "}
          {PORTFOLIO_PROFILE.location}
        </span>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <a
            href={PORTFOLIO_PROFILE.github}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#D7E2EA] transition-colors"
          >
            GitHub <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={PORTFOLIO_PROFILE.linkedin}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#D7E2EA] transition-colors"
          >
            LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={`mailto:${PORTFOLIO_PROFILE.email}`}
            className="inline-flex items-center gap-1 hover:text-[#D7E2EA] transition-colors"
          >
            Email <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={PORTFOLIO_PROFILE.resume}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#D7E2EA] transition-colors"
          >
            Résumé <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </footer>
    </section>
  );
}
