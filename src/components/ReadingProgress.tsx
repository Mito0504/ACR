"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** Barra superior de progreso de lectura del artículo. */
export function ReadingProgress({ target }: { target: string }) {
  const bar = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = document.getElementById(target);
      if (!el || !bar.current) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.6;
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, total)));
      bar.current.style.transform = `scaleX(${progress})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const resize = new ResizeObserver(onScroll);
    const article = document.getElementById(target); if (article) resize.observe(article);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, pathname]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] no-print" aria-hidden>
      <div ref={bar} className="reading-progress h-full w-full bg-accent" style={{ transform: "scaleX(0)" }} />
    </div>
  );
}
