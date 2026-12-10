'use client';

import React, { useRef, useState } from 'react';
import { motion, useInView, useScroll, useTransform, type MotionValue } from 'motion/react';
import { usePageReady } from './PageLoader';

interface FadeInProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  x?: number;
  y?: number;
  className?: string;
}

export function FadeIn({
  children,
  delay = 0,
  duration = 0.7,
  x = 0,
  y = 30,
  className = '',
}: FadeInProps) {
  // Waits for the page loader to leave, so the first screen's entrance isn't played behind it.
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '50px', amount: 0 });
  const pageReady = usePageReady();
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x, y }}
      animate={inView && pageReady ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x, y }}
      transition={{ duration, delay, ease: [0.25, 0.1, 0.25, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MagnetProps {
  children: React.ReactNode;
  padding?: number;
  strength?: number;
  className?: string;
}

export function Magnet({
  children,
  padding = 48,
  strength = 4,
  className = '',
}: MagnetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;

    if (
      Math.abs(dx) < rect.width / 2 + padding &&
      Math.abs(dy) < rect.height / 2 + padding
    ) {
      setActive(true);
      setOffset({ x: dx / strength, y: dy / strength });
    } else {
      setActive(false);
      setOffset({ x: 0, y: 0 });
    }
  };

  const handleMouseLeave = () => {
    setActive(false);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`inline-block ${className}`}
    >
      <div
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
          transition: active ? 'transform 0.3s ease-out' : 'transform 0.6s ease-in-out',
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
}

interface CharProps {
  char: string;
  progress: MotionValue<number>;
  range: [number, number];
}

function AnimatedChar({ char, progress, range }: CharProps) {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return (
    <span className="relative inline-block">
      <span className="opacity-20">{char === ' ' ? '\u00A0' : char}</span>
      <motion.span
        style={{ opacity }}
        className="absolute inset-0"
      >
        {char === ' ' ? '\u00A0' : char}
      </motion.span>
    </span>
  );
}

interface AnimatedTextProps {
  text: string;
  className?: string;
}

export function AnimatedText({ text, className = '' }: AnimatedTextProps) {
  const containerRef = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.8', 'end 0.25'],
  });

  const words = text.split(' ');
  const totalChars = text.length;
  // Index of each word's first character in the whole text.
  const wordStarts: number[] = [];
  words.reduce((index, word) => {
    wordStarts.push(index);
    return index + word.length + 1;
  }, 0);

  return (
    <p ref={containerRef} className={className}>
      {words.map((word, wIdx) => {
        const letters = word.split('');
        const wordStart = wordStarts[wIdx];
        return (
          <span key={`${word}-${wIdx}`} className="inline-block whitespace-nowrap mr-[0.28em]">
            {letters.map((char, cIdx) => {
              const globalIdx = wordStart + cIdx;
              const start = globalIdx / totalChars;
              const end = Math.min(1, start + 1 / Math.max(12, totalChars * 0.14));
              return (
                <AnimatedChar
                  key={`${globalIdx}-${char}`}
                  char={char}
                  progress={scrollYProgress}
                  range={[start, end]}
                />
              );
            })}
          </span>
        );
      })}
    </p>
  );
}
