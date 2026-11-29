import os, sys; RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../"); sys.path.insert(0, __import__("os").path.dirname(__file__))
from marca import svg_marca, construir, S, ASC
from icono import icono
trazos,(px,py),pr,ancho = construir()
ivb, ibody = icono()
# ícono sin placa para tsx: reproducimos con placa (la placa es parte del logo)
ibody_jsx = ibody.replace("stroke-width","strokeWidth").replace("stroke-linejoin","strokeLinejoin").replace("stroke-linecap","strokeLinecap")
from marca import CY
# Caja simétrica respecto al centro de la altura de x: así el ícono, centrado
# en la caja, queda alineado con el centro óptico de las minúsculas.
_arriba = ASC - S / 2 - 2
vb = f"-2 {_arriba:.1f} {ancho + 4:.1f} {2 * (CY - _arriba):.1f}"
paths = "\n".join(f'          <path d="{d}" />' for d in trazos)
tsx = f'''/**
 * Logotipo de arte.cr en la familia gráfica de PINCEL: el ícono de la concha
 * (espiral logarítmica, puntas en rojo y blanco, ojo y marco) y «arte.cr»
 * dibujado con el mismo trazo monolínea de extremos redondos, con la espiral
 * dentro de la «a». Debajo, el subtítulo de la pinacoteca.
 *
 * Las letras usan currentColor; el punto va en rojo PINCEL salvo que se pida
 * otro color (por ejemplo, blanco sobre el pie azul).
 */
export function Icono({{ className = "" }}: {{ className?: string }}) {{
  return (
    <svg viewBox="{ivb}" className={{className}} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{{{ __html: ICONO }}}} />
  );
}}

const ICONO = `{ibody}`;

export function Marca({{ className = "", punto = "var(--rojo)" }}: {{ className?: string; punto?: string }}) {{
  return (
    <svg viewBox="{vb}" className={{className}} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth={{{S}}} strokeLinecap="round" strokeLinejoin="round">
{paths}
      </g>
      <circle cx="{px:.2f}" cy="{py:.2f}" r="{pr:.2f}" fill={{punto}} />
    </svg>
  );
}}

/**
 * Conjunto completo: ícono a la izquierda; a la derecha «arte.cr» y el
 * subtítulo debajo. `subtitulo="sm"` lo oculta en pantallas estrechas.
 */
export function Logotipo({{
  className = "",
  punto,
  subtitulo = "siempre",
  tamano = "cabecera",
}}: {{
  className?: string;
  punto?: string;
  subtitulo?: "siempre" | "sm" | "nunca";
  tamano?: "cabecera" | "grande";
}}) {{
  const g = tamano === "grande";
  const sub = subtitulo === "nunca" ? "hidden" : subtitulo === "sm" ? "hidden sm:block" : "block";
  return (
    <span className={{`logotipo inline-flex items-center ${{g ? "gap-4" : "gap-2.5"}} ${{className}}`}}>
      <Icono className={{g ? "h-[76px] w-auto shrink-0" : "h-[40px] w-auto shrink-0 sm:h-[46px]"}} />
      <span className="flex flex-col items-start">
        <Marca punto={{punto}} className={{g ? "h-[60px] w-auto" : "h-[34px] w-auto sm:h-[36px]"}} />
        <span className={{`${{sub}} whitespace-nowrap font-sans font-bold uppercase ${{g ? "-mt-1.5 text-[0.72rem] tracking-[0.2em]" : "-mt-1 text-[0.6rem] tracking-[0.16em]"}}`}}>
          Pinacoteca Costarricense Electrónica
        </span>
      </span>
    </span>
  );
}}
'''
open(RAIZ + "src/components/Logotipo.tsx","w").write(tsx)
# favicon cuadrado
fav = ibody.replace('<rect x="-34" y="-34" width="73" height="69"', '<rect x="-34" y="-36" width="73" height="73"')
open(RAIZ + "src/app/icon.svg","w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-34 -36 73 73">{fav}</svg>')
print("ok")
