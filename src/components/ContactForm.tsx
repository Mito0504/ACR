"use client";

import { useActionState, useState } from "react";
import { sendMessage, type ContactState } from "@/lib/contact";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendMessage, {});
  const [preview, setPreview] = useState<string[] | null>(null);
  if (state.ok) {
    return <p className="rounded-[2px] border border-accent bg-accent-soft px-5 py-4 font-serif text-lg text-ink" role="status">Gracias. Recibimos su mensaje.</p>;
  }
  return (
    <form action={action} className="grid max-w-2xl gap-4" data-reveal>
      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className="label">Nombre</span><input name="nombre" required maxLength={120} className="field" autoComplete="name" /></label>
        <label><span className="label">Correo electrónico</span><input name="correo" type="email" required maxLength={200} className="field" autoComplete="email" /></label>
      </div>
      <label><span className="label">Asunto</span><input name="asunto" maxLength={200} className="field" /></label>
      <label><span className="label">Mensaje</span><textarea name="mensaje" required rows={7} maxLength={5000} className="field" /></label>
      <label className="absolute -left-[9999px]" aria-hidden>Sitio web<input name="sitio_web" tabIndex={-1} autoComplete="off" /></label>
      {state.error && <p className="font-sans text-sm text-rojo-ink" role="alert">{state.error}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" disabled={pending}>{pending ? "Enviando…" : "Enviar"}</button>
        <button type="button" className="btn" aria-expanded={Boolean(preview)} aria-controls="contacto-previa" onClick={(event) => {
          if (preview) return setPreview(null);
          const form = event.currentTarget.form;
          if (!form?.reportValidity()) return;
          const draft = new FormData(form);
          setPreview(["nombre", "correo", "asunto", "mensaje"].map((key) => String(draft.get(key) ?? "")));
        }}>{preview ? "Cerrar vista previa" : "Vista previa"}</button>
      </div>
      <section id="contacto-previa" hidden={!preview} aria-label="Vista previa del mensaje" className="rounded-[2px] border border-rule bg-card p-4" aria-live="polite">
        {preview && <><h2 className="font-display text-xl">{preview[2] || "Mensaje"}</h2><p className="mt-1 break-words text-sm text-muted">{preview[0]} · {preview[1]}</p><p className="mt-3 whitespace-pre-wrap break-words">{preview[3]}</p></>}
      </section>
    </form>
  );
}
