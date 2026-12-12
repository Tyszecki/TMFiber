"use client";

import { useEffect } from "react";

/**
 * Fades in elements marked with `data-reveal` when they scroll into view.
 * Content stays visible without JavaScript and with reduced motion: elements are hidden
 * only after this component has marked the document as ready (see globals.css).
 */
export function RevealObserver() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const items = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const show = (el: HTMLElement) => el.setAttribute("data-revealed", "");
    // Anything already on screen (or above it) is shown at once, so nothing blinks.
    for (const el of items) if (el.getBoundingClientRect().top < window.innerHeight) show(el);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          show(e.target as HTMLElement);
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const el of items) if (!el.hasAttribute("data-revealed")) io.observe(el);
    root.setAttribute("data-reveal-ready", "");
    return () => {
      io.disconnect();
      root.removeAttribute("data-reveal-ready");
    };
  }, []);
  return null;
}
