"use client";

import { useActionState, useState } from "react";
import { savePortadaAction, type PortadaState } from "@/lib/admin-actions";
import type { Portada } from "@/lib/portada";

export type ObraOpcion = { id: string; titulo: string; autor: string; miniatura: string };

/**
 * Editor de la portada: obra o imagen propia, textos, tono y estilo del
 * título, y el punto de enfoque, que se marca pulsando sobre la miniatura.
 */
export function PortadaEditor({ inicial, obras, imagenActual }: { inicial: Portada; obras: ObraOpcion[]; imagenActual?: string }) {
  const [state, action, pending] = useActionState<PortadaState, FormData>(savePortadaAction, {});
  const [obra, setObra] = useState(inicial.obra ?? "");
  const [subida, setSubida] = useState<string | undefined>();
  const [quitar, setQuitar] = useState(false);
  const [foco, setFoco] = useState(inicial.enfoque);
  const elegida = obras.find((o) => o.id === obra);
  const vista = subida ?? (!quitar ? imagenActual : undefined) ?? elegida?.miniatura;

  return (
    <form action={action} className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-4">
        <fieldset className="grid gap-3 rounded-[2px] border border-rule p-4">
          <legend className="label px-1">Imagen</legend>
          <label>
            <span className="label">Obra del catálogo</span>
            <select name="obra" value={obra} onChange={(e) => setObra(e.target.value)} className="field">
              <option value="">— La del ensayo destacado —</option>
              {obras.map((o) => <option key={o.id} value={o.id}>{o.titulo} · {o.autor}</option>)}
            </select>
          </label>
          <label>
            <span className="label">O una imagen propia (tiene prioridad)</span>
            <input
              type="file"
              name="imagen"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="field"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setSubida(f ? URL.createObjectURL(f) : undefined);
              }}
            />
          </label>
          {imagenActual && (
            <label className="flex items-center gap-2 font-sans text-sm">
              <input type="checkbox" name="quitar-imagen" checked={quitar} onChange={(e) => setQuitar(e.target.checked)} /> Quitar la imagen propia y usar la obra
            </label>
          )}
          <label><span className="label">Texto alternativo de la imagen propia</span><input name="alt" defaultValue={inicial.alt} className="field" /></label>
          <label><span className="label">Crédito de la imagen propia</span><input name="credito" defaultValue={inicial.credito} className="field" placeholder="Título · Autor, año" /></label>
        </fieldset>

        <fieldset className="grid gap-3 rounded-[2px] border border-rule p-4">
          <legend className="label px-1">Textos</legend>
          <label>
            <span className="label">Título</span>
            <textarea name="titulo" defaultValue={inicial.titulo} rows={3} className="field font-display text-lg" required />
            <span className="mt-1 block font-sans text-xs text-muted">Un renglón por línea. Un renglón entre *asteriscos* va en cursiva.</span>
          </label>
          <label><span className="label">Subtítulo</span><input name="subtitulo" defaultValue={inicial.subtitulo} className="field" /></label>
          <label><span className="label">Bajada</span><textarea name="bajada" defaultValue={inicial.bajada} rows={2} className="field" /></label>
          <label><span className="label">Texto vertical (opcional)</span><input name="lateral" defaultValue={inicial.lateral} className="field" maxLength={80} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">Botón: texto</span><input name="boton-texto" defaultValue={inicial.boton?.texto} className="field" /></label>
            <label><span className="label">Botón: enlace</span><input name="boton-enlace" defaultValue={inicial.boton?.enlace} className="field" placeholder="/obras-por-titulo" /></label>
          </div>
          <label className="flex items-center gap-2 font-sans text-sm">
            <input type="checkbox" name="cifras" defaultChecked={inicial.cifras} /> Mostrar las cifras de la colección
          </label>
        </fieldset>
      </div>

      <div className="grid content-start gap-4">
        <fieldset className="grid gap-3 rounded-[2px] border border-rule p-4">
          <legend className="label px-1">Aspecto</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              <span className="label">Tono</span>
              <select name="tono" defaultValue={inicial.tono} className="field">
                <option value="claro">Claro: la imagen se funde con el papel</option>
                <option value="oscuro">Oscuro: texto blanco sobre la imagen</option>
              </select>
            </label>
            <label>
              <span className="label">Estilo del título</span>
              <select name="estilo" defaultValue={inicial.estilo} className="field">
                <option value="serif">Serif (Fraunces)</option>
                <option value="sans">Sans en mayúsculas (Figtree)</option>
              </select>
            </label>
          </div>
          <div>
            <span className="label">Punto de enfoque</span>
            <p className="mb-2 font-sans text-xs text-muted">Pulse sobre la imagen la zona que debe quedar siempre a la vista al recortarla.</p>
            {vista ? (
              <button
                type="button"
                className="relative block w-full overflow-hidden rounded-[2px] border border-rule"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setFoco({ x: Math.round(((e.clientX - r.left) / r.width) * 100), y: Math.round(((e.clientY - r.top) / r.height) * 100) });
                }}
                aria-label={`Punto de enfoque: ${foco.x} % horizontal, ${foco.y} % vertical. Pulse para cambiarlo.`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={vista} alt="" className="block w-full" />
                <span className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 border-2 border-white outline outline-2 outline-ink" style={{ left: `${foco.x}%`, top: `${foco.y}%` }} />
              </button>
            ) : (
              <p className="font-sans text-sm text-muted">Elija una obra o suba una imagen.</p>
            )}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label><span className="label">Horizontal (%)</span><input type="number" name="enfoque-x" min={0} max={100} value={foco.x} onChange={(e) => setFoco({ ...foco, x: Number(e.target.value) })} className="field" /></label>
              <label><span className="label">Vertical (%)</span><input type="number" name="enfoque-y" min={0} max={100} value={foco.y} onChange={(e) => setFoco({ ...foco, y: Number(e.target.value) })} className="field" /></label>
            </div>
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn btn-primary" disabled={pending}>{pending ? "Guardando…" : "Guardar la portada"}</button>
          <a href="/" target="_blank" rel="noopener" className="link font-sans text-sm">Ver la página de inicio</a>
        </div>
        {state.error && <p className="font-sans text-sm text-rojo-ink" role="alert">{state.error}</p>}
        {state.saved && <p className="font-sans text-sm text-accent-ink" role="status">Portada guardada. Ya está publicada.</p>}
      </div>
    </form>
  );
}
