"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { saveArticleAction, type SaveState } from "@/lib/admin-actions";
import type { Article } from "@/lib/types";

type Option = { id: string; label: string };

/** Selector múltiple con búsqueda (obras o artistas del catálogo). */
function Picker({ name, label, options, value, onChange }: { name: string; label: string; options: Option[]; value: string[]; onChange: (v: string[]) => void }) {
  const [q, setQ] = useState("");
  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);
  const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const matches = q.trim() ? options.filter((o) => !value.includes(o.id) && fold(o.label).includes(fold(q))).slice(0, 8) : [];
  return (
    <div>
      <span className="label">{label}</span>
      {value.map((id) => <input key={id} type="hidden" name={name} value={id} />)}
      <div className="flex flex-wrap gap-1.5">
        {value.map((id) => (
          <span key={id} className="chip">
            {byId.get(id)?.label ?? id}
            <button type="button" onClick={() => onChange(value.filter((v) => v !== id))} aria-label={`Quitar ${byId.get(id)?.label ?? id}`}><X size={12} /></button>
          </span>
        ))}
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar para agregar…" className="field mt-2" aria-label={`Buscar ${label.toLowerCase()}`} />
      {matches.length > 0 && (
        <ul className="mt-1 max-h-56 overflow-auto rounded-[2px] border border-rule bg-card font-sans text-sm shadow-card">
          {matches.map((o) => (
            <li key={o.id}>
              <button type="button" className="block w-full px-3 py-2 text-left hover:bg-paper-2" onClick={() => { onChange([...value, o.id]); setQ(""); }}>{o.label}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ArticleEditor({ works, artists, existing, initial }: { works: Option[]; artists: Option[]; existing?: string; initial: Partial<Article> }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveArticleAction, {});
  const [selectedWorks, setWorks] = useState<string[]>(initial.works ?? []);
  const [selectedArtists, setArtists] = useState<string[]>(initial.artists ?? []);
  const [body, setBody] = useState(initial.body ?? "");
  const area = useRef<HTMLTextAreaElement>(null);
  const published = initial.status === "publicado";

  const insert = (text: string) => {
    const el = area.current;
    if (!el) return setBody((b) => `${b}\n\n${text}\n`);
    const { selectionStart: s, selectionEnd: e } = el;
    const next = `${body.slice(0, s)}${text}${body.slice(e)}`;
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.selectionStart = el.selectionEnd = s + text.length;
    });
  };

  return (
    <form action={action} className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <input type="hidden" name="existente" value={existing ?? ""} />
      <input type="hidden" name="estado" value={initial.status ?? "borrador"} />
      <div className="grid gap-5">
        <label><span className="label">Título</span><input name="titulo" defaultValue={initial.title} required className="field font-display !text-2xl" /></label>
        {!existing && (
          <label><span className="label">Dirección (opcional; por defecto, a partir del título)</span><input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="un-pais-pintado-para-el-mundo" className="field" /></label>
        )}
        <label><span className="label">Resumen</span><textarea name="resumen" defaultValue={initial.summary} required rows={3} className="field" /></label>
        <div>
          <div className="mb-1 flex flex-wrap items-end justify-between gap-2">
            <span className="label !mb-0">Texto (Markdown)</span>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className="btn !py-1" onClick={() => insert("\n\n## Nueva sección\n\n")}>Sección</button>
              <button type="button" className="btn !py-1" onClick={() => insert("\n\n> Cita destacada\n\n")}>Cita</button>
              {selectedWorks.map((id) => (
                <button key={id} type="button" className="btn !py-1" onClick={() => insert(`\n\n{{obra:${id}}}\n\n`)} title="Insertar la ficha de la obra en el texto">
                  + {works.find((w) => w.id === id)?.label.split(" — ")[0] ?? id}
                </button>
              ))}
            </div>
          </div>
          <textarea ref={area} name="cuerpo" value={body} onChange={(e) => setBody(e.target.value)} rows={26} className="field font-mono !text-[0.85rem] leading-relaxed" />
          <p className="mt-1 font-sans text-xs text-muted">
            «## Título» crea una sección (aparece en el índice), «&gt;» una cita destacada y «{"{{obra:identificador}}"}» en su propia línea inserta la ficha de una obra. {body.split(/\s+/).filter(Boolean).length} palabras.
          </p>
        </div>
        <label>
          <span className="label">Referencias (una por línea: Título | https://…)</span>
          <textarea name="referencias" rows={5} defaultValue={(initial.references ?? []).map((r) => (r.url ? `${r.label} | ${r.url}` : r.label)).join("\n")} className="field" />
        </label>
      </div>
      <aside className="grid content-start gap-5 lg:sticky lg:top-24">
        <Picker name="obras" label="Obras" options={works} value={selectedWorks} onChange={setWorks} />
        <Picker name="artistas" label="Artistas" options={artists} value={selectedArtists} onChange={setArtists} />
        <label>
          <span className="label">Portada</span>
          <select name="portada" defaultValue={initial.cover ?? ""} className="field">
            <option value="">La primera obra</option>
            {selectedWorks.map((id) => <option key={id} value={id}>{works.find((w) => w.id === id)?.label ?? id}</option>)}
          </select>
        </label>
        <label><span className="label">Rótulo</span><input name="rotulo" defaultValue={initial.kicker} placeholder="Ensayo, Mirada de cerca…" className="field" /></label>
        <label><span className="label">Autoría</span><input name="autor" defaultValue={initial.author} placeholder="Redacción de arte.cr" className="field" /></label>
        <div className="grid gap-2 border-t border-rule pt-4">
          <p className="font-sans text-xs text-muted">Estado: <strong className={published ? "text-accent-ink" : "text-rojo-ink"}>{published ? "publicado" : "borrador"}</strong></p>
          <button name="accion" value="guardar" className="btn" disabled={pending}>Guardar</button>
          {published ? (
            <button name="accion" value="despublicar" className="btn" disabled={pending}>Pasar a borrador</button>
          ) : (
            <button name="accion" value="publicar" className="btn btn-primary" disabled={pending}>Publicar</button>
          )}
          {state.error && <p className="font-sans text-sm text-rojo-ink" role="alert">{state.error}</p>}
          {state.saved && <p className="font-sans text-sm text-accent-ink" role="status">Guardado.</p>}
        </div>
      </aside>
    </form>
  );
}
