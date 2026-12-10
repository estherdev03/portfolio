'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { PORTFOLIO_PROFILE } from '@/content/portfolio';

/** True once the loader has gone and the page is on show (entrance animations wait for it). */
export const PageReadyContext = createContext(true);
export const usePageReady = () => useContext(PageReadyContext);

interface PageLoaderProps {
  /** Real loading progress, 0–100. */
  progress: number;
  /** Everything needed is loaded. */
  done: boolean;
  /** The loader has finished leaving; the page can take over. */
  onExited: () => void;
}

const MIN_SHOW_MS = 900;

function statusFor(pct: number, done: boolean) {
  if (done && pct >= 100) return 'Ready';
  if (pct < 35) return 'Setting the stage';
  if (pct < 85) return 'Waking up mini Esther';
  return 'Final touches';
}

export function PageLoader({ progress, done, onExited }: PageLoaderProps) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const shownRef = useRef(0);
  const targetRef = useRef(0);
  const startedAt = useRef(0);

  useEffect(() => {
    startedAt.current = performance.now();
  }, []);

  useEffect(() => {
    targetRef.current = done ? 100 : Math.min(progress, 96);
  }, [done, progress]);

  // The counter eases toward the real progress, so it never jumps or stalls visibly.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const target = targetRef.current;
      const rate = target >= 100 ? 7 : 3;
      let next = shownRef.current + (target - shownRef.current) * (1 - Math.exp(-rate * dt));
      if (target - next < 0.4) next = target;
      shownRef.current = next;
      setShown(next);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Once it reads 100%, hold a beat, then leave.
  useEffect(() => {
    if (leaving || !done || shown < 100) return;
    const wait = Math.max(250, MIN_SHOW_MS - (performance.now() - startedAt.current));
    const t = window.setTimeout(() => setLeaving(true), wait);
    return () => window.clearTimeout(t);
  }, [done, shown, leaving]);

  // No scrolling the page underneath while loading.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const pct = Math.round(shown);

  return (
    <motion.div
      role="progressbar"
      aria-label="Loading portfolio"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      initial={false}
      animate={leaving ? (reduceMotion ? { opacity: 0 } : { y: '-100%' }) : { y: 0, opacity: 1 }}
      transition={{ duration: reduceMotion ? 0.35 : 0.85, ease: [0.76, 0, 0.24, 1] }}
      onAnimationComplete={() => {
        if (leaving) onExited();
      }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#0C0C0C] px-6"
    >
      <motion.div
        animate={leaving && !reduceMotion ? { opacity: 0, y: -40 } : { opacity: 1, y: 0 }}
        initial={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
        className="flex w-full flex-col items-center"
      >
        <p className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.3em] text-[#D7E2EA]/55">
          <span className="h-1.5 w-1.5 rounded-full bg-[#B600A8] animate-pulse" />
          Portfolio
        </p>

        <h1
          className="hero-heading mt-4 text-center font-black uppercase leading-none tracking-tight"
          style={{ fontSize: 'clamp(2.8rem, 10vw, 136px)' }}
        >
          {PORTFOLIO_PROFILE.name}
        </h1>

        <div className="mt-10 w-[min(440px,76vw)]">
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#D7E2EA]/12">
            <div
              className="h-full rounded-full"
              style={{
                width: `${shown}%`,
                background: 'linear-gradient(90deg, #7621B0 0%, #B600A8 55%, #BE4C00 100%)',
                boxShadow: '0 0 12px rgba(182, 0, 168, 0.55)',
              }}
            />
          </div>
          <div className="mt-3 flex items-baseline justify-between font-mono-code text-[11px] uppercase tracking-[0.2em] text-[#D7E2EA]/55">
            <span>
              {statusFor(shown, done)}
              {shown < 100 ? '…' : ''}
            </span>
            <span className="text-[#D7E2EA]">{pct}%</span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
