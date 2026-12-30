"""Problemas pequeños de la semana 1, escritos con las seis partes de un modelo de decisión.

Vía rural, venta de boletas, unidad de dos camas, batería y venta de un lote. Cada matriz P[a] tiene
una fila por estado de hoy y una columna por estado de mañana. Los datos son ilustrativos.
"""
import itertools
import numpy as np

# ---------- Vía rural: B buena, R regular, M mala ----------
VIA_E = ["B", "R", "M"]
VIA_A = {0: ["nada"], 1: ["nada", "mantener"], 2: ["nada", "rehabilitar"]}
VIA_P = {"nada": np.array([[.75, .25, 0], [0, .75, .25], [0, 0, 1.]]),
         "mantener": np.array([[0, 0, 0], [.75, .25, 0], [0, 0, 0.]]),
         "rehabilitar": np.array([[0, 0, 0], [0, 0, 0], [1., 0, 0]])}
VIA_C = {(0, "nada"): 0., (1, "nada"): 4., (1, "mantener"): 10., (2, "nada"): 24., (2, "rehabilitar"): 94.}


def via_q(v, g=.8):
    return {(s, a): VIA_C[s, a] + g * VIA_P[a][s] @ v for s in VIA_A for a in VIA_A[s]}


def via_evaluar(pi, g=.8):
    P = np.array([VIA_P[a][s] for s, a in enumerate(pi)])
    c = np.array([VIA_C[s, a] for s, a in enumerate(pi)])
    return P, c, np.linalg.solve(np.eye(3) - g * P, c)


def via_iterar(K, g=.8):
    v, out = np.zeros(3), []
    for _ in range(K):
        q = via_q(v, g)
        pi = [min(VIA_A[s], key=lambda a: q[s, a]) for s in VIA_A]
        v = np.array([q[s, pi[s]] for s in VIA_A])
        out.append((v, pi))
    return out


# ---------- Boletas: dos puestos, tres semanas ----------
PRECIO = {"alto": 100., "bajo": 60.}
PROB = {"alto": [.2, .4, .5], "bajo": [.5, .7, .9]}


def boletas_P(a, t):
    p = PROB[a][t]
    return np.array([[1, 0, 0], [p, 1 - p, 0], [0, p, 1 - p]])


def boletas():
    V, D, Q = np.zeros((4, 3)), {}, {}
    for t in (2, 1, 0):
        for s in (1, 2):
            for a in PRECIO:
                Q[t, s, a] = PRECIO[a] * PROB[a][t] + boletas_P(a, t)[s] @ V[t + 1]
            D[t, s] = max(PRECIO, key=lambda a: Q[t, s, a])
            V[t, s] = Q[t, s, D[t, s]]
    return V, D, Q


# ---------- Unidad de dos camas y un puesto en la lista ----------
DOS_E = [(o, w) for o in range(3) for w in range(2)]


def dos_paso(o, w, a, u, d, n):
    y, z = o + a, w - a
    ocup = min(y + u, 2)
    return (ocup - d, min(z + n, 1)), 1 * z + 15 * max(y + u - 2, 0) + 10 * max(z + n - 1, 0)


def dos_fila(o, w, a):
    """Fila de la matriz y costo esperado, sumando sobre los sucesos posibles del día."""
    fila, c = np.zeros(6), 0.
    for u, n in itertools.product((0, 1), (0, 1)):
        ocup = min(o + a + u, 2)
        for d in range(ocup + 1):
            p = .25 * [[1], [.5, .5], [.25, .5, .25]][ocup][d]
            s2, k = dos_paso(o, w, a, u, d, n)
            fila[DOS_E.index(s2)] += p
            c += p * k
    return fila, c


def dos_simular(rng, o, w, a):
    u, n = rng.integers(2), rng.integers(2)
    ocup = min(o + a + u, 2)
    return dos_paso(o, w, a, u, rng.binomial(ocup, .5), n)


# ---------- Batería: carga 0, 1 o 2 y precio bajo o alto ----------
BAT_E = [(c, p) for c in range(3) for p in "BA"]
BAT_PRECIO = {"B": 100., "A": 250.}
BAT_M = np.array([[.6, .4], [.5, .5]])


def bateria_P(a):
    d, P = dict(comprar=1, esperar=0, vender=-1)[a], np.zeros((6, 6))
    for i, (c, p) in enumerate(BAT_E):
        if 0 <= c + d <= 2:
            for j, p2 in enumerate("BA"):
                P[i, BAT_E.index((c + d, p2))] = BAT_M["BA".index(p), j]
    return P


# ---------- Venta de un lote ----------
OFERTA, POF = np.array([200., 240., 300.]), np.array([.3, .5, .2])


def lote(T=4, espera=5.):
    seguir, V = {}, OFERTA.copy()
    for t in range(T - 1, 0, -1):
        seguir[t] = POF @ V - espera
        V = np.maximum(OFERTA, seguir[t])
    return seguir


if __name__ == "__main__":
    for pi in (["nada"] * 3, ["nada", "mantener", "nada"], ["nada", "mantener", "rehabilitar"]):
        v = via_evaluar(pi)[2]
        print(pi, v.round(4), {k: round(float(x), 3) for k, x in via_q(v).items()})
    for k, (v, pi) in enumerate(via_iterar(40), 1):
        if k < 13 or k == 40: print(k, v.round(3), pi[1:])
    V, D, Q = boletas(); print(V.round(3)); print(D); print({k: round(float(x), 2) for k, x in Q.items()})
    for s, a in (((1, 1), 0), ((1, 1), 1)): print(s, a, dos_fila(*s, a))
    print(bateria_P("vender")); print(lote())
