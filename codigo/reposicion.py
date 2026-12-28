"""Bodega de transformadores con entrega demorada (semana 10).

Cada lunes se ve cuántos transformadores hay (los que llegaron hoy incluidos) y cuántos vienen en camino, y se pide. Lo que
se pide hoy llega dentro de `demora` semanas. En la semana fallan en promedio 5 transformadores de la red. Si no queda
ninguno en la bodega, se alquila un equipo a un costo mayor.
"""
from math import exp, factorial
import numpy as np
from problema import Problema

GUARDAR, ALQUILAR, MEDIA, HAY, PEDIDO = 1.0, 9.0, 5.0, 22, 12        # costos por transformador, fallas por semana y topes


def poisson(media, tope=18):
    p = np.array([exp(-media) * media**k / factorial(k) for k in range(tope)]); return np.append(p, 1 - p.sum())


def bodega(demora=2, media=MEDIA, alquilar=ALQUILAR, hay=HAY, pedido=PEDIDO):
    """El estado es (x, y1, ..., y_{demora-1}). x son los que hay hoy, y1 los que llegan el próximo lunes."""
    forma = (hay + 1,) + (pedido + 1,) * (demora - 1); E = np.indices(forma).reshape(demora, -1).T; prob = poisson(media)
    x, a, d = E[:, 0][:, None, None], np.arange(pedido + 1)[None, :, None], np.arange(len(prob))[None, None, :]
    quedan = np.maximum(x - d, 0); costo = GUARDAR * quedan + alquilar * np.maximum(d - x, 0)
    llega = E[:, 1][:, None, None] if demora > 1 else a
    sigue = np.minimum(quedan + llega, hay)
    for j in range(2, demora):
        sigue = sigue * (pedido + 1) + E[:, j][:, None, None]
    if demora > 1:
        sigue = sigue * (pedido + 1) + a
    lleno = (len(E), pedido + 1, len(prob)); entradas = np.c_[E[:, 0] / 10 - 1, E[:, 1:] / 6 - 1].astype("float32")
    inicio = int(np.ravel_multi_index((5,) + (5,) * (demora - 1), forma))
    return Problema(prob, np.broadcast_to(costo, lleno).astype(float), np.broadcast_to(sigue, lleno).copy(), np.ones(lleno[:2], bool), entradas, inicio), E


def nivel(E, S, tope=PEDIDO, pedido=PEDIDO):
    """Pedir lo que falta para que haya S entre la bodega y el camino, sin pasar de `tope`."""
    return np.clip(S - E.sum(1), 0, min(tope, pedido))
