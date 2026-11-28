"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

/** Botón «volver arriba» (como el de PINCEL): aparece tras bajar una pantalla. */
export function ToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setVisible(window.scrollY > window.innerHeight * 0.9);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <button
      type="button"
      data-visible={visible ? "" : undefined}
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      onClick={() => {
        window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        document.getElementById("contenido-principal")?.focus({ preventScroll: true });
      }}
      className="to-top fixed bottom-5 right-5 z-30 inline-flex h-12 w-12 items-center justify-center rounded-full bg-ink text-paper shadow-card hover:bg-accent"
      aria-label="Volver arriba"
    >
      <ArrowUp size={20} aria-hidden />
    </button>
  );
}
