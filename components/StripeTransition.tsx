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
    const t = setTimeout(() => setPhase("reveal"), 1800);
    return () => clearTimeout(t);
  }, [phase]);

  const onCovered = () => {
    if (phase !== "cover" || !target.current) return;
    setPhase("hold");
    router.push(target.current);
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
                  ? { x: "0vw", transition: { duration: 0.55, ease: EASE, delay: i * 0.08 } }
                  : { x: "170vw", transition: { duration: 0.6, ease: EASE, delay: i === last ? 0.05 : 0 } }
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
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    rest.onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(href);
  };
  return (
    <a href={href} className={className} {...rest} onClick={onClick}>
      {children}
    </a>
  );
}
