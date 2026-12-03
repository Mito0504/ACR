"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

export function Compartir({ title }: { title: string }) {
  const [status, setStatus] = useState("");
  const [fallback, setFallback] = useState("");

  async function share() {
    const url = new URL(window.location.href);
    url.hash = "";
    try {
      if (navigator.share) {
        await navigator.share({ title, url: url.href });
      } else {
        await navigator.clipboard.writeText(url.href);
        setStatus("Enlace copiado.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setFallback(url.href);
    }
  }

  return <div className="no-print my-4 flex flex-wrap items-center gap-2 font-sans text-sm">
    <button type="button" className="btn" onClick={share}><Share2 size={15} aria-hidden /> Compartir</button>
    {fallback && <input readOnly value={fallback} aria-label="Enlace para compartir" onFocus={(event) => event.target.select()} className="field max-w-sm" />}
    <span role="status" className="text-muted">{status}</span>
  </div>;
}

export function RegresarFicha() {
  return <a href="/galeria" className="link" onClick={(event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !document.referrer) return;
    if (new URL(document.referrer).origin === location.origin && history.length > 1) {
      event.preventDefault();
      history.back();
    }
  }}>Regresar</a>;
}
