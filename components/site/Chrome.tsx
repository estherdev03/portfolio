"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { homeNav, site } from "@/content/content";
import { Logo } from "./Logo";
import { ResumeLink } from "./ResumeDialog";

/** Announcement bar + fixed nav. On the home page links scroll to sections; elsewhere they go back to `/`. */
export function Chrome() {
  const onHome = usePathname() === "/";
  const [tbOff, setTbOff] = useState(false);
  const href = (h: string) => (onHome ? h : `/${h}`);

  // The announcement bar slides away once the page scrolls past 40px (or when dismissed).
  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 40) setTbOff(true);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.body.classList.toggle("tb-off", tbOff);
  }, [tbOff]);

  // "Get in touch" scrolls to the form and puts the cursor in the first field.
  const toContact = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!onHome) return;
    const target = document.getElementById("contact");
    if (!target) return;
    e.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    window.setTimeout(() => document.getElementById("f-name")?.focus({ preventScroll: true }), reduce ? 0 : 800);
  };

  return (
    <>
      <div className="topbar" role="region" aria-label="Announcement">
        <a href={href("#contact")}>
          <b>Now:</b>{" "}
          <span className="tb-long">
            {site.availability} · {site.location} · {site.workPreference}
          </span>
          <span className="tb-short">Seeking Winter 2027 SWE internships</span> ↗
        </a>
        <button type="button" className="x" aria-label="Dismiss announcement" onClick={() => setTbOff(true)}>
          ×
        </button>
      </div>

      <header className="nav">
        <Link className="logo" href={onHome ? "#intro" : "/"} aria-label={`${site.name}, home`}>
          <Logo />
          {site.name.toUpperCase()}
        </Link>
        <nav className="menu" aria-label="Primary">
          {homeNav.map((item) => (
            <a key={item.href} href={href(item.href)}>
              {item.label}
            </a>
          ))}
        </nav>
        <ResumeLink className="padcell">
          <span className="long">View&nbsp;</span>Résumé
        </ResumeLink>
        <div className="btncell">
          <a className="launch" href={href("#contact")} onClick={toContact} data-wink>
            <span className="dots">••</span>
            <span className="long">Get in touch</span>
            <span className="short">Contact</span>
          </a>
        </div>
      </header>
    </>
  );
}
