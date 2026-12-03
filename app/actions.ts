"use server";

/**
 * Contact form submission. Same Formspree endpoint and payload shape as the
 * previous site, with stricter validation.
 */

const FORMSPREE_ENDPOINT = "https://formspree.io/f/mwlpwdaz";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ContactField = "name" | "email" | "company" | "message";
export type ContactResult =
  | { success: true }
  | { success: false; fieldErrors: Partial<Record<ContactField, string>>; formError?: string };

const read = (fd: FormData, key: ContactField) => {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
};

export async function sendEmail(formData: FormData): Promise<ContactResult> {
  const name = read(formData, "name");
  const email = read(formData, "email");
  const company = read(formData, "company");
  const message = read(formData, "message");

  const fieldErrors: Partial<Record<ContactField, string>> = {};
  if (!name) fieldErrors.name = "Please tell me your name.";
  else if (name.length > 120) fieldErrors.name = "That name is a bit long (120 characters max).";
  if (!email) fieldErrors.email = "Email is required so I can reply.";
  else if (!EMAIL_RE.test(email) || email.length > 254) fieldErrors.email = "That email doesn't look right.";
  if (company.length > 160) fieldErrors.company = "160 characters max.";
  if (!message) fieldErrors.message = "Add a short message or role details.";
  else if (message.length > 5000) fieldErrors.message = "5000 characters max.";

  if (Object.keys(fieldErrors).length > 0) return { success: false, fieldErrors };

  const payload: Record<string, string> = { name, email, message };
  if (company) payload.company = company;

  try {
    const response = await fetch(FORMSPREE_ENDPOINT, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const data: unknown = await response.json().catch(() => null);
      console.error("Formspree submission failed", response.status, data);
      throw new Error(`Formspree responded ${response.status}`);
    }
    return { success: true };
  } catch (error) {
    console.error("Formspree submission error:", error);
    return {
      success: false,
      fieldErrors: {},
      formError: `Couldn't send right now. Please try again, or email me directly.`,
    };
  }
}
