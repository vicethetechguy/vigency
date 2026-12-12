"use client";

import { createContext, useCallback, useContext, useRef, type ReactNode, type MouseEvent } from "react";
import { useRouter } from "next/navigation";

/*
 * Site navigation. Pages change instantly (no transition animation); links
 * start loading the next page as soon as a finger or mouse reaches them.
 * The names are kept from the old stripe transition so every link still works.
 */

const NavContext = createContext<(href: string) => void>(() => {});

export function useStripeNav() {
  return useContext(NavContext);
}

export function StripeTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const go = useCallback((href: string) => router.push(href), [router]);
  return <NavContext.Provider value={go}>{children}</NavContext.Provider>;
}

/** An <a> for same-site pages: instant client-side navigation, prefetched on touch. */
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
