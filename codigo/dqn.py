"""DQN y sus variantes en la unidad de 20 camas (semana 6). Necesita PyTorch.

Entrena R redes al mismo tiempo, cada una con su propia unidad simulada, para comparar semillas sin repetir la corrida.
"""
import numpy as np
import torch
from q_red import Redes
from unidad20 import DESPUES, ENTRADAS, FACTIBLE, GAMMA, MAXIMO, NA, NE, un_dia

X, PENA, D = torch.tensor(ENTRADAS), torch.tensor(np.where(FACTIBLE, 0, 1e9), dtype=torch.float32), torch.tensor(DESPUES)


def dqn(dias, R=10, semilla=0, doble=False, pasos=1, duelo=False, posdecision=False, prioridad=False, memoria=60_000, grupo=64, copia=500, tasa=1e-3,
        epsilon=.1, ancho=64, escala=100.0, marcas=()):
    """
    doble        la red que se entrena escoge la decisión de mañana y la red objetivo la valora.
    pasos        días de costo observado que se suman antes de usar la estimación.
    duelo        la red calcula v(s) y la diferencia de cada decisión con el promedio.
    posdecision  la red recibe (o + a, w - a) y tiene una salida.
    prioridad    las transiciones se sacan con probabilidad proporcional a (|error| + 0,01)^0,6, y se corrige su peso en la pérdida.
    Devuelve, en cada día de `marcas`, las q de las R redes en unidades de costo, con forma (R, 651, 21).
    """
    rng = np.random.default_rng(semilla)
    red = Redes(R, 2, ancho, 1 if posdecision else NA + duelo, semilla)
    opt, fija = torch.optim.Adam(red.entrenables, lr=tasa), red.copia()

    def q(s, p=None):
        """q de las 21 decisiones en los estados s, de forma (R, n)."""
        if posdecision:
            return red(X[D[s]].reshape(R, -1, 2), p).reshape(R, -1, NA) + PENA[s]
        z = red(X[s], p)
        if duelo:
            z = z[:, :, :1] + z[:, :, 1:] - z[:, :, 1:].mean(2, keepdim=True)
        return z + PENA[s]

    # Memoria: estado, decisión y costo de cada día. El estado de k días después está k renglones más abajo.
    S, A, C = np.zeros((dias + 1, R), int), np.zeros((dias + 1, R), int), np.zeros((dias + 1, R))
    s, r, marcas, fotos = np.full(R, 6 * 31 + 2), np.arange(R), set(marcas), {}
    peso = GAMMA ** np.arange(pasos)
    prio, mayor, cual = np.zeros((R, dias + 1)), np.ones(R), r[:, None]
    for t in range(dias):
        with torch.no_grad():
            a = q(torch.tensor(s)[:, None])[:, 0].argmin(1).numpy()
        a = np.where(rng.random(R) < epsilon, (rng.random(R) * (MAXIMO[s] + 1)).astype(int), a)
        c, s2 = un_dia(s, a, rng)
        S[t], A[t], C[t], S[t + 1], s = s, a, c, s2, s2
        prio[:, t] = mayor
        if t >= 500:
            desde, hasta, w = max(0, t + 1 - memoria), t + 2 - pasos, 1.0
            if prioridad:
                acum = prio[:, desde:hasta].cumsum(1); total = acum[:, -1:]
                i = np.stack([np.searchsorted(acum[k], u) for k, u in enumerate(rng.random((R, grupo)) * total * (1 - 1e-12))], 1) + desde
                w = ((hasta - desde) * prio[cual, i.T] / total) ** -(.4 + .6 * t / dias); w = torch.tensor(w / w.max(1, keepdims=True), dtype=torch.float32)
            else:
                i = rng.integers(desde, hasta, (grupo, R))
            suma = sum(p * C[i + k, r] for k, p in enumerate(peso))
            hoy, dec, luego = (torch.tensor(m.T) for m in (S[i, r], A[i, r], S[i + pasos, r]))
            with torch.no_grad():
                ql = q(luego, fija)
                sig = ql.gather(2, q(luego).argmin(2, keepdim=True))[:, :, 0] if doble else ql.min(2).values
                y = torch.tensor(suma.T / escala, dtype=torch.float32) + GAMMA**pasos * sig
            pred = q(hoy).gather(2, dec[:, :, None])[:, :, 0]
            opt.zero_grad()
            (w * torch.nn.functional.smooth_l1_loss(pred, y, reduction="none")).mean(1).sum().backward()
            opt.step()
            if prioridad:
                prio[cual, i.T] = ((pred - y).detach().abs().numpy() + .01) ** .6
                mayor = np.maximum(mayor, prio[cual, i.T].max(1))
        if (t + 1) % copia == 0:
            fija = red.copia()
        if t + 1 in marcas:
            with torch.no_grad():
                fotos[t + 1] = np.where(FACTIBLE, q(torch.arange(NE).expand(R, NE)).numpy() * escala, np.inf)
    return fotos
