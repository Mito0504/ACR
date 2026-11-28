"use client";

import { useActionState } from "react";
import { importCatalogAction, type ImportState } from "@/lib/admin-actions";

export function ImportForm() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importCatalogAction, {});
  const r = state.report;
  return (
    <form action={action} className="mt-6 grid max-w-2xl gap-4 rounded-md border border-rule bg-card p-5">
      <label><span className="label">Archivo</span><input type="file" name="archivo" accept=".json,.csv,text/csv,application/json" required className="field" /></label>
      <div className="flex flex-wrap gap-2">
        <button name="modo" value="revisar" className="btn" disabled={pending}>Revisar</button>
        <button name="modo" value="aplicar" className="btn btn-primary" disabled={pending || !r || r.errors.length > 0}>Aplicar</button>
      </div>
      {state.error && <p className="font-sans text-sm text-siena-ink" role="alert">{state.error}</p>}
      {r && (
        <div className="font-sans text-sm" role="status">
          <p>{r.works} obras ({r.newWorks} nuevas) y {r.artists} artistas en el archivo.{state.applied && <strong className="text-accent-ink"> Importación aplicada.</strong>}</p>
          {r.errors.length > 0 && (
            <>
              <p className="mt-3 font-semibold text-siena-ink">Errores (hay que corregirlos antes de aplicar):</p>
              <ul className="mt-1 list-disc pl-5 text-siena-ink">{r.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
            </>
          )}
          {r.warnings.length > 0 && (
            <>
              <p className="mt-3 font-semibold">Avisos:</p>
              <ul className="mt-1 list-disc pl-5 text-ink-2">{r.warnings.map((e, i) => <li key={i}>{e}</li>)}</ul>
            </>
          )}
          {!state.applied && !r.errors.length && <p className="mt-2 text-ink-2">Sin errores: vuelva a elegir el archivo y pulse «Aplicar».</p>}
        </div>
      )}
    </form>
  );
}
