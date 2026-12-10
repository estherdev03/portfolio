'use client';

import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Check, X } from 'lucide-react';
import { PORTFOLIO_PROFILE } from '@/content/portfolio';
import { sendEmail } from '@/app/actions';

export type ContactFormEvent = 'open' | 'close' | 'sent';

const ContactFormContext = createContext<() => void>(() => {});

/** Opens the contact form from anywhere on the page (e.g. every Contact Me button). */
export const useOpenContactForm = () => useContext(ContactFormContext);

interface ContactFormProviderProps {
  children: React.ReactNode;
  /** Lets the companion react to the form opening, closing and sending. */
  onEvent?: (event: ContactFormEvent) => void;
}

export function ContactFormProvider({ children, onEvent }: ContactFormProviderProps) {
  const [open, setOpen] = useState(false);
  const openForm = useCallback(() => setOpen(true), []);

  useEffect(() => {
    onEvent?.(open ? 'open' : 'close');
  }, [open, onEvent]);

  return (
    <ContactFormContext.Provider value={openForm}>
      {children}
      <AnimatePresence>
        {open && <ContactFormModal onClose={() => setOpen(false)} onSent={() => onEvent?.('sent')} />}
      </AnimatePresence>
    </ContactFormContext.Provider>
  );
}

type Status = 'idle' | 'sending' | 'sent' | 'error';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ContactFormModal({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const id = useId();
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState({ name: '', email: '', company: '', message: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof values, string>>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [formError, setFormError] = useState<string>();

  useEffect(() => {
    firstFieldRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const update = (field: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const validate = () => {
    const next: typeof errors = {};
    if (!values.name.trim()) next.name = 'Please add your name.';
    if (!values.email.trim()) next.email = 'Please add your email.';
    else if (!EMAIL_PATTERN.test(values.email.trim())) next.email = 'That email looks off.';
    if (!values.message.trim()) next.message = 'Say a little about the role, or just hello.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending' || !validate()) return;
    const payload = {
      name: values.name.trim(),
      email: values.email.trim(),
      company: values.company.trim(),
      message: values.message.trim(),
    };

    // Sent through the server action in app/actions.ts (Formspree), which validates again.
    setStatus('sending');
    setFormError(undefined);
    const data = new FormData();
    Object.entries(payload).forEach(([k, v]) => data.append(k, v));
    try {
      const result = await sendEmail(data);
      if (result.success) {
        setStatus('sent');
        onSent();
        return;
      }
      setErrors(result.fieldErrors);
      setFormError(result.formError);
      setStatus(result.formError ? 'error' : 'idle');
    } catch {
      setStatus('error');
    }
  };

  const field = (name: keyof typeof values) => ({
    id: `${id}-${name}`,
    name,
    value: values[name],
    onChange: update(name),
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${id}-${name}-err` : undefined,
    className:
      'mt-2 w-full border-0 border-b bg-transparent px-0 py-2.5 text-base text-white placeholder:text-[#D7E2EA]/30 outline-none transition-colors ' +
      (errors[name] ? 'border-rose-400/80 focus:border-rose-300' : 'border-[#D7E2EA]/25 focus:border-[#D7E2EA]'),
  });

  const label = (name: keyof typeof values, text: string, optional = false) => (
    <label
      htmlFor={`${id}-${name}`}
      className="flex items-baseline justify-between font-mono-code text-[11px] uppercase tracking-[0.2em] text-[#D7E2EA]/55"
    >
      <span>{text}</span>
      {optional && <span className="text-[#D7E2EA]/35">Optional</span>}
    </label>
  );

  const errorText = (name: keyof typeof values) =>
    errors[name] ? (
      <p id={`${id}-${name}-err`} className="mt-1.5 text-xs text-rose-300">
        {errors[name]}
      </p>
    ) : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-8"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ duration: 0.24 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#D7E2EA]/25 bg-[#121318] p-6 sm:p-10 text-[#D7E2EA]"
      >
        <button
          type="button"
          aria-label="Close contact form"
          onClick={onClose}
          className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-[#D7E2EA]/20 text-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <p className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.2em] text-[#D7E2EA]/60">
          <span className="h-1.5 w-1.5 rounded-full bg-[#BBCCD7]" />
          Send an inquiry
        </p>
        <h3 id={`${id}-title`} className="mt-3 text-3xl sm:text-4xl font-black uppercase tracking-tight text-white">
          Let&apos;s talk
        </h3>
        <p className="mt-3 text-sm sm:text-base font-light text-[#D7E2EA]/70 leading-relaxed">
          Hiring for an internship, starting a collaboration, or just saying hi? Drop a note and I&apos;ll get back to you.
        </p>

        {status === 'sent' ? (
          <div className="mt-10 flex flex-col items-start gap-5 border-t border-[#D7E2EA]/12 pt-8">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-emerald-400/40 text-emerald-300">
              <Check className="h-5 w-5" />
            </span>
            <p className="text-lg text-white">Message sent. Thank you!</p>
            <p className="text-sm text-[#D7E2EA]/60">
              I&apos;ll reply to {values.email.trim()} soon.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#D7E2EA]/35 px-6 py-2.5 text-xs font-medium uppercase tracking-widest text-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="mt-8 flex flex-col gap-7 border-t border-[#D7E2EA]/12 pt-8">
            <div className="grid gap-7 sm:grid-cols-2 sm:gap-6">
              <div>
                {label('name', 'Name')}
                <input type="text" required autoComplete="name" maxLength={120} ref={firstFieldRef} {...field('name')} />
                {errorText('name')}
              </div>
              <div>
                {label('email', 'Email')}
                <input type="email" required autoComplete="email" maxLength={254} {...field('email')} />
                {errorText('email')}
              </div>
            </div>
            <div>
              {label('company', 'Company', true)}
              <input type="text" autoComplete="organization" maxLength={160} {...field('company')} />
              {errorText('company')}
            </div>
            <div>
              {label('message', 'Message / role details')}
              <textarea
                required
                rows={5}
                maxLength={5000}
                placeholder="The role, team, timeline, or just hello."
                {...field('message')}
                className={field('message').className + ' resize-y min-h-[120px]'}
              />
              {errorText('message')}
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <button
                type="submit"
                disabled={status === 'sending'}
                className="contact-btn contact-btn-gradient inline-flex items-center justify-center gap-2 rounded-full px-9 py-3.5 text-xs sm:text-sm font-medium uppercase tracking-widest text-white transition-transform duration-200 active:scale-95 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white cursor-pointer"
              >
                {status === 'sending' ? 'Sending…' : 'Send inquiry'}
                {status !== 'sending' && <ArrowUpRight className="h-4 w-4" />}
              </button>
              <p role="status" aria-live="polite" className="text-sm text-rose-300">
                {status === 'error' && (
                  <>
                    {formError ?? <>Couldn&apos;t send just now. Try again, or email</>}{' '}
                    <a href={`mailto:${PORTFOLIO_PROFILE.email}`} className="underline underline-offset-4">
                      {PORTFOLIO_PROFILE.email}
                    </a>
                    .
                  </>
                )}
              </p>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
