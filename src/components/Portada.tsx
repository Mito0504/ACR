import Link from "next/link";
import { ArrowUpRight, Shuffle } from "lucide-react";
import type { Catalog } from "@/lib/catalog";
import { workHref } from "@/lib/catalog";
import { renglones, urlMedio, type Portada as PortadaConfig } from "@/lib/portada";
import { step } from "@/lib/motion";
import { authorNames } from "./WorkCard";

/**
 * Portada a sangre: la imagen ocupa la sección y un velo la funde con el papel
 * (tono claro) o con la noche (tono oscuro) del lado del texto. En móvil la
 * imagen va arriba y se funde hacia abajo. Todo se configura en el panel.
 */
export function Portada({ config, catalog, cifras }: { config: PortadaConfig; catalog: Catalog; cifras: string }) {
  const obra = config.obra ? catalog.work(config.obra) : undefined;
  const src = config.imagen ? urlMedio(config.imagen) : obra?.image?.url;
  const alt = config.imagen ? (config.alt ?? "") : (obra?.image?.alt ?? "");
  const credito = config.imagen
    ? config.credito
    : obra
      ? `${obra.title} · ${authorNames(catalog, obra)}${obra.year ? `, ${obra.year}` : ""}`
      : undefined;
  const lineas = renglones(config.titulo);

  return (
    <section className="portada" data-tono={config.tono} data-estilo={config.estilo} data-fx="salida" aria-label="Portada">
      {src && (
        <div className="portada-imagen settle">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} fetchPriority="high" style={{ objectPosition: `${config.enfoque.x}% ${config.enfoque.y}%` }} />
        </div>
      )}
      <div className="portada-velo" aria-hidden />
      <div className="portada-cuerpo mx-auto max-w-[1280px] px-4 md:px-6">
        <div className="portada-texto">
          {config.lateral && <p className="portada-lateral rise" style={step(3)}>{config.lateral}</p>}
          <div>
            <h1 className="portada-titulo">
              {lineas.map((l, i) => (
                <span key={i} className="emerge" style={step(i)}>
                  <span className={l.cursiva ? "italic" : undefined}>{l.texto}</span>
                </span>
              ))}
            </h1>
            {config.subtitulo && <p className="portada-sub rise" style={step(lineas.length)}>{config.subtitulo}</p>}
            {config.bajada && <p className="portada-bajada rise" style={step(lineas.length + 1)}>{config.bajada}</p>}
            <div className="rise mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 font-sans text-[1rem]" style={step(lineas.length + 2)}>
              {config.boton && (
                <Link href={config.boton.enlace} className="btn btn-primary !px-5 !py-2.5 !text-[0.95rem]">{config.boton.texto}</Link>
              )}
              <Link href="/azar" prefetch={false} className="portada-enlace inline-flex items-center gap-1.5 underline-offset-4 hover:underline">
                <Shuffle size={15} aria-hidden /> Una obra al azar
              </Link>
            </div>
            {(config.cifras || credito) && (
              <div className="portada-pie rise" style={step(lineas.length + 3)}>
                {config.cifras && <p className="tnum">{cifras}</p>}
                {credito && (obra && !config.imagen ? (
                  <Link href={workHref(obra)} className="underline-offset-4 hover:underline">
                    En portada: {credito} <ArrowUpRight size={12} className="inline" aria-hidden />
                  </Link>
                ) : (
                  <p>En portada: {credito}</p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
