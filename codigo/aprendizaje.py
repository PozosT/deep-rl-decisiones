"""Aprendizaje sin modelo para la unidad hospitalaria (semana 2).

El simulador conoce las probabilidades; los algoritmos solo reciben el costo del día y el
estado de la mañana siguiente. Todos usan la semilla que se les indica.
"""
from dataclasses import replace
from math import comb
import numpy as np


class Simulador:
    """Un día de la unidad. Los sorteos se generan por bloques para que sea rápido."""

    def __init__(self, unidad, semilla, bloque=20_000):
        self.u, self.rng, self.bloque = unidad, np.random.default_rng(semilla), bloque
        B, p = unidad.camas, unidad.alta
        self.acum = [np.cumsum([comb(n, k) * p**k * (1 - p)**(n - k) for k in range(n + 1)]).tolist()
                     for n in range(B + 1)]
        self._llenar()

    def _llenar(self):
        n, u = self.bloque, self.u
        self.urg = self.rng.poisson(u.urg, n).tolist()
        self.nue = self.rng.poisson(u.prog, n).tolist()
        self.uni = self.rng.random(n).tolist()
        self.i = 0

    def paso(self, s, a):
        """Devuelve el costo del día y el estado de mañana."""
        if self.i == self.bloque:
            self._llenar()
        U, N, x, u = self.urg[self.i], self.nue[self.i], self.uni[self.i], self.u
        self.i += 1
        y, z = s[0] + a, s[1] - a
        n = min(y + U, u.camas)
        fuera = max(z + N - u.lista, 0)
        costo = u.c_espera * z + u.c_remision * (y + U - n) + u.c_lista * fuera
        acum, altas = self.acum[n], 0
        while altas < n and x > acum[altas]:
            altas += 1
        self.conteos = U, N, n, altas
        return costo, (n - altas, min(z + N, u.lista))


def registro(sim, pi, s, dias):
    """Lista de (estado, decisión, costo, estado siguiente) al usar la política pi."""
    filas = []
    for _ in range(dias):
        a = int(pi[s])
        c, s2 = sim.paso(s, a)
        filas.append((s, a, c, s2))
        s = s2
    return filas


def retornos(filas, gamma):
    """Costo descontado desde cada día del registro, calculado del último día al primero."""
    G, salida = 0.0, [0.0] * len(filas)
    for t in range(len(filas) - 1, -1, -1):
        G = filas[t][2] + gamma * G
        salida[t] = G
    return salida


def monte_carlo(filas, s, gamma, descartar=100):
    """Retornos observados desde cada visita a s. Los últimos días se descartan por truncamiento."""
    G = retornos(filas, gamma)
    return np.array([G[t] for t in range(len(filas) - descartar) if filas[t][0] == s])


def td0(filas, unidad, paso, v0=0.0):
    """Evalúa con TD(0) la política que produjo el registro. `paso` depende del número de visitas."""
    v = np.full((unidad.camas + 1, unidad.lista + 1), float(v0)).tolist()
    n = np.zeros((unidad.camas + 1, unidad.lista + 1), dtype=int).tolist()
    for (o, w), _, c, (o2, w2) in filas:
        n[o][w] += 1
        v[o][w] += paso(n[o][w]) * (c + unidad.gamma * v[o2][w2] - v[o][w])
    return np.array(v), np.array(n)


def politica(q, unidad):
    """Decisión de menor q en cada estado."""
    return np.array([[int(np.argmin(q[o][w])) for w in range(unidad.lista + 1)]
                     for o in range(unidad.camas + 1)])


def q_learning(sim, dias, epsilon=0.1, exponente=0.6, alfa=None, q0=0.0, s=(6, 2), marcas=()):
    """Q-learning con exploración épsilon-voraz.

    El paso es `alfa` si se da un número, o 1/N(s, a)**exponente. Devuelve la tabla q, las
    visitas y, para cada día de `marcas`, la política de ese momento y el costo medio pagado.
    """
    u = sim.u
    factibles = lambda o, w: min(w, u.camas - o) + 1
    q = [[[float(q0)] * factibles(o, w) for w in range(u.lista + 1)] for o in range(u.camas + 1)]
    n = [[[0] * factibles(o, w) for w in range(u.lista + 1)] for o in range(u.camas + 1)]
    marcas, fotos, pagado = set(marcas), {}, 0.0
    rng = np.random.default_rng(sim.rng.integers(2**32))
    for t in range(dias):
        if t % 20_000 == 0:
            azar, cual = rng.random(20_000).tolist(), rng.random(20_000).tolist()
        fila, visitas = q[s[0]][s[1]], n[s[0]][s[1]]
        if azar[t % 20_000] < epsilon:
            a = int(cual[t % 20_000] * len(fila))
        else:
            a = fila.index(min(fila))
        c, s2 = sim.paso(s, a)
        visitas[a] += 1
        paso = alfa if alfa is not None else visitas[a] ** -exponente
        fila[a] += paso * (c + u.gamma * min(q[s2[0]][s2[1]]) - fila[a])
        s, pagado = s2, pagado + c
        if t + 1 in marcas:
            fotos[t + 1] = politica(q, u), pagado / (t + 1)
    return q, n, fotos


def estimar_unidad(unidad, sim, pi, dias, s=(6, 2)):
    """Unidad con las tasas estimadas a partir de los conteos de `dias` días de operación."""
    U = N = hospitalizados = altas = 0
    for _ in range(dias):
        _, s = sim.paso(s, int(pi[s]))
        u, n, h, d = sim.conteos
        U, N, hospitalizados, altas = U + u, N + n, hospitalizados + h, altas + d
    return replace(unidad, urg=U / dias, prog=N / dias, alta=altas / hospitalizados)
