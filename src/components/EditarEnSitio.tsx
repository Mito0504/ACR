"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";
import { useEffect, useState } from "react";

let checking: Promise<string | null> | undefined;

export function EditarEnSitio({ to, label = "Editar ficha" }: { to: string; label?: string }) {
  const [panel, setPanel] = useState<string | null>(null);
  useEffect(() => {
    if (!document.cookie.split(/;\s*/).includes("arte_edicion=1")) return;
    let mounted = true;
    checking ??= fetch("/api/edicion/sesion", { cache: "no-store" }).then(async (res) => {
      if (!res.ok) return null;
      const value = (await res.json()).panel;
      return typeof value === "string" && /^\/[A-Za-z0-9]+$/.test(value) ? value : null;
    }).catch(() => null).finally(() => { checking = undefined; });
    void checking.then((base) => { if (mounted) setPanel(base); });
    return () => { mounted = false; };
  }, []);
  return panel ? <Link href={`${panel}${to}`} prefetch={false} className="btn no-print"><Pencil size={14} aria-hidden />{label}</Link> : null;
}
