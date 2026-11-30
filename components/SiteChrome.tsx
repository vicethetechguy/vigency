"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowUpRight, Asterisk, Menu, X } from "lucide-react";
import { Logo } from "./ui";
import { StripeLink } from "./StripeTransition";
import { SKILLS } from "@/lib/skills";

export const COMMUNITY_URL = "https://chat.whatsapp.com/FE1MVRwyBZf2zyQucuEkf1";
export const external = { target: "_blank", rel: "noopener noreferrer" } as const;

export const NAV_LINKS = [
  ["Skills", "skills"],
  ["Bootcamps", "bootcamps"],
  ["How it works", "how-it-works"],
  ["Zero Club", "zero-club"],
  ["FAQs", "faq"],
] as const;

/** On the home page links are plain anchors; elsewhere they lead back home with the stripe transition. */
function NavLink({ id, home, children, onClick }: { id: string; home: boolean; children: React.ReactNode; onClick?: () => void }) {
  return home ? (
    <a href={`#${id}`} onClick={onClick}>{children}</a>
  ) : (
    <StripeLink href={`/#${id}`} onClick={onClick}>{children}</StripeLink>
  );
}

export function Spark({ className = "" }: { className?: string }) {
  return (
    <span className={`spark ${className}`} aria-hidden="true">
      <Asterisk size={18} strokeWidth={2.5} />
    </span>
  );
}

export function SiteHeader({ home = false }: { home?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const logo = (
    <>
      <Logo />
    </>
  );

  return (
    <header className={`site-header${menuOpen ? " is-open" : ""}`}>
      <div className="wrap header-bar">
        {home ? (
          <a href="#top" className="logo-chip" aria-label="Vigency home">{logo}</a>
        ) : (
          <StripeLink href="/" className="logo-chip" aria-label="Vigency home">{logo}</StripeLink>
        )}
        <nav className="header-nav" aria-label="Main">
          {NAV_LINKS.map(([label, id]) => (
            <NavLink key={id} id={id} home={home}>{label}</NavLink>
          ))}
        </nav>
        <div className="header-actions">
          {home ? (
            <a href="#bootcamps" className="pill pill-line">AI bootcamps</a>
          ) : (
            <StripeLink href="/#bootcamps" className="pill pill-line">AI bootcamps</StripeLink>
          )}
          <a href={COMMUNITY_URL} {...external} className="pill pill-ink">Join community</a>
        </div>
        <button
          type="button"
          className="menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      <div id="mobile-menu" className="mobile-menu" hidden={!menuOpen}>
        <nav className="wrap" aria-label="Mobile">
          {NAV_LINKS.map(([label, id]) => (
            <NavLink key={id} id={id} home={home} onClick={() => setMenuOpen(false)}>{label}</NavLink>
          ))}
          <a href={COMMUNITY_URL} {...external} className="btn btn-ink btn-block" onClick={() => setMenuOpen(false)}>
            Join community <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ home = false }: { home?: boolean }) {
  const year = new Date().getFullYear();
  return (
    <footer className="wrap site-footer">
      <div className="footer-card">
        <div className="footer-panel">
          {home ? (
            <a href="#top" className="footer-logo" aria-label="Back to top"><Logo /></a>
          ) : (
            <StripeLink href="/" className="footer-logo" aria-label="Vigency home"><Logo /></StripeLink>
          )}
          <span className="badge-round badge-pink">AI<br />skills</span>
          <div className="footer-photo">
            <Image src="/assets/students-campus.jpg" alt="" fill sizes="(max-width: 900px) 60vw, 22vw" className="cover mono" />
          </div>
        </div>

        <div className="footer-main">
          <nav className="footer-nav" aria-label="Footer">
            {NAV_LINKS.map(([label, id]) => (
              <NavLink key={id} id={id} home={home}>{label}</NavLink>
            ))}
          </nav>
          <div className="footer-head">
            <h2>Build your<br />AI skill stack</h2>
            <Spark />
          </div>
          <div className="footer-tiles">
            <div className="tile tile-pink">
              <span className="skill-n">01</span>
              <h3>Skills</h3>
              <ul>
                {SKILLS.map((s) => (
                  <li key={s.slug}><StripeLink href={`/skills/${s.slug}`}>{s.title}</StripeLink></li>
                ))}
              </ul>
            </div>
            <div className="tile tile-gray">
              <span className="skill-n">02</span>
              <h3>Community</h3>
              <ul>
                <li><a href={COMMUNITY_URL} {...external}>WhatsApp community</a></li>
                <li><a href="https://www.zeroclubs.xyz" {...external}>Zero Club</a></li>
                <li><NavLink id="bootcamps" home={home}>Upcoming bootcamps</NavLink></li>
                <li><NavLink id="faq" home={home}>FAQs</NavLink></li>
              </ul>
            </div>
          </div>
          <div className="footer-base">
            <span>&copy; {year} Vigency. AI skills for the next generation of professionals.</span>
            {home ? <a href="#top">Back to top</a> : <StripeLink href="/">Back to home</StripeLink>}
          </div>
        </div>
      </div>
    </footer>
  );
}
