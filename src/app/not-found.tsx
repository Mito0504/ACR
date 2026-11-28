import Link from "next/link";
import { Paleta } from "@/components/Paleta";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-28 text-center">
      <p className="kicker text-siena-ink">Error 404</p>
      <h1 className="mt-3 font-display text-5xl leading-tight text-ink">Esta sala está vacía</h1>
      <p className="mt-4 font-serif text-lg text-ink-2">La página que busca no existe o cambió de lugar.</p>
      <Paleta className="mx-auto mt-8 w-24" />
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <Link href="/" className="btn btn-primary">Ir al inicio</Link>
        <Link href="/busqueda-avanzada" className="btn">Buscar una obra</Link>
      </div>
    </div>
  );
}
