import Link from "next/link";
import { step } from "@/lib/motion";

/**
 * Franja de décadas: una barra por década, con altura según el número de
 * obras. Se desplaza en horizontal (con imán) y cada barra abre la
 * cronología filtrada. Las barras crecen al cargar (coreografía de entrada).
 */
export function Decadas({ decades, active }: { decades: { decade: number; count: number }[]; active?: number }) {
  if (!decades.length) return null;
  const max = Math.max(...decades.map((d) => d.count));
  return (
    <nav aria-label="Décadas" className="decadas">
      {decades.map((d, i) => (
        <Link
          key={d.decade}
          href={`/obras-por-anio?desde=${d.decade}&hasta=${d.decade + 9}&orden=anio-asc`}
          aria-current={active === d.decade ? "true" : undefined}
          className="group flex w-[4.25rem] flex-col items-stretch gap-2 rounded-sm px-1 pt-2 hover:bg-paper-2"
          title={`${d.decade}–${d.decade + 9}: ${d.count} ${d.count === 1 ? "obra" : "obras"}`}
        >
          <span className="flex h-20 items-end">
            <span
              className="decada-bar w-full rounded-t-[2px] bg-ink/80 transition-colors group-hover:bg-siena group-aria-[current=true]:bg-siena"
              style={{ height: `${Math.max(8, (d.count / max) * 100)}%`, ...step(i) }}
            />
          </span>
          <span className="text-center font-sans text-[0.72rem] text-ink-2 tnum group-hover:text-ink">{d.decade}s</span>
        </Link>
      ))}
    </nav>
  );
}
