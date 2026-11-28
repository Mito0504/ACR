import { redirect } from "next/navigation";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { SITE } from "@/lib/site";
import { LoginForm } from "@/components/admin/LoginForm";
import { Logotipo } from "@/components/Logotipo";

export const dynamic = "force-dynamic";

export default async function Login() {
  if (await isAdmin()) redirect(SITE.panel);
  return (
    <div className="mx-auto max-w-sm py-16">
      <Logotipo className="h-12 w-auto text-ink" />
      <h1 className="mt-6 font-display text-3xl">Panel editorial</h1>
      {adminConfigured() ? (
        <LoginForm />
      ) : (
        <p className="mt-4 font-sans text-sm text-ink-2">La administración no está configurada: defina ADMIN_PASSWORD (y, opcionalmente, ADMIN_USERNAME y SESSION_SECRET).</p>
      )}
    </div>
  );
}
