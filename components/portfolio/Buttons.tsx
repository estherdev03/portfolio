'use client';

import React from 'react';
import { Magnet } from './MotionPrimitives';
import { useOpenContactForm } from './ContactForm';

interface ContactButtonProps {
  label?: string;
  /** Optional icon shown after the label. */
  icon?: React.ReactNode;
  /** A link to follow instead of opening the contact form. */
  href?: string;
  onClick?: () => void;
  onCompanionHover?: (entering: boolean) => void;
  className?: string;
}

export function ContactButton({
  label = 'Contact Me',
  icon,
  href,
  onClick,
  onCompanionHover,
  className = '',
}: ContactButtonProps) {
  const baseClass = `contact-btn contact-btn-gradient inline-flex items-center justify-center gap-2.5 rounded-full px-8 py-3 sm:px-10 sm:py-3.5 md:px-12 md:py-4 text-xs sm:text-sm md:text-base font-medium uppercase tracking-widest text-white whitespace-nowrap shrink-0 transition-transform duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white cursor-pointer ${className}`;

  const openContactForm = useOpenContactForm();
  // By default every Contact Me button opens the contact form.
  if (!onClick && !href) onClick = openContactForm;

  const handlers = {
    onPointerEnter: () => onCompanionHover?.(true),
    onPointerLeave: () => onCompanionHover?.(false),
  };

  return (
    <Magnet padding={36} strength={5}>
      {onClick ? (
        <button type="button" onClick={onClick} className={baseClass} {...handlers}>
          {label}
          {icon}
        </button>
      ) : (
        <a href={href} className={baseClass} {...handlers}>
          {label}
          {icon}
        </a>
      )}
    </Magnet>
  );
}

interface LiveProjectButtonProps {
  label?: string;
  onClick?: () => void;
  onHover?: () => void;
  href?: string;
  className?: string;
}

export function LiveProjectButton({
  label = 'Inspect Build',
  onClick,
  onHover,
  href,
  className = '',
}: LiveProjectButtonProps) {
  const baseClass = `inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#D7E2EA] px-6 py-2.5 sm:px-8 sm:py-3 text-xs sm:text-sm font-medium uppercase tracking-widest text-[#D7E2EA] whitespace-nowrap shrink-0 transition-colors duration-200 hover:bg-[#D7E2EA]/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7E2EA] cursor-pointer ${className}`;

  if (onClick) {
    return (
      <button type="button" onClick={onClick} onMouseEnter={onHover} onFocus={onHover} className={baseClass}>
        {label}
      </button>
    );
  }

  return (
    <a
      href={href || '#projects'}
      target={href?.startsWith('http') ? '_blank' : undefined}
      rel={href?.startsWith('http') ? 'noreferrer' : undefined}
      className={baseClass}
    >
      {label}
    </a>
  );
}
