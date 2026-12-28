"""Rebalanceo mensual de un fondo con una meta de 60 % en acciones (semana 11).

El estado es la desviación respecto de la meta, en puntos, y si el mercado está volátil. Los costos están en millones de pesos y el
fondo tiene 100.000 millones, así que mover un punto es negociar 1.000 millones.
"""
from math import erf
import numpy as np
from problema import Problema

TOPE = 12                                                  # la desviación se sigue entre -12 y 12 puntos
FIJO, PUNTO, SEGUIR, LIMITE, MULTA = 3.0, 1.0, .05, 8, 100.0
SALTO, MEDIA, CAMBIO = (.9, 2.4), (.1, -.3), (.08, .30)    # desviación y media del movimiento mensual, y probabilidad de cambiar de mercado, calmado y volátil
D, V = (x.ravel() for x in np.meshgrid(np.arange(-TOPE, TOPE + 1), [0, 1]))
NADA = 0                                                   # la decisión a > 0 deja la desviación en a - 1 puntos, con el mismo signo


def movimientos(sd, media, lejos=9):
    F = lambda x: .5 * (1 + erf((x - media) / sd / 2**.5)); k = np.arange(-lejos, lejos + 1); p = np.array([F(j + .5) - F(j - .5) for j in k]); return k, p / p.sum()


def cartera(fijo=FIJO, punto=PUNTO, seguir=SEGUIR, limite=LIMITE, multa=MULTA, salto=SALTO, media=MEDIA, cambio=CAMBIO):
    # El mismo número al azar mueve la cartera en los dos mercados. Los cortes son los de las dos distribuciones.
    (k, pc), (_, pv) = (movimientos(s, m) for s, m in zip(salto, media)); ac, av = np.cumsum(pc), np.cumsum(pv); ac[-1] = av[-1] = 1
    tramos = lambda c: (np.diff(c), (c[1:] + c[:-1]) / 2)
    (p1, x1), (p2, x2) = tramos(np.unique(np.r_[0, ac, av].round(12))), tramos(np.unique([0, *cambio, 1.0]))
    prob, x, u = np.outer(p1, p2).ravel(), np.repeat(x1, len(p2)), np.tile(x2, len(p1)); ok = prob > 1e-9; prob, x, u = prob[ok] / prob[ok].sum(), x[ok], u[ok]
    salta = np.where(V[:, None] == 0, k[np.searchsorted(ac, x)], k[np.searchsorted(av, x)]); volatil = np.where(V[:, None] == 0, u < cambio[0], u >= cambio[1]).astype(int)
    a = np.arange(6); factible = (a == 0) | (np.abs(D)[:, None] > a - 1); queda = np.where((a > 0) & factible, np.sign(D)[:, None] * (a - 1), D[:, None])
    operar = np.where(a > 0, fijo + punto * np.abs(D[:, None] - queda), 0.0); luego = queda[:, :, None] + salta[:, None, :]; fuera = np.abs(luego) > limite; luego = np.clip(luego, -TOPE, TOPE)
    costo = operar[:, :, None] + seguir * luego**2 + multa * fuera; sigue = volatil[:, None, :] * (2 * TOPE + 1) + luego + TOPE
    return Problema(prob, costo, sigue, factible, np.c_[D / 6, 2 * V - 1].astype("float32"), TOPE)


def banda(b, deja=0, b_volatil=None, deja_volatil=None):
    """Operar cuando la desviación llega a b puntos y dejarla en `deja`. Con mercado volátil se pueden usar otros valores."""
    b, deja = (np.where(V == 0, x, x if y is None else y) for x, y in ((b, b_volatil), (deja, deja_volatil)))
    return np.where((np.abs(D) >= b) & (np.abs(D) > deja), deja + 1, NADA)
