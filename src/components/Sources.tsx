import { ExternalLink } from "lucide-react";
import type { Source } from "@/lib/types";

export function Sources({ sources, title = "Fuentes", className = "" }: { sources: Source[]; title?: string; className?: string }) {
  if (!sources.length) return null;
  return (
    <section className={className} aria-labelledby="fuentes">
      <h2 id="fuentes" className="kicker mb-3 text-muted">{title}</h2>
      <ol className="space-y-2 font-sans text-[0.86rem] leading-snug text-ink-2">
        {sources.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span className="tnum text-muted">{i + 1}.</span>
            {s.url ? (
              <a href={s.url} rel="noopener noreferrer" target="_blank" className="link">
                {s.label} <ExternalLink size={11} className="inline align-baseline" aria-hidden />
              </a>
            ) : (
              <span>{s.label}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
