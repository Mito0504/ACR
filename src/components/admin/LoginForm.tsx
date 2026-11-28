"use client";

import { useActionState } from "react";
import { login } from "@/lib/admin-actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="mt-6 grid gap-4">
      <label><span className="label">Usuario</span><input name="usuario" autoComplete="username" className="field" /></label>
      <label><span className="label">Contraseña</span><input name="clave" type="password" required autoComplete="current-password" className="field" /></label>
      {state.error && <p className="font-sans text-sm text-siena-ink" role="alert">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending}>{pending ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}
