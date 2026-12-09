"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type MouseEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";

/*
 * Page transition borrowed from the Spyda app: diagonal colour stripes sweep
 * across the screen from left to right, cover it, the next page loads
 * underneath, then the last stripe slides away to the right to reveal it.
 * Colours are Vigency's. Skipped entirely when the visitor prefers reduced motion.
 */

const STRIPES = ["#b05cff", "#f9c80e", "#f4f4f1", "#e91eae"];
const EASE = [0.76, 0, 0.24, 1] as const;
const COVER_S = 0.3; // each stripe sweeping in
const STAGGER_S = 0.04; // gap between stripes
const REVEAL_S = 0.34; // stripes sliding away
const PUSH_AFTER_MS = 120; // begin navigation this soon after the click

type Phase = "idle" | "cover" | "hold" | "reveal";
const NavContext = createContext<(href: string) => void>(() => {});

export function useStripeNav() {
  return useContext(NavContext);
}

export function StripeTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const target = useRef<string | null>(null);
  const fromPath = useRef(pathname);

  const go = useCallback(
    (href: string) => {
      if (reduce || phase !== "idle") {
        router.push(href);
        return;
      }
      target.current = href;
      fromPath.current = pathname;
      router.prefetch(href);
      setPhase("cover");
      // Start loading the next page while the stripes are still sweeping in,
      // so the wait overlaps the animation instead of coming after it.
      setTimeout(() => router.push(href), PUSH_AFTER_MS);
    },
    [reduce, phase, router, pathname]
  );

  // Once the next page is on screen, slide the stripes away.
  useEffect(() => {
    if (phase === "hold" && pathname !== fromPath.current) setPhase("reveal");
  }, [pathname, phase]);

  // Safety net: never leave the screen covered (same-page links, slow networks).
  useEffect(() => {
    if (phase !== "hold") return;
    const t = setTimeout(() => setPhase("reveal"), 1500);
    return () => clearTimeout(t);
  }, [phase]);

  const onCovered = () => {
    if (phase !== "cover") return;
    // If the new page already arrived while covering, the effect above reveals at once.
    setPhase("hold");
  };

  const last = STRIPES.length - 1;

  return (
    <NavContext.Provider value={go}>
      {children}
      {phase !== "idle" && (
        <div className="stripe-wipe" aria-hidden="true">
          {STRIPES.map((color, i) => (
            <motion.span
              key={color}
              style={{ background: color, zIndex: i }}
              initial={{ x: "-170vw" }}
              animate={
                phase === "cover" || phase === "hold"
                  ? { x: "0vw", transition: { duration: COVER_S, ease: EASE, delay: i * STAGGER_S } }
                  : { x: "170vw", transition: { duration: REVEAL_S, ease: EASE, delay: i === last ? 0.03 : 0 } }
              }
              onAnimationComplete={() => {
                if (i !== last) return;
                if (phase === "cover") onCovered();
                else if (phase === "reveal") setPhase("idle");
              }}
            />
          ))}
        </div>
      )}
    </NavContext.Provider>
  );
}

/** An <a> that plays the stripe transition for same-site page changes. */
export function StripeLink({
  href,
  className,
  children,
  ...rest
}: { href: string; className?: string; children: ReactNode } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const go = useStripeNav();
  const router = useRouter();
  const warmed = useRef(false);
  // Fetch the page the moment a finger or mouse reaches the link, before the click lands.
  const warm = () => {
    if (warmed.current || !href.startsWith("/")) return;
    warmed.current = true;
    router.prefetch(href);
  };
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    rest.onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(href);
  };
  return (
    <a
      href={href}
      className={className}
      {...rest}
      onPointerEnter={(e) => { warm(); rest.onPointerEnter?.(e); }}
      onPointerDown={(e) => { warm(); rest.onPointerDown?.(e); }}
      onFocus={(e) => { warm(); rest.onFocus?.(e); }}
      onClick={onClick}
    >
      {children}
    </a>
  );
}
