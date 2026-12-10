'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform, AnimatePresence, type MotionValue } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, X } from 'lucide-react';
import { FadeIn } from './MotionPrimitives';
import { LiveProjectButton } from './Buttons';
import { PROJECTS_DATA, type ProjectItem } from '@/content/portfolio';

interface StickyCardProps {
  project: ProjectItem;
  index: number;
  totalCards: number;
  progress: MotionValue<number>;
  onInspect: (project: ProjectItem) => void;
  onHoverInspect: (project: ProjectItem) => void;
}

function StickyProjectCard({
  project,
  index,
  totalCards,
  progress,
  onInspect,
  onHoverInspect,
}: StickyCardProps) {
  const rangeStart = index / totalCards;
  const targetScale = 1 - (totalCards - 1 - index) * 0.03;
  const scale = useTransform(progress, [rangeStart, 1], [1, targetScale]);
  const [imgError, setImgError] = useState(false);

  return (
    <div className="sticky top-16 sm:top-20 md:top-24 h-[84vh] flex items-start justify-center">
      <motion.article
        style={{
          scale,
          top: `${index * 24}px`,
          transformOrigin: 'top center',
        }}
        className="relative w-full max-w-6xl rounded-[34px] sm:rounded-[44px] md:rounded-[54px] border-2 border-[#D7E2EA]/85 bg-[#0C0C0C] p-5 sm:p-7 md:p-9 shadow-2xl"
      >
        {/* Top Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-[#D7E2EA]/12">
          <div className="flex items-center gap-4 sm:gap-6">
            <span
              className="hero-heading font-black leading-none tabular-nums"
              style={{ fontSize: 'clamp(2.4rem, 6vw, 5.2rem)' }}
            >
              {project.number}
            </span>
            <div className="flex flex-col">
              <span className="text-xs sm:text-sm text-[#D7E2EA]/60 tracking-wide">
                {project.category} · {project.status}
              </span>
              <h3
                className="font-bold uppercase tracking-tight text-[#D7E2EA]"
                style={{ fontSize: 'clamp(1.2rem, 2.5vw, 2.25rem)' }}
              >
                {project.name}
              </h3>
            </div>
          </div>

          <LiveProjectButton
            label="Inspect Build"
            onClick={() => onInspect(project)}
            onHover={() => onHoverInspect(project)}
          />
        </div>

        {/* Bottom 2-Column Content & Visual Grid */}
        <div className="mt-5 sm:mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-stretch">
          {/* Left Column (42% / 5 cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-3">
              <p className="text-base sm:text-lg font-medium text-[#D7E2EA] leading-snug">
                {project.tagline}
              </p>
              <p className="text-sm font-light text-[#D7E2EA]/70 leading-relaxed">
                {project.summary}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3 border-t border-[#D7E2EA]/12 pt-4">
              {project.highlights.map((h) => (
                <div key={h.label} className="flex items-baseline justify-between gap-3">
                  <span className="text-xs text-[#D7E2EA]/50">{h.label}</span>
                  <span className="font-mono-code text-xs sm:text-sm text-[#BBCCD7] text-right">
                    {h.value}
                  </span>
                </div>
              ))}
            </div>

            <p className="font-mono-code text-xs text-[#D7E2EA]/50 truncate">
              {project.stack}
            </p>
          </div>

          {/* Right Column (58% / 7 cols): Generated 3D Showcase Artwork */}
          <div className="lg:col-span-7 overflow-hidden rounded-[24px] sm:rounded-[34px] md:rounded-[40px] border border-[#D7E2EA]/15 bg-[#13151B] min-h-[210px] sm:min-h-[290px] lg:min-h-[340px] relative">
            {!imgError ? (
              <Image
                src={project.image}
                alt={`Abstract 3D artwork for ${project.name}`}
                fill
                sizes="(min-width: 1024px) 680px, 100vw"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center p-8 text-center">
                <span className="hero-heading text-2xl font-bold uppercase">
                  {project.name}
                </span>
              </div>
            )}
          </div>
        </div>
      </motion.article>
    </div>
  );
}

interface ProjectsSectionProps {
  onCompanionProjectHover?: (projectNumber: string) => void;
  /** A project card opened (its number) or closed (null). */
  onCompanionProjectOpen?: (projectNumber: string | null) => void;
}

