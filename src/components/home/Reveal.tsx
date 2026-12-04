"use client";

import { useEffect } from "react";

/** Scroll reveals: elements with .rv fade and rise into place as they enter the screen. Without script (or with
 *  reduced motion) everything is simply visible. */
export function Reveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const root = document.documentElement;
    root.classList.add("rv-on");
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    document.querySelectorAll(".rv").forEach((el) => io.observe(el));
    return () => { io.disconnect(); root.classList.remove("rv-on"); };
  }, []);
  return null;
}
