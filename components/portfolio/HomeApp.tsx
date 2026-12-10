'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HeroSection } from './HeroSection';
import { MarqueeSection } from './MarqueeSection';
import { AboutSection } from './AboutSection';
import { ExpertiseSection } from './ExpertiseSection';
import { ProjectsSection } from './ProjectsSection';
import { ContactSection } from './ContactSection';
import {
  CompanionOverlay,
  type CompanionOverlayHandle,
} from './CompanionOverlay';
import type { SectionId } from '@/lib/companionConfig';
import { ContactFormProvider, type ContactFormEvent } from './ContactForm';
import { PageLoader, PageReadyContext } from './PageLoader';
import { COMPANION_CONFIG } from '@/lib/companionConfig';

/** Never keep visitors waiting longer than this, even if something is slow or stuck. */
const LOADER_MAX_MS = 12000;

export function HomeApp() {
  const companionRef = useRef<CompanionOverlayHandle>(null);

  // Page loader: waits for the fonts and her 3D model, then slides away.
  const [modelProgress, setModelProgress] = useState(0);
  const [modelSettled, setModelSettled] = useState(!COMPANION_CONFIG.defaultModelUrl);
  const [fontsReady, setFontsReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [pageReady, setPageReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fonts = document.fonts?.ready ?? Promise.resolve();
    void fonts.then(() => !cancelled && setFontsReady(true));
    const t = window.setTimeout(() => setTimedOut(true), LOADER_MAX_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, []);

  const handleModelProgress = useCallback((pct: number) => setModelProgress(pct), []);
  const handleModelSettled = useCallback(() => setModelSettled(true), []);

  const handleLoaderExited = useCallback(() => {
    setPageReady(true);
    companionRef.current?.greet();
  }, []);

  const loadDone = (fontsReady && modelSettled) || timedOut;
  // Fonts are a small share; her model is most of the wait.
  const loadProgress = (fontsReady ? 10 : 0) + modelProgress * 0.9;

  const handleContactHover = useCallback((entering: boolean) => {
    companionRef.current?.notifyContactHover(entering);
  }, []);

  const handleAboutContactHover = useCallback((entering: boolean) => {
    companionRef.current?.notifyContactHover(entering, 'about');
  }, []);

  const handleHeroContactHover = useCallback((entering: boolean) => {
    companionRef.current?.notifyContactHover(entering, 'hero');
  }, []);

  const handleProjectHover = useCallback((projectNumber: string) => {
    companionRef.current?.notifyProjectHover(projectNumber);
  }, []);

  const handleProjectOpen = useCallback((projectNumber: string | null) => {
    companionRef.current?.notifyProjectOpen(projectNumber);
  }, []);

  const handleContactForm = useCallback((event: ContactFormEvent) => {
    companionRef.current?.notifyContactForm(event);
  }, []);

  const handleEmailCopied = useCallback(() => {
    companionRef.current?.notifyEmailCopied();
  }, []);

  const handleEmailHover = useCallback(() => {
    companionRef.current?.notifyEmailHover();
  }, []);

  // In-page links (#about, #contact, …) scroll smoothly to their section without
  // adding the #hash to the address bar.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.('a[href^="#"]');
      const id = link?.getAttribute('href')?.slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Track which portfolio section is dominant in the viewport so the 3D companion
  // walks smoothly to each section's waypoint and triggers its contextual gesture.
  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>('[data-section]'),
    );
    if (sections.length === 0) return;

    const ratios = new Map<SectionId, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.getAttribute('data-section') as SectionId | null;
          if (id) {
            ratios.set(id, entry.intersectionRatio);
          }
        });

        let bestId: SectionId | null = null;
        let bestRatio = 0;
        ratios.forEach((ratio, id) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        });

        if (bestId && bestRatio > 0.12) {
          companionRef.current?.setActiveSection(bestId);
        }
      },
      {
        threshold: [0, 0.15, 0.3, 0.5, 0.75],
        rootMargin: '-12% 0px -18% 0px',
      },
    );

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="relative min-h-screen bg-[#0C0C0C] text-[#D7E2EA]"
      style={{ overflowX: 'clip' }}
    >
      {/* Persistent 3D Interactive Living Companion & Collapsible Studio Dock */}
      <CompanionOverlay
        ref={companionRef}
        onLoadProgress={handleModelProgress}
        onModelSettled={handleModelSettled}
      />

      {!pageReady && <PageLoader progress={loadProgress} done={loadDone} onExited={handleLoaderExited} />}

      <PageReadyContext.Provider value={pageReady}>
      <ContactFormProvider onEvent={handleContactForm}>
      <main>
        <HeroSection onCompanionContactHover={handleHeroContactHover} />
        <MarqueeSection />
        <AboutSection onCompanionContactHover={handleAboutContactHover} />
        <ExpertiseSection />
        <ProjectsSection
          onCompanionProjectHover={handleProjectHover}
          onCompanionProjectOpen={handleProjectOpen}
        />
        <ContactSection
          onCompanionContactHover={handleContactHover}
          onCompanionEmailCopied={handleEmailCopied}
          onCompanionEmailHover={handleEmailHover}
        />
      </main>
      </ContactFormProvider>
      </PageReadyContext.Provider>
    </div>
  );
}
