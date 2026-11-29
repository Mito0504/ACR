"""Ícono de PINCEL redibujado: concha en espiral logarítmica, puntas con faceta roja, ojo y marco.

Medidas tomadas del logo original (238 × 67 px): ojo en (191, 33); la espiral
crece de r = 5,5 a 13 a 30 en dos vueltas (razón ≈ 2,33 por vuelta), empezando
arriba y girando en sentido antihorario; el marco va de x 159–228, y 1–66.
"""
import math

AZUL, ROJO, BLANCO, NEGRO, PLACA = "#2D71C1", "#ED1C24", "#FFFFFF", "#141820", "#141820"
K = (30 / 13) ** (1 / (2 * math.pi))  # crecimiento por radián


def spiral(r0, phi0, phi1, steps=120):
    """Puntos de r = r0·K^φ, con φ antihorario desde arriba (pantalla: y hacia abajo)."""
    pts = []
    for i in range(steps + 1):
        phi = phi0 + (phi1 - phi0) * i / steps
        r = r0 * K ** phi
        a = -math.pi / 2 - phi  # arriba y antihorario
        pts.append((r * math.cos(a), r * math.sin(a)))
    return pts


def poly(pts):
    return "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts)


def icono(placa=True):
    tau = 2 * math.pi
    # Contorno exterior: vuelta exterior de la espiral (r de 13 a 30) y corte vertical hasta el inicio.
    # Espiral pura: su tope (r = 30, sobre el ojo) es la altura del borde superior del
    # marco, de modo que esa línea sale del marco y se convierte en el contorno de la concha.
    TOPE = -30.0
    outer = spiral(13, 0, tau)
    concha = poly(outer) + f" L0 {-13:.2f} Z"
    linea_interior = poly(spiral(5.5, 0, tau))  # separa las vueltas
    partes = []
    vb = "-34 -34 73 69"
    if placa:
        partes.append(f'<rect x="-34" y="-34" width="73" height="69" fill="{PLACA}"/>')
    # Marco abierto: el borde superior llega al tope de la concha y continúa como su contorno; la esquina superior derecha queda libre.
    partes.append(f'<path d="M0 {TOPE} L-31.5 {TOPE} L-31.5 32.5 L36.5 32.5 L36.5 {TOPE - 1.3}" fill="none" stroke="{BLANCO}" stroke-width="2.6" stroke-linejoin="miter"/>')
    partes.append(f'<path d="{concha}" fill="{AZUL}" stroke="{BLANCO}" stroke-width="2.6" stroke-linejoin="round"/>')
    # Puntas de la estrella sobre la vuelta interior (lado derecho e inferior), mitad blanca y mitad roja.
    for deg in (-50, -5, 40, 85):
        a = math.radians(deg)
        half = math.radians(21)
        rb, rt = 11.0, 18.4
        b1 = (rb * math.cos(a - half), rb * math.sin(a - half))
        b2 = (rb * math.cos(a + half), rb * math.sin(a + half))
        mid = (rb * math.cos(a), rb * math.sin(a))
        tip = (rt * math.cos(a), rt * math.sin(a))
        partes.append(f'<path d="{poly([b1, tip, mid])} Z" fill="{BLANCO}"/>')
        partes.append(f'<path d="{poly([mid, tip, b2])} Z" fill="{ROJO}"/>')
    partes.append(f'<path d="{linea_interior}" fill="none" stroke="{BLANCO}" stroke-width="2.4" stroke-linecap="round"/>')
    partes.append(f'<circle r="5.6" fill="{AZUL}"/>')
    partes.append(f'<circle r="2.4" fill="#000"/>')
    return vb, "".join(partes)


if __name__ == "__main__":
    vb, body = icono()
    open("icono.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>')
    print("ok")
