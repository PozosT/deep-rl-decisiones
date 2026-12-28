"""Q-learning con una red que reemplaza a la tabla q (semana 4). Necesita PyTorch.

Las funciones entrenan R redes al mismo tiempo, cada una con sus propios datos y sus propios parámetros
iniciales. Así 20 semillas tardan casi lo mismo que una. El capítulo tiene la versión con una sola red.
"""
from math import comb
import numpy as np
import torch
from unidad_camas import Unidad

CAMAS = LISTA = 10
O, W = (x.ravel() for x in np.indices((CAMAS + 1, LISTA + 1)))      # el estado (o, w) tiene el índice 11·o + w
FACTIBLE = np.array([[a <= min(w, CAMAS - o) for a in range(11)] for o, w in zip(O, W)])
PENA = torch.tensor(np.where(FACTIBLE, 0.0, 1e9), dtype=torch.float32)      # descarta las decisiones no factibles
ENTRADAS = torch.tensor(np.c_[(O - 5) / 5, (W - 5) / 5], dtype=torch.float32)
# Índice de la pareja (o + a, w - a), es decir, de las camas ocupadas y la lista después de decidir
DESPUES = torch.tensor(np.where(FACTIBLE, (O[:, None] + np.arange(11)) * 11 + W[:, None] - np.arange(11), 0))
ALTAS = np.array([np.cumsum([comb(n, k) * .4**k * .6**(n - k) for k in range(n + 1)] + [1.0] * (10 - n)) for n in range(11)])


def un_dia(o, w, a, rng):
    """Un día de la unidad para muchos estados a la vez. Devuelve el costo y el estado de mañana."""
    urgencias, nuevos = rng.poisson(1, o.shape), rng.poisson(2, o.shape)
    ocupadas, lista = o + a, w - a
    n = np.minimum(ocupadas + urgencias, CAMAS)
    costo = lista + 15.0 * (ocupadas + urgencias - n) + 10.0 * np.maximum(lista + nuevos - LISTA, 0)
    altas = np.minimum((rng.random(o.shape)[..., None] > ALTAS[n] + 1e-12).sum(-1), n)
    return costo, n - altas, np.minimum(lista + nuevos, LISTA)


class Redes:
    """R redes con dos capas ocultas de `ancho` neuronas. Los parámetros van en tensores (R, entradas, salidas)."""

    def __init__(self, R, entradas, ancho, salidas, semilla, sesgos=True):
        g, d = torch.Generator().manual_seed(semilla), [entradas, ancho, ancho, salidas]
        azar = lambda e, *forma: (torch.rand(R, *forma, generator=g) * 2 - 1) / e**.5
        self.p = [azar(e, *f) for e, s in zip(d, d[1:]) for f in ((e, s), (1, s))]
        if not sesgos:
            self.p[1::2] = [torch.zeros_like(b) for b in self.p[1::2]]
        self.entrenables = [p.requires_grad_() for i, p in enumerate(self.p) if sesgos or i % 2 == 0]

    def __call__(self, x, p=None):
        p = p or self.p
        for i in (0, 2, 4):
            x = torch.baddbmm(p[i + 1], x, p[i])
            x = torch.relu(x) if i < 4 else x
        return x

    def copia(self):
        return [p.detach().clone() for p in self.p]


