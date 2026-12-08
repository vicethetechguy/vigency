"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, LayoutDashboard, Menu, Search, Star, UserRound, X } from "lucide-react";
import { Logo } from "@/components/ui";
import { StripeLink, useStripeNav } from "@/components/StripeTransition";
import { avatarFor } from "@/lib/avatars";
import { SKILLS } from "@/lib/skills";

export const COMMUNITY_URL = "https://chat.whatsapp.com/FE1MVRwyBZf2zyQucuEkf1";
export const external = { target: "_blank", rel: "noopener noreferrer" } as const;
const EASE = [0.22, 1, 0.36, 1] as const;

/** The four menu destinations, in the order of the reference menu. */
export const MENU_LINKS = [
  { label: "Explore", href: "/explore" },
  { label: "Testimonials", href: "/testimonials" },
  { label: "Courses", href: "/courses" },
  { label: "Blog", href: "/blog" },
] as const;

/* ---------------------------------------------------------------- small pieces */

export function Avatar({ seed, size = "md", label }: { seed: string; size?: "md" | "lg"; label?: string }) {
  const a = avatarFor(seed);
  return (
    <span className={`vx-avatar${size === "lg" ? " is-lg" : ""}`} style={{ background: a.color }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {a.emoji}
    </span>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="vx-stars" role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} fill="currentColor" className={n <= Math.round(value) ? undefined : "is-off"} aria-hidden="true" />
      ))}
    </span>
  );
}

export function Marquee({ items }: { items: { text: string; seed?: string }[] }) {
  const list = [...items, ...items];
  return (
    <div className="vx-marquee" aria-hidden="true">
      <div className="vx-marquee-track">
        {list.map((item, i) => (
          <span key={i} className="vx-marquee-item">
            {item.seed ? <Avatar seed={item.seed} /> : <b>✳</b>}
            {item.text}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Who is signed in, fetched on the client so pages can stay static. */
export function useMe() {
  const [me, setMe] = useState<{ id: string; name: string; email: string } | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => live && setMe(d.user ?? null))
      .catch(() => live && setMe(null));
    return () => {
      live = false;
    };
  }, []);
  return me;
}

/* ---------------------------------------------------------------- menu */

function MenuOverlay({ onClose, signedIn }: { onClose: () => void; signedIn: boolean }) {
  const go = useStripeNav();
  const reduce = useReducedMotion();
  const [q, setQ] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    onClose();
    go(q.trim() ? `/explore?q=${encodeURIComponent(q.trim())}` : "/explore");
  };

  return (
    <motion.div
      className="vx-menu"
      id="site-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      initial={reduce ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)" }}
      animate={reduce ? { opacity: 1 } : { clipPath: "inset(0 0 0% 0)" }}
      exit={reduce ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)" }}
      transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
    >
      <div className="vx-menu-top">
        <StripeLink href="/" className="vx-menu-logo" aria-label="Vigency home" onClick={onClose}>
          <Logo />
        </StripeLink>
        <button ref={closeRef} type="button" className="vx-menu-close-x" onClick={onClose} aria-label="Close menu">
          <X size={22} />
        </button>
      </div>

      <form className="vx-menu-search" role="search" onSubmit={search}>
        <Search size={18} aria-hidden="true" />
        <label htmlFor="menu-q" className="vx-sr">Search projects</label>
        <input id="menu-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by skill, project or creator" />
      </form>

      <nav className="vx-menu-links" aria-label="Main">
        {MENU_LINKS.map((l, i) => (
          <motion.div
            key={l.href}
            initial={reduce ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE, delay: 0.18 + i * 0.07 }}
          >
            <StripeLink href={l.href} onClick={onClose}>
              {l.label}
              <ArrowUpRight size={44} aria-hidden="true" />
            </StripeLink>
          </motion.div>
        ))}
      </nav>

      <div className="vx-menu-account">
        {signedIn ? (
          <StripeLink href="/dashboard" onClick={onClose}><LayoutDashboard size={16} /> My dashboard</StripeLink>
        ) : (
          <StripeLink href="/signin" onClick={onClose}><UserRound size={16} /> Sign in</StripeLink>
        )}
        <a href={COMMUNITY_URL} {...external}>Join community <ArrowUpRight size={16} /></a>
      </div>

      <button type="button" className="vx-menu-close" onClick={onClose}>Close menu</button>
    </motion.div>
  );
}

/* ---------------------------------------------------------------- header + footer */

export function Header() {
  const [open, setOpen] = useState(false);
  const me = useMe();
  const pathname = usePathname();
  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined);

  return (
    <>
      <header className="vx-header">
        <div className="vx-wrap vx-header-bar">
          <StripeLink href="/" className="vx-logo" aria-label="Vigency home">
            <Logo />
          </StripeLink>
          <nav className="vx-header-nav" aria-label="Main">
            {MENU_LINKS.map((l) => (
              <StripeLink key={l.href} href={l.href} aria-current={current(l.href)}>{l.label}</StripeLink>
            ))}
          </nav>
          <div className="vx-header-actions">
            {me ? (
              <StripeLink href="/dashboard" className="vx-btn vx-btn-dark vx-btn-sm">
                <LayoutDashboard size={16} aria-hidden="true" /> Dashboard
              </StripeLink>
            ) : (
              <StripeLink href="/signin" className="vx-btn vx-btn-dark vx-btn-sm">Sign in</StripeLink>
            )}
            <StripeLink href="/courses" className="vx-btn vx-btn-yellow vx-btn-sm">Get a course</StripeLink>
            <button type="button" className="vx-menu-btn" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} aria-controls="site-menu">
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>
      <AnimatePresence>{open && <MenuOverlay onClose={() => setOpen(false)} signedIn={Boolean(me)} />}</AnimatePresence>
    </>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="vx-wrap vx-footer">
      <div className="vx-footer-card">
        <div className="vx-footer-brand">
          <StripeLink href="/" className="vx-logo" aria-label="Vigency home"><Logo /></StripeLink>
          <h2 className="vx-footer-big">Pro work in <span className="vx-yellow">under 2 days.</span></h2>
          <p className="vx-footer-sub">
            AI skills that let you finish, in under two days, the tasks top professionals take one to three months to do.
          </p>
          <StripeLink href="/courses" className="vx-btn vx-btn-yellow vx-btn-sm">Get a course</StripeLink>
        </div>
        <div className="vx-footer-cols">
          <div>
            <h3>Explore</h3>
            <ul>
              {SKILLS.map((s) => (
                <li key={s.slug}><StripeLink href={`/explore/${s.slug}`}>{s.title}</StripeLink></li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Vigency</h3>
            <ul>
              {MENU_LINKS.map((l) => (
                <li key={l.href}><StripeLink href={l.href}>{l.label}</StripeLink></li>
              ))}
              <li><StripeLink href="/shop">Shop</StripeLink></li>
            </ul>
          </div>
          <div>
            <h3>Account</h3>
            <ul>
              <li><StripeLink href="/signin">Sign in</StripeLink></li>
              <li><StripeLink href="/dashboard">Dashboard</StripeLink></li>
            </ul>
          </div>
          <div>
            <h3>Community</h3>
            <ul>
              <li><a href={COMMUNITY_URL} {...external}>WhatsApp</a></li>
              <li><a href="https://www.zeroclubs.xyz" {...external}>Zero Club</a></li>
            </ul>
          </div>
        </div>
        <div className="vx-footer-base">
          <span>&copy; {year} Vigency</span>
          <span>Pay securely with Paystack</span>
        </div>
      </div>
    </footer>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="vx">
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </div>
  );
}
