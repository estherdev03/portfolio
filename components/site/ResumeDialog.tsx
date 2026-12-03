"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { site } from "@/content/content";

const OPEN_EVENT = "resume:open";

/**
 * A link to the résumé PDF. On desktop it opens the in-page viewer; on phones (and if
 * <dialog> isn't supported) it falls through to the PDF itself in a new tab.
 */
export function ResumeLink({ className, children }: { className?: string; children: ReactNode }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (window.matchMedia("(max-width: 900px)").matches) return;
    if (typeof HTMLDialogElement !== "function") return;
    e.preventDefault();
    window.dispatchEvent(new Event(OPEN_EVENT));
  };
  return (
    <a className={className} href={site.resume} target="_blank" rel="noopener" onClick={onClick} data-wink>
      {children}
    </a>
  );
}

/** The résumé viewer. Mount once (in the root layout). */
export function ResumeDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<"idle" | "ready" | "missing">("idle");
  const checked = useRef(false);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    const open = () => {
      if (!dlg.open) dlg.showModal();
      document.documentElement.classList.add("lock");
      if (checked.current) return;
      checked.current = true;
      fetch(site.resume, { method: "HEAD" })
        .then((r) => setState(r.ok || r.status === 405 ? "ready" : "missing"))
        .catch(() => setState("missing"));
    };
    const onClose = () => document.documentElement.classList.remove("lock");
    const onBackdrop = (e: globalThis.MouseEvent) => {
      if (e.target === dlg) dlg.close();
    };
    window.addEventListener(OPEN_EVENT, open);
    dlg.addEventListener("close", onClose);
    dlg.addEventListener("click", onBackdrop);
    return () => {
      window.removeEventListener(OPEN_EVENT, open);
      dlg.removeEventListener("close", onClose);
      dlg.removeEventListener("click", onBackdrop);
    };
  }, []);

  return (
    <dialog ref={ref} className={`cv${state === "missing" ? " missing" : ""}`} aria-labelledby="cvTitle">
      <span className="brk tl" />
      <span className="brk tr" />
      <span className="brk bl" />
      <span className="brk br" />
      <div className="bar">
        <div className="t" id="cvTitle">
          Résumé <span>· {site.name}</span>
        </div>
        <a href={site.resume} download>
          Download
        </a>
        <a href={site.resume} target="_blank" rel="noopener">
          Open ↗
        </a>
        <button type="button" className="close" aria-label="Close résumé" onClick={() => ref.current?.close()}>
          ×
        </button>
      </div>
      <div className="view">
        {state === "ready" ? <iframe src={`${site.resume}#view=FitH&navpanes=0`} title={`${site.name} résumé`} /> : null}
        <div className="miss">
          <div>
            <p>The résumé couldn’t load in this window.</p>
            <div className="links">
              <a href={site.resume} target="_blank" rel="noopener">
                Open in a new tab ↗
              </a>
              <a href={`mailto:${site.email}?subject=${encodeURIComponent("Résumé request")}`}>Email for a copy</a>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
