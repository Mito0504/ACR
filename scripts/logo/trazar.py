"""Vectoriza el ícono de PINCEL a partir de la imagen de referencia, capa por capa
(azul, blancos de la estrella, rojo y trazo negro), para que el dibujo sea 1:1."""
import warnings; warnings.filterwarnings('ignore')
import numpy as np, potrace
from PIL import Image
from skimage import morphology, measure
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(AQUI, 'referencia-pincel.png')
X0,Y0,X1,Y1 = 115,215,440,515
S = 4
im = Image.open(SRC).convert('RGB').crop((X0,Y0,X1,Y1))
big = np.asarray(im.resize(((X1-X0)*S,(Y1-Y0)*S), Image.BICUBIC)).astype(float)
PAL = {'K':(16,16,12),'B':(0,104,176),'R':(224,0,16),'W':(248,248,248)}
keys=list(PAL); P=np.array([PAL[k] for k in keys],float)
d = ((big[:,:,None,:]-P[None,None])**2).sum(-1)
lab = d.argmin(-1)
m = {k:(lab==i) for i,k in enumerate(keys)}
# blancos de la estrella: componentes blancos que no tocan el borde y no son el fondo
lw = measure.label(m['W'], connectivity=1)
H,W = lab.shape
borde = set(np.unique(np.concatenate([lw[0],lw[-1],lw[:,0],lw[:,-1]])))
areas = np.bincount(lw.ravel())
star = np.zeros_like(m['W'])
for i in range(1, lw.max()+1):
    if i in borde: continue
    if areas[i] < 40*S*S//4: continue  # motas
    # solo dentro de la concha: tocar rojo o azul
    star |= (lw == i)
# limpiar motas pequeñas en cada capa
def limpia(x, a): return morphology.remove_small_objects(morphology.remove_small_holes(x, a), a)
K = limpia(m['K'], 30*S); B = limpia(m['B'], 500*S*S); R = limpia(m['R'], 15*S*S)
# colores exactos: media de píxeles del original lejos de los bordes
orig = np.asarray(im).astype(float); lab0 = ((orig[:,:,None,:]-P[None,None])**2).sum(-1).argmin(-1)
for i,k in enumerate(keys):
    core = morphology.binary_erosion(lab0==i, morphology.disk(2))
    print(k, '#%02X%02X%02X' % tuple(np.round(orig[core].mean(0)).astype(int)))
dil = lambda x, r: morphology.binary_dilation(x, morphology.disk(r))
capas = {
  'azul':  B | (dil(B, 3) & (K | R | star)),
  'blanco': star | (dil(star, 3) & (R | K)),
  'rojo':  R | (dil(R, 3) & K),
  'trazo': K,
}
def to_path(mask):
    bm = potrace.Bitmap(~mask)
    pl = bm.trace(turdsize=8, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY, alphamax=1.0, opticurve=True, opttolerance=0.2)
    f = lambda p: f"{p.x/S:.2f} {p.y/S:.2f}"
    out=[]
    for c in pl:
        out.append("M"+f(c.start_point))
        for s in c.segments:
            if s.is_corner: out.append("L"+f(s.c)+" L"+f(s.end_point))
            else: out.append("C"+f(s.c1)+" "+f(s.c2)+" "+f(s.end_point))
        out.append("Z")
    return "".join(out)
paths = {k: to_path(v) for k,v in capas.items()}
ys, xs = np.nonzero(K | B | R | star)
paths['caja'] = [round(xs.min()/S, 2), round(ys.min()/S, 2), round((xs.max()+1)/S, 2), round((ys.max()+1)/S, 2)]
import json; json.dump(paths, open(os.path.join(AQUI, 'icono-pincel.json'), 'w'))
print({k: len(v) for k, v in paths.items() if k != 'caja'}, paths['caja'])
