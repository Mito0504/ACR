"use client";

import { startTransition, useActionState, useState } from "react";
import type { EditField } from "@/lib/fichas-editor";

type HistoryItem = { id: string; at: string; summary: string };
type Action = (state: { error?: string }, form: FormData) => Promise<{ error?: string }>;

export function FichaEditor({ fields, revision, history, action }: { fields: EditField[]; revision: string; history: HistoryItem[]; action: Action }) {
  const [state, submit, pending] = useActionState(action, {});
  const [preview, setPreview] = useState<{ label: string; value: string }[] | null>(null);
  return <form action={submit} className="mt-8 max-w-4xl space-y-5" onSubmit={(event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const button = (event.nativeEvent as SubmitEvent).submitter;
    if (button instanceof HTMLButtonElement && button.name) data.set(button.name, button.value);
    // Si el servidor devuelve un error, conserve los campos que necesita corregir el editor.
    startTransition(() => submit(data));
  }}>
    <input name="revision" type="hidden" value={revision} />
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => <label key={field.name} className={field.type === "textarea" ? "sm:col-span-2" : "min-w-0"}>
        <span className="label">{field.label}</span>
        {field.options ? <select name={field.name} multiple={field.multiple} required={field.required} defaultValue={field.value} className="field" size={field.multiple ? 6 : undefined}>
          {!field.multiple && <option value="">Sin seleccionar</option>}
          {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select> : field.type === "textarea" ? <textarea name={field.name} defaultValue={String(field.value)} rows={6} className="field" /> :
          <input name={field.name} type={field.type ?? "text"} className={field.type === "checkbox" ? "h-5 w-5" : "field"}
            required={field.required} defaultValue={field.type === "file" || field.type === "checkbox" ? undefined : String(field.value)}
            defaultChecked={field.type === "checkbox" ? field.value === "1" : undefined}
            accept={field.type === "file" ? "image/jpeg,image/png,image/tiff,image/webp,image/avif,image/gif" : undefined} />}
      </label>)}
    </div>
    <label className="block"><span className="label">Resumen de la edición</span><input name="resumen" maxLength={160} className="field" /></label>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="btn" aria-expanded={Boolean(preview)} onClick={(event) => {
        if (preview) return setPreview(null);
        const form = event.currentTarget.form;
        if (!form?.reportValidity()) return;
        const draft = new FormData(form);
        setPreview(fields.flatMap((field) => {
          const values = draft.getAll(field.name).map((value) => value instanceof File ? value.name : field.options?.find((option) => option.value === value)?.label ?? value);
          return values.some(Boolean) ? [{ label: field.label, value: values.filter(Boolean).join(field.multiple ? ", " : "\n") }] : [];
        }));
      }}>{preview ? "Cerrar vista previa" : "Vista previa"}</button>
      <button name="accion" value="guardar" className="btn btn-primary" disabled={pending}>{pending ? "Guardando…" : "Guardar ficha"}</button>
    </div>
    {preview && <section aria-label="Vista previa de la ficha" className="border border-rule bg-card p-5"><h2 className="font-display text-2xl">Vista previa</h2><dl className="ficha mt-3">
      {preview.map((field) => <div key={field.label} className="contents"><dt>{field.label}</dt><dd className="whitespace-pre-wrap break-words">{field.value}</dd></div>)}
    </dl></section>}
    {state.error && <p role="alert" className="font-sans text-sm text-rojo-ink">{state.error}</p>}
    {history.length > 0 && <details className="border-t border-rule pt-4"><summary className="cursor-pointer font-display text-xl">Historial de versiones ({history.length})</summary>
      <div className="mt-4 flex flex-wrap items-end gap-3"><label className="min-w-0 flex-1"><span className="label">Versión anterior</span>
        <select name="anterior" className="field"><option value="">Seleccione una versión</option>
          {history.map((version) => <option key={version.id} value={version.id}>{version.at ? `${version.at.slice(0, 16).replace("T", " ")} UTC · ` : ""}{version.summary}</option>)}
        </select></label>
        <button name="accion" value="restaurar" formNoValidate className="btn" disabled={pending}>Restaurar versión</button>
      </div></details>}
  </form>;
}
