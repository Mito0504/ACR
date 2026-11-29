"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

/**
 * Modo de color, igual que en historia.cr: claro por defecto, sigue al
 * dispositivo y el botón solo cambia el modo durante la sesión del navegador.
 * El modo oscuro se llama aquí «modo galería».
 */
const OVERRIDE_KEY = "arte:tema";
const DARK_QUERY = "(prefers-color-scheme: dark)";

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, () => document.documentElement.classList.contains("dark"), () => false);
  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      if (next === matchMedia(DARK_QUERY).matches) sessionStorage.removeItem(OVERRIDE_KEY);
      else sessionStorage.setItem(OVERRIDE_KEY, next ? "oscuro" : "claro");
    } catch {
      /* almacenamiento no disponible: el cambio dura hasta recargar */
    }
  };
  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] text-ink-2 hover:bg-paper-2 hover:text-ink"
      aria-label={dark ? "Activar modo claro" : "Activar modo galería (oscuro)"}
      title={dark ? "Modo claro" : "Modo galería"}
    >
      <Moon size={16} className="dark:hidden" aria-hidden />
      <Sun size={16} className="hidden dark:block" aria-hidden />
    </button>
  );
}

const BAR = { light: "#ffffff", dark: "#111419" };

export const themeScript = `(function(){try{var d=document.documentElement,q=matchMedia('${DARK_QUERY}'),k='${OVERRIDE_KEY}';var a=function(){var t=null;try{t=sessionStorage.getItem(k)}catch(e){}d.classList.toggle('dark',t==='oscuro'||t==='claro'?t==='oscuro':q.matches)};a();var c=function(){try{sessionStorage.removeItem(k)}catch(e){}a()};q.addEventListener?q.addEventListener('change',c):q.addListener(c);var s=function(){var m=document.querySelectorAll('meta[name="theme-color"]'),v=d.classList.contains('dark')?'${BAR.dark}':'${BAR.light}';for(var i=0;i<m.length;i++)if(m[i].getAttribute('content')!==v)m[i].setAttribute('content',v)};s();new MutationObserver(s).observe(d,{attributes:true,attributeFilter:['class']});document.addEventListener('DOMContentLoaded',s)}catch(e){}})()`;