export function ProjectsSection({ onCompanionProjectHover, onCompanionProjectOpen }: ProjectsSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  // Let the companion react whenever a card opens or closes.
  useEffect(() => {
    onCompanionProjectOpen?.(selectedProject ? selectedProject.number : null);
  }, [selectedProject, onCompanionProjectOpen]);

  // Freeze the page behind the open project panel so it doesn't scroll along with it.
  const isPanelOpen = selectedProject !== null;
  useEffect(() => {
    if (!isPanelOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isPanelOpen]);

  return (
    <section
      id="projects"
      data-section="projects"
      className="relative z-10 -mt-10 sm:-mt-12 md:-mt-14 rounded-t-[40px] sm:rounded-t-[50px] md:rounded-t-[60px] bg-[#0C0C0C] px-5 sm:px-8 md:px-10 pt-20 sm:pt-24 md:pt-28 pb-16"
    >
      <FadeIn delay={0} y={40}>
        <h2
          className="hero-heading font-black uppercase leading-none tracking-tight text-center mb-12 sm:mb-16 md:mb-20"
          style={{ fontSize: 'clamp(3rem, 11vw, 150px)' }}
        >
          Projects
        </h2>
      </FadeIn>

      <div ref={containerRef} className="relative flex flex-col gap-6">
        {PROJECTS_DATA.map((project, idx) => (
          <StickyProjectCard
            key={project.number}
            project={project}
            index={idx}
            totalCards={PROJECTS_DATA.length}
            progress={scrollYProgress}
            onInspect={setSelectedProject}
            onHoverInspect={(p) => onCompanionProjectHover?.(p.number)}
          />
        ))}
      </div>

      {/* Fullscreen Project Architecture Inspector Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSelectedProject(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.24 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto overscroll-contain rounded-3xl border border-[#D7E2EA]/25 bg-[#121318] p-6 sm:p-9 text-[#D7E2EA]"
            >
              <button
                type="button"
                aria-label="Close project details"
                onClick={() => setSelectedProject(null)}
                className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-[#D7E2EA]/20 text-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <p className="text-xs sm:text-sm text-[#D7E2EA]/60">
                {selectedProject.number} · {selectedProject.category} · {selectedProject.status}
              </p>
              <h3 className="mt-1 text-3xl sm:text-4xl font-black uppercase tracking-tight text-white">
                {selectedProject.name}
              </h3>

              <div className="relative mt-5 overflow-hidden rounded-2xl border border-[#D7E2EA]/15 aspect-video bg-[#0C0C0C]">
                <Image
                  src={selectedProject.image}
                  alt={`Abstract 3D artwork for ${selectedProject.name}`}
                  fill
                  sizes="(min-width: 896px) 830px, 100vw"
                  className="h-full w-full object-cover"
                />
              </div>

              <p className="mt-6 text-base sm:text-lg text-[#D7E2EA]/85 leading-relaxed">
                {selectedProject.summary}
              </p>

              <div className="mt-6 border-t border-[#D7E2EA]/12 pt-5">
                <h4 className="text-xs uppercase tracking-widest text-[#D7E2EA]/55 mb-3">
                  What I Built
                </h4>
                <ul className="space-y-2.5 text-sm sm:text-base text-[#D7E2EA]/80">
                  {selectedProject.architecture.map((point) => (
                    <li key={point} className="flex items-start gap-3">
                      <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#BBCCD7] shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#D7E2EA]/12 pt-5">
                <span className="font-mono-code text-xs sm:text-sm text-[#BBCCD7]">
                  {selectedProject.stack}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={`/work/${selectedProject.slug}`}
                    className="inline-flex items-center gap-2 rounded-full border border-[#D7E2EA]/35 px-5 py-2.5 text-xs font-medium uppercase tracking-widest text-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors"
                  >
                    Full Case Study <ArrowUpRight className="h-4 w-4" />
                  </Link>
                  <a
                    href={selectedProject.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[#D7E2EA]/35 px-5 py-2.5 text-xs font-medium uppercase tracking-widest text-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors"
                  >
                    GitHub <ArrowUpRight className="h-4 w-4" />
                  </a>
                  <a
                    href={selectedProject.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#D7E2EA] px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-[#0C0C0C] hover:bg-white transition-colors"
                  >
                    Live Demo <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
