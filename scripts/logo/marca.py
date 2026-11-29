"""Logotipo «arte.cr» en el trazo de PINCEL: monolínea, extremos redondos, espiral en la «a»."""
import math, sys
sys.path.insert(0, __import__("os").path.dirname(__file__))
from icono import icono

S = 13.0            # grosor del trazo
XH = 64.0           # altura de x (exterior)
TOP, BOT = -(XH - S / 2), -S / 2      # línea media superior e inferior del trazo
R = (BOT - TOP) / 2                   # radio de los cuencos (eje del trazo)
CY = (TOP + BOT) / 2
ASC = -86.0                           # ascendente de la «t» (eje)
GAP = S * 0.82                        # espacio entre bordes de letras

def arc_pts(cx, cy, r, a0, a1, n=64):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]

def path(pts):
    return "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts)

glyphs = []  # (path_d, xmin, xmax) en eje; se desplazan después

def letra_a(x0):
    cx = x0 + R
    # espiral: empieza en el asta (ángulo 0), gira antihoraria hacia arriba y se cierra hacia dentro
    pts = []
    turns = 1.18
    for i in range(160):
        t = i / 159
        a = -2 * math.pi * turns * t          # antihorario en pantalla (y hacia abajo)
        r = R - (R - 5.2) * t
        pts.append((cx + r * math.cos(a), CY + r * math.sin(a)))
    stem = [(cx + R, TOP), (cx + R, BOT)]
    return [path(pts), path(stem)], cx + R

def letra_r(x0):
    x = x0
    rr = R * 0.95
    d1 = path([(x, BOT), (x, TOP + rr)])
    d2 = path(arc_pts(x + rr, TOP + rr, rr, math.pi, 1.5 * math.pi))
    return [d1, d2], x + rr

def letra_t(x0):
    x = x0 + R * 0.55
    rr = R * 0.72
    d1 = path([(x, ASC), (x, BOT - rr)] + arc_pts(x + rr, BOT - rr, rr, math.pi, 0.5 * math.pi)[1:])
    d2 = path([(x0, TOP), (x + R * 0.95, TOP)])
    return [d1, d2], max(x + rr, x + R * 0.95)

def letra_e(x0):
    cx = x0 + R
    bar = path([(cx - R, CY), (cx + R, CY)])
    ring = path(arc_pts(cx, CY, R, 0, -2 * math.pi + math.radians(48)))
    return [bar, ring], cx + R * math.cos(math.radians(40))

def letra_c(x0):
    cx = x0 + R
    ring = path(arc_pts(cx, CY, R, math.radians(-42), math.radians(-318)))
    return [ring], cx + R * math.cos(math.radians(42))

def construir():
    x = S / 2
    trazos, punto = [], None
    for f in (letra_a, letra_r, letra_t, letra_e):
        ds, xmax = f(x); trazos += ds; x = xmax + S + GAP
    # punto rojo
    pr = S * 0.62
    px = x - S / 2 + pr - S * 0.15
    punto = (px, -pr)
    x = px + pr + GAP + S / 2
    for f in (letra_c, letra_r):
        ds, xmax = f(x); trazos += ds; x = xmax + S + GAP
    ancho = x - GAP - S / 2
    return trazos, punto, pr, ancho

def svg_marca(color="currentColor", rojo="#ED1C24"):
    trazos, (px, py), pr, ancho = construir()
    body = "".join(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{S}" stroke-linecap="round" stroke-linejoin="round"/>' for d in trazos)
    body += f'<circle cx="{px:.2f}" cy="{py:.2f}" r="{pr:.2f}" fill="{rojo}"/>'
    vb = f"-2 {ASC - S/2 - 2:.1f} {ancho + 4:.1f} {-(ASC - S/2) + 4:.1f}"
    return vb, body, ancho

if __name__ == "__main__":
    vb, body, ancho = svg_marca("#141820")
    open("marca.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>')
    ivb, ibody = icono()
    open("icono.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{ivb}">{ibody}</svg>')
    print("ancho", round(ancho, 1), vb)
