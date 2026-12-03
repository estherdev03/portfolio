"use client";

import { useState, type FormEvent } from "react";
import { sendEmail, type ContactField } from "@/app/actions";
import { education, site } from "@/content/content";
import { ResumeLink } from "./ResumeDialog";

type Status = "idle" | "sending" | "sent" | "error";

function Field({
  id,
  name,
  label,
  error,
  optional,
  multiline,
  onInput,
  ...rest
}: {
  id: string;
  name: ContactField;
  label: string;
  error?: string;
  optional?: boolean;
  multiline?: boolean;
  onInput?: () => void;
  type?: string;
  autoComplete?: string;
  maxLength?: number;
  placeholder?: string;
}) {
  const common = {
    id,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-err` : undefined,
    required: !optional,
    onInput,
    ...rest,
  };
  return (
    <div className="field">
      <label htmlFor={id}>
        {label} {optional ? <em>Optional</em> : null}
      </label>
      {multiline ? <textarea {...common} /> : <input type="text" {...common} />}
      {error ? (
        <span className="err" id={`${id}-err`}>
          {error}
        </span>
      ) : null}
    </div>
  );
}

export function ContactSection() {
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Partial<Record<ContactField, string>>>(
    {},
  );
  const [formError, setFormError] = useState<string>();

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus("sending");
    setFormError(undefined);
    const result = await sendEmail(new FormData(form));
    if (result.success) {
      setErrors({});
      setStatus("sent");
      form.reset();
      return;
    }
    setErrors(result.fieldErrors);
    setFormError(result.formError);
    setStatus("error");
    const firstInvalid = Object.keys(result.fieldErrors)[0];
    if (firstInvalid)
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
  };
  const clear = (k: ContactField) => () => {
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const year = new Date().getFullYear();

  return (
    <section
      className="contact"
      id="contact"
      data-label="CONTACT"
      aria-labelledby="contact-title"
    >
      <div className="c1">
        <div className="lbl mono">Contact</div>
        <p className="big" id="contact-title">
          Hiring for Winter&nbsp;2027? Let’s talk.
        </p>
        <a className="mail" href={`mailto:${site.email}`}>
          {site.email}
        </a>
        <div className="links">
          <ResumeLink className="fill">VIEW RÉSUMÉ</ResumeLink>
          <a
            href={site.socials.github.href}
            target="_blank"
            rel="noopener noreferrer"
            data-wink
          >
            GITHUB ↗
          </a>
          <a
            href={site.socials.linkedin.href}
            target="_blank"
            rel="noopener noreferrer"
            data-wink
          >
            LINKEDIN ↗
          </a>
        </div>

        <div className="lbl mono flab">Send an inquiry</div>
        <form
          className="cform"
          onSubmit={onSubmit}
          noValidate
          aria-describedby={formError ? "form-error" : undefined}
        >
          <div className="two">
            <Field
              id="f-name"
              name="name"
              label="Name"
              autoComplete="name"
              maxLength={120}
              error={errors.name}
              onInput={clear("name")}
            />
            <Field
              id="f-email"
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              maxLength={254}
              error={errors.email}
              onInput={clear("email")}
            />
          </div>
          <Field
            id="f-company"
            name="company"
            label="Company"
            optional
            autoComplete="organization"
            maxLength={160}
            error={errors.company}
            onInput={clear("company")}
          />
          <Field
            id="f-msg"
            name="message"
            label="Message / role details"
            multiline
            maxLength={5000}
            placeholder="The role, team, timeline, or just hello."
            error={errors.message}
            onInput={clear("message")}
          />
          {formError ? (
            <p className="formerr" id="form-error" role="alert">
              {formError} <a href={`mailto:${site.email}`}>{site.email}</a>
            </p>
          ) : null}
          <div className="act">
            <button
              className="launch lg"
              type="submit"
              disabled={status === "sending"}
              data-wink
            >
              <span className="dots">••</span>
              <span>{status === "sending" ? "Sending…" : "Send inquiry"}</span>
            </button>
            <p
              className={`status${status === "sent" ? " ok" : ""}`}
              role="status"
              aria-live="polite"
            >
              {status === "sent"
                ? "Sent. Thank you, I’ll be in touch soon."
                : ""}
            </p>
          </div>
        </form>
      </div>

      <div className="c2 edu" id="education">
        <div className="lbl mono">Education</div>
        <dl>
          <div className="row">
            <dt>School</dt>
            <dd>{education.school}</dd>
          </div>
          <div className="row">
            <dt>Degree</dt>
            <dd>
              {education.degree}, {education.minor.replace(/^Minor/, "minor")}
            </dd>
          </div>
          <div className="row">
            <dt>GPA</dt>
            <dd>
              {education.gpa} · {education.graduation}
            </dd>
          </div>
          <div className="row">
            <dt>Based in</dt>
            <dd>
              {site.location} · {site.workPreference.replace(/^Open/, "open")}
            </dd>
          </div>
          <div className="row">
            <dt>Honours</dt>
            <dd>
              {education.honors.map((h) => `${h.title} (${h.year})`).join(", ")}
            </dd>
          </div>
          <div className="row">
            <dt>Coursework</dt>
            <dd>{education.coursework.map((c) => c.name).join(", ")}</dd>
          </div>
        </dl>
      </div>
      <div className="foot">
        {site.name.toUpperCase()} · {year}
      </div>
    </section>
  );
}