def q_learning_red(dias, R=20, semilla=0, memoria=0, grupo=32, copia=0, posdecision=False, tasa=1e-3, epsilon=.1,
                   ancho=32, escala=50.0, marcas=()):
    """Q-learning con una red.

    memoria      transiciones que se guardan. Con 0, cada día se corrige con la transición de ese día y se descarta.
    copia        días entre dos actualizaciones de la red objetivo. Con 0, el objetivo usa la red que se entrena.
    posdecision  la red recibe (o + a, w - a) y tiene una salida, en lugar de recibir (o, w) y tener once.
    Devuelve, en cada día de `marcas`, las tablas q de las R redes en unidades de costo, con forma (R, 121, 11).
    """
    gamma, rng = Unidad().gamma, np.random.default_rng(semilla)
    red = Redes(R, 2, ancho, 1 if posdecision else 11, semilla)
    opt, objetivo = torch.optim.Adam(red.entrenables, lr=tasa), red.copia()
    todos, r = torch.arange(121).expand(R, 121), np.arange(R)

    def q(k, p=None):
        """q de las once decisiones en los estados k, de forma (R, n)."""
        if not posdecision:
            return red(ENTRADAS[k], p) + PENA[k]
        return red(ENTRADAS[DESPUES[k]].reshape(R, -1, 2), p).reshape(R, -1, 11) + PENA[k]

    cupo = max(memoria, 1)
    M, C = np.zeros((cupo, R, 3), int), np.zeros((cupo, R))
    o, w, marcas, fotos = np.full(R, 6), np.full(R, 2), set(marcas), {}
    for t in range(dias):
        k = o * 11 + w
        with torch.no_grad():
            a = q(torch.tensor(k)[:, None])[:, 0].argmin(1).numpy()
        cuantas = np.minimum(w, CAMAS - o) + 1
        a = np.where(rng.random(R) < epsilon, (rng.random(R) * cuantas).astype(int), a)
        c, o, w = un_dia(o, w, a, rng)
        M[t % cupo], C[t % cupo] = np.c_[k, a, o * 11 + w], c
        if not memoria or t >= 200:
            i = rng.integers(0, min(t + 1, cupo), (grupo if memoria else 1, R))
            k, a, k2 = torch.tensor(M[i, r].T)                    # cada uno con forma (R, grupo)
            with torch.no_grad():
                y = torch.tensor(C[i, r].T / escala, dtype=torch.float32) + gamma * q(k2, objetivo if copia else None).min(2).values
            pred = q(k).gather(2, a[:, :, None])[:, :, 0]
            opt.zero_grad()
            ((pred - y) ** 2).mean(1).sum().backward()
            opt.step()
        if copia and (t + 1) % copia == 0:
            objetivo = red.copia()
        if t + 1 in marcas:
            with torch.no_grad():
                fotos[t + 1] = np.where(FACTIBLE, q(todos).numpy() * escala, np.inf)
    return fotos


def evaluar_red(P, c, pesos, pasos, R=20, semilla=0, sesgos=True, copia=0, grupo=32, tasa=1e-3, ancho=32, escala=50.0, cada=500):
    """TD(0) con una red. Aproxima v_pi con transiciones que empiezan en estados sacados con las probabilidades `pesos`.

    P y c son la matriz de transición y el costo esperado de la política. Devuelve los pasos, los valores (R, 121) y la
    pérdida media de cada tramo, en unidades de costo.
    """
    gamma, rng = Unidad().gamma, np.random.default_rng(semilla)
    red = Redes(R, 2, ancho, 1, semilla, sesgos)
    x = ENTRADAS if sesgos else torch.tensor(np.c_[O / 10, W / 10], dtype=torch.float32)
    opt, objetivo = torch.optim.Adam(red.entrenables, lr=tasa), red.copia()
    acumulada, sale = np.cumsum(P, 1), np.cumsum(pesos / pesos.sum())
    sacar = lambda ac: np.minimum((rng.random((R, grupo))[..., None] > ac).sum(-1), 120)
    historia, suma = [], np.zeros(R)
    for t in range(pasos + 1):
        if t % cada == 0:
            with torch.no_grad():
                historia.append((t, red(x.expand(R, 121, 2))[:, :, 0].numpy() * escala, np.sqrt(suma / cada) * escala))
            suma[:] = 0
        k = sacar(sale); k2 = sacar(acumulada[k])
        with torch.no_grad():
            y = torch.tensor(c[k] / escala, dtype=torch.float32) + gamma * red(x[k2], objetivo if copia else None)[:, :, 0]
        perdida = ((red(x[k])[:, :, 0] - y) ** 2).mean(1)
        opt.zero_grad(); perdida.sum().backward(); opt.step()
        suma += perdida.detach().numpy()
        if copia and (t + 1) % copia == 0:
            objetivo = red.copia()
    return historia
