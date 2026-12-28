"""Unidad hospitalaria con lista de espera, el problema de las semanas 1 a 4.

Estado (o, w): camas ocupadas y pacientes programados en espera, al comenzar el día.
Decisión a: programados que se admiten, a <= min(w, camas - o).
Después llegan urgencias U; las que no encuentran cama se remiten. Al final del día cada
paciente recibe el alta con probabilidad `alta` y llegan N programados nuevos a la lista.
Los que no caben en la lista se atienden en otra institución.
Se minimiza el costo descontado. Costos y tasas son ilustrativos.
"""
from dataclasses import dataclass, replace
from math import comb, exp, factorial
import numpy as np


def poisson(lam, n):
    p = np.array([exp(-lam) * lam**k / factorial(k) for k in range(n + 1)])
    p[-1] += 1 - p.sum()          # la cola se acumula en el último valor
    return p


@dataclass(frozen=True)
class Unidad:
    camas: int = 10
    lista: int = 10
    urg: float = 1.0              # urgencias por día
    prog: float = 2.0             # programados nuevos por día
    alta: float = 0.4             # probabilidad diaria de alta de cada paciente
    c_espera: float = 1.0         # por paciente que sigue en la lista, por día
    c_remision: float = 15.0      # por urgencia remitida
    c_lista: float = 10.0         # por programado que no cabe en la lista
    gamma: float = 0.95
    tope: int = 8                 # mayor número de llegadas en un día; la cola se acumula ahí

    def modelo(self):
        """R[y] y T[y, o'] según ocupación tras admitir y; L[z, w'] según lista restante z."""
        B, W = self.camas, self.lista
        pu, pn = poisson(self.urg, self.tope), poisson(self.prog, self.tope)
        alta = np.array([[comb(n, k) * self.alta**k * (1 - self.alta)**(n - k) if k <= n else 0
                          for k in range(B + 1)] for n in range(B + 1)])
        R, T, prem = np.zeros(B + 1), np.zeros((B + 1, B + 1)), np.zeros(B + 1)
        for y in range(B + 1):
            for u, p in enumerate(pu):
                n = min(y + u, B)
                R[y] += p * self.c_remision * (y + u - n)
                prem[y] += p * (y + u > B)
                for k in range(n + 1):
                    T[y, n - k] += p * alta[n, k]
        L, C = np.zeros((W + 1, W + 1)), np.zeros(W + 1)
        for z in range(W + 1):
            C[z] = self.c_espera * z
            for v, p in enumerate(pn):
                L[z, min(z + v, W)] += p
                C[z] += p * self.c_lista * max(z + v - W, 0)
        return R, T, prem, L, C

    def _q(self, V, M):
        R, T, _, L, C = M
        G = R[:, None] + C[None, :] + self.gamma * T @ V @ L.T   # G[y, z]
        B, W = self.camas, self.lista
        Q = np.full((B + 1, W + 1, B + 1), np.inf)
        for a in range(min(B, W) + 1):
            Q[:B + 1 - a, a:, a] = G[a:, :W + 1 - a]
        return Q

    def optimo(self, tol=1e-8):
        M = self.modelo()
        V = np.zeros((self.camas + 1, self.lista + 1))
        while True:
            Q = self._q(V, M)
            N = Q.min(axis=2)
            if abs(N - V).max() < tol:
                return N, Q.argmin(axis=2), Q
            V = N

    def evaluar(self, pi):
        """Costo descontado V de una política y promedios diarios de largo plazo."""
        R, T, prem, L, C = self.modelo()
        B, W = self.camas, self.lista
        n = (B + 1) * (W + 1)
        P, c, adm, espera, rem = np.zeros((n, n)), np.zeros(n), np.zeros(n), np.zeros(n), np.zeros(n)
        for o in range(B + 1):
            for w in range(W + 1):
                i, a = o * (W + 1) + w, pi[o, w]
                P[i] = np.outer(T[o + a], L[w - a]).ravel()
                c[i], adm[i], espera[i] = R[o + a] + C[w - a], a, w - a
                rem[i] = R[o + a] / self.c_remision
        V = np.linalg.solve(np.eye(n) - self.gamma * P, c)
        d = np.linalg.matrix_power(P, 4096)[0]
        return V.reshape(B + 1, W + 1), dict(costo=d @ c, admitidos=d @ adm, espera=d @ espera, remitidas=d @ rem)

    def costo_hoy(self):
        """G[y, z]: costo esperado del día con y camas ocupadas tras admitir y z pacientes en lista."""
        R, _, _, _, C = self.modelo()
        return R[:, None] + C[None, :]

    def miope(self):
        """Política que minimiza solo el costo esperado de hoy."""
        G, B, W = self.costo_hoy(), self.camas, self.lista
        pi = np.zeros((B + 1, W + 1), dtype=int)
        for o in range(B + 1):
            for w in range(W + 1):
                pi[o, w] = min(range(min(w, B - o) + 1), key=lambda a: G[o + a, w - a])
        return pi

    def iterar_valor(self, barridos):
        """Valores y políticas de los primeros barridos, desde V = 0. Devuelve listas."""
        M, V = self.modelo(), np.zeros((self.camas + 1, self.lista + 1))
        valores, politicas = [V], []
        for _ in range(barridos):
            Q = self._q(V, M)
            V = Q.min(axis=2)
            valores.append(V)
            politicas.append(Q.argmin(axis=2))
        return valores, politicas

    def iterar_politica(self, pi, tol=1e-9):
        """Evaluar y mejorar hasta que ningún estado cambie. Devuelve [(pi, V, estados que mejoran)]."""
        M, pasos = self.modelo(), []
        while True:
            V, _ = self.evaluar(pi)
            Q = self._q(V, M)
            actual = np.take_along_axis(Q, pi[..., None], axis=2)[..., 0]
            mejora = actual - Q.min(axis=2) > tol
            pasos.append((pi, V, int(mejora.sum())))
            if not mejora.any():
                return pasos
            pi = np.where(mejora, Q.argmin(axis=2), pi)

    def reserva(self, r):
        """Regla sencilla: admitir mientras queden r camas libres."""
        o, w = np.indices((self.camas + 1, self.lista + 1))
        return np.minimum(w, np.maximum(self.camas - o - r, 0))


if __name__ == "__main__":
    u = Unidad()
    V, pi, Q = u.optimo()
    print("Política óptima (filas: ocupadas 0..10, columnas: en espera 0..10)"); print(pi)
    print("óptimo", u.evaluar(pi)[1])
    for r in range(5):
        print("reserva", r, u.evaluar(u.reserva(r))[1])
    pi2 = replace(u, c_remision=30.).optimo()[1]
    print("Con remisión al doble"); print(pi2)
