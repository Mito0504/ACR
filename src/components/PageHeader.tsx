import { step } from "@/lib/motion";
import { Paleta } from "./Paleta";

/** Encabezado de las páginas de sección: rótulo, titular que emerge e introducción. */
export function PageHeader({ kicker, title, children, aside }: { kicker: string; title: React.ReactNode; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <header className="pt-10 md:pt-14">
      <p className="rise kicker text-siena-ink" style={step(0)}>{kicker}</p>
      <div className="mt-2 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <h1 className="font-display text-[2.6rem] leading-[1.02] text-ink md:text-[4rem] [overflow-wrap:anywhere]">
          <span className="emerge"><span>{title}</span></span>
        </h1>
        {aside && <div className="rise font-sans text-[0.75rem] uppercase leading-relaxed tracking-[0.06em] text-muted md:text-right" style={step(3)}>{aside}</div>}
      </div>
      {children && <div className="rise mt-5 max-w-2xl font-serif text-[1.1rem] leading-relaxed text-ink-2" style={step(2)}>{children}</div>}
      <Paleta className="paleta-intro mt-8 w-40" />
    </header>
  );
}

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1280px] px-4 md:px-6 ${className}`}>{children}</div>;
}
