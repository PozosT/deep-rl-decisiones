"""Unidad de 20 camas y lista de 30, el problema de las semanas 6 a 8.

Mismas reglas que unidad_camas.py, con 2,5 urgencias y 4,5 programados por día. Hay 651 estados. Las funciones trabajan
con muchas unidades o muchas políticas a la vez. Una política es un vector de 651 admisiones.
"""
from math import comb
import numpy as np
from unidad_camas import Unidad

U20 = Unidad(camas=20, lista=30, urg=2.5, prog=4.5, tope=18)
CAMAS, LISTA, GAMMA = 20, 30, U20.gamma
NE, NA = 21 * 31, 21                                             # estados y decisiones
O, W = (x.ravel() for x in np.indices((21, 31)))                 # el estado (o, w) tiene el índice 31·o + w
MAXIMO = np.minimum(W, CAMAS - O)                                # admisiones posibles en cada estado
FACTIBLE = np.arange(NA) <= MAXIMO[:, None]
ENTRADAS = np.c_[O / 10 - 1, W / 15 - 1].astype("float32")
DESPUES = np.where(FACTIBLE, (O[:, None] + np.arange(NA)) * 31 + W[:, None] - np.arange(NA), 0)      # índice de (o + a, w - a)
_R, _T, _, _L, _C = U20.modelo()
_ACUM = np.array([np.cumsum([comb(n, k) * .4**k * .6**(n - k) for k in range(n + 1)] + [1.0] * (CAMAS - n)) for n in range(CAMAS + 1)])


def un_dia(s, a, rng):
    """Un día para muchas unidades. `s` y `a` son arreglos de estados y admisiones. Devuelve el costo y el estado de mañana."""
    o, w = np.divmod(s, 31)
    urgencias, nuevos = rng.poisson(U20.urg, s.shape), rng.poisson(U20.prog, s.shape)
    y, z = o + a, w - a
    n = np.minimum(y + urgencias, CAMAS)
    costo = z + 15.0 * (y + urgencias - n) + 10.0 * np.maximum(z + nuevos - LISTA, 0)
    altas = np.minimum((rng.random(s.shape)[..., None] > _ACUM[n] + 1e-12).sum(-1), n)
    return costo, (n - altas) * 31 + np.minimum(z + nuevos, LISTA)


def reserva(r):
    """Admitir mientras queden r camas libres."""
    return np.minimum(W, np.maximum(CAMAS - O - r, 0))


def costo_diario(politicas, dias=1500):
    """Costo exacto por día, en el largo plazo, de cada política de la lista."""
    P = np.asarray(politicas).reshape(-1, NE)
    y, z, m = O + P, W - P, len(P)
    d = np.zeros((m, NE)); d[:, 6 * 31 + 2] = 1
    k, fila, antes = y * 31 + z, np.arange(m)[:, None] * NE, np.inf
    hoy = _R[y] + _C[z]
    for t in range(dias):
        post = np.bincount((k + fila).ravel(), d.ravel(), minlength=m * NE).reshape(m, 21, 31)
        d = (_T.T @ post @ _L).reshape(m, NE)
        if t % 50 == 49:
            c = (d * hoy).sum(1)
            if np.abs(c - antes).max() < 1e-7:
                break
            antes = c
    return (d * hoy).sum(1)


def frecuencia(politica, dias=1500):
    """Fracción de los días que la unidad amanece en cada estado."""
    P = np.asarray(politica).reshape(NE); k = (O + P) * 31 + W - P; d = np.zeros(NE); d[6 * 31 + 2] = 1
    for _ in range(dias):
        d = (_T.T @ np.bincount(k, d, minlength=NE).reshape(21, 31) @ _L).ravel()
    return d


def valor(politicas, veces=400):
    """Costo descontado desde cada estado con cada política de la lista, con forma (políticas, 651)."""
    P = np.asarray(politicas).reshape(-1, NE); k = (O + P) * 31 + W - P
    v, hoy, fila = np.zeros((len(P), 21, 31)), (_R[:, None] + _C[None, :]), np.arange(len(P))[:, None]
    for _ in range(veces):
        G = hoy + GAMMA * _T @ v @ _L.T
        v = G.reshape(len(P), NE)[fila, k].reshape(-1, 21, 31)
    return v.reshape(len(P), NE)


def costo(politicas):
    """Costo descontado por día, (1 - gamma)·v, si la unidad cambia de política en un día cualquiera de operación con la regla.

    Es la medida que minimiza el aprendizaje. Con la regla coincide con su costo promedio de largo plazo.
    """
    return (1 - GAMMA) * valor(politicas) @ frecuencia(reserva(3))


def simular(politicas, dias, semilla, calentar=30):
    """Costo de cada día con cada política, con las mismas llegadas y altas para todas. Forma (políticas, días)."""
    P = np.asarray(politicas).reshape(-1, NE); m, rng = len(P), np.random.default_rng(semilla)
    s, sale = np.full(m, 6 * 31 + 2), np.empty((m, dias))
    for t in range(-calentar, dias):
        u, n, x = rng.poisson(U20.urg), rng.poisson(U20.prog), rng.random(CAMAS) < U20.alta
        a = P[np.arange(m), s]; o, w = np.divmod(s, 31); y, z = o + a, w - a; h = np.minimum(y + u, CAMAS)
        if t >= 0:
            sale[:, t] = z + 15 * (y + u - h) + 10 * np.maximum(z + n - LISTA, 0)
        s = (h - np.r_[0, np.cumsum(x)][h]) * 31 + np.minimum(z + n, LISTA)
    return sale


def optimo(tol=1e-7, gamma=GAMMA):
    """Valor, política y q óptimos, por iteración de valor. q vale infinito en las decisiones no factibles.

    Con gamma = 1 minimiza el costo promedio de largo plazo, y los valores son relativos al estado (10, 6).
    """
    v = np.zeros((21, 31))
    while True:
        G = _R[:, None] + _C[None, :] + gamma * _T @ v @ _L.T
        q = np.where(FACTIBLE, G.ravel()[DESPUES], np.inf)
        nuevo = q.min(1).reshape(21, 31)
        nuevo = nuevo - nuevo[10, 6] if gamma == 1 else nuevo
        if np.abs(nuevo - v).max() < tol:
            return nuevo.ravel(), q.argmin(1), q
        v = nuevo


if __name__ == "__main__":
    v, pi, q = optimo()
    P = [pi] + [reserva(r) for r in range(6)]
    print("Óptima y dejar de 0 a 5 camas libres")
    print("costo descontado por día  ", costo(P).round(3))
    print("promedio de largo plazo   ", costo_diario(P).round(3))
