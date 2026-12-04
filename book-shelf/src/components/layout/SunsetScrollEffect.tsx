"use client";

import { useEffect, useRef } from "react";

/**
 * A quiet sunset backdrop. Modern browsers use a CSS scroll timeline; other
 * desktop browsers get a requestAnimationFrame fallback. Phones keep it still.
 */
export default function SunsetScrollEffect() {
  const sunRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const sun = sunRef.current;
    const desktopMotion = window.matchMedia(
      "(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    if (!sun || !desktopMotion.matches || CSS.supports("animation-timeline: scroll()")) {
      return;
    }

    let frame = 0;
    const updateSun = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollableHeight =
          document.documentElement.scrollHeight - window.innerHeight;
        const progress = scrollableHeight > 0
          ? Math.min(1, Math.max(0, window.scrollY / scrollableHeight))
          : 0;
        sun.style.transform = `translate3d(0, ${progress * 42}vh, 0) scale(${1 - progress * 0.22})`;
        sun.style.opacity = String(0.36 - progress * 0.18);
      });
    };

    sun.style.willChange = "transform, opacity";
    updateSun();
    window.addEventListener("scroll", updateSun, { passive: true });
    window.addEventListener("resize", updateSun, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateSun);
      window.removeEventListener("resize", updateSun);
      sun.style.willChange = "auto";
      sun.style.transform = "";
      sun.style.opacity = "";
    };
  }, []);

  return (
    <div className="sunset-scroll-art" aria-hidden="true">
      <span ref={sunRef} className="sunset-scroll-sun" />
    </div>
  );
}
