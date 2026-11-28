"use client";

import { useEffect } from "react";
import { prefersReduced } from "@/lib/fx";

/* Section eyebrows and headings rise in once as they arrive. Headings only, never body copy. */
export function Reveals() {
  useEffect(() => {
    if (prefersReduced() || !("IntersectionObserver" in window)) return;
    const els = [...document.querySelectorAll<HTMLElement>(".section .eyebrow, .section .h2, .sub, .closing .eyebrow, .closing .h2")];
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }),
      { threshold: 0.2 }
    );
    els.forEach((el) => {
      // Anything already on screen stays put; only headings further down animate.
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add("rv");
      io.observe(el);
    });
    return () => io.disconnect();
  }, []);
  return null;
}
