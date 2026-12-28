"""Despacho de ambulancias en una ciudad de seis zonas (semana 11).

Hay cinco ambulancias, una en cada zona menos el aeropuerto. El tiempo avanza de suceso en suceso. En cada uno entra una llamada
o una ambulancia termina su servicio. Si termina una que ya estaba libre, no pasa nada. Así las probabilidades de los
sucesos son siempre las mismas. Los costos están en minutos equivalentes.
"""
import numpy as np
from problema import Problema, frecuencia, promedio

ZONAS = ("Centro", "Norte", "Sur", "Oriente", "Occidente", "Aeropuerto")
MINUTOS = np.array([[3, 7, 8, 6, 7, 12], [7, 4, 14, 11, 10, 8], [8, 14, 4, 10, 11, 18], [6, 11, 10, 4, 13, 15], [7, 10, 11, 13, 4, 9], [12, 8, 18, 15, 9, 4]])
PESO = np.array([.28, .20, .20, .14, .12, .06])           # fracción de las llamadas de cada zona
URGENTE, LIMITE, TARDE, VECINO = .4, 8, 200.0, 20.0       # fracción urgente, minutos permitidos, costo de llegar tarde y minutos del municipio vecino
BASES, LLAMADAS, SERVICIO = (0, 1, 2, 3, 4), 2.0, 1.0      # llamadas por hora y horas de servicio
NC = 12                                                   # llamadas posibles, 2·zona para la urgente y 2·zona + 1 para la otra. NC es «sin llamada»


class Ciudad(Problema):
    """El estado es 13·b + q. El bit i de b dice si la ambulancia i está ocupada y q es la llamada que espera."""


def ciudad(bases=BASES, llamadas=LLAMADAS, tarde=TARDE, urgente=URGENTE, minutos=MINUTOS, peso=PESO):
    n = len(bases); b, q = (x.ravel() for x in np.indices((2**n, NC + 1))); z, u = np.minimum(q // 2, 5), (q % 2 == 0) & (q < NC)
    libre = (b[:, None] >> np.arange(n) & 1) == 0; hay = (q < NC) & libre.any(1)
    # Decisiones 0 a n - 1, enviar esa ambulancia. Decisión n, no enviar, solo si no hay llamada o no hay ambulancias.
    factible = np.c_[libre & hay[:, None], ~hay]; m = np.c_[minutos[np.array(bases)][:, z].T, np.full(len(b), VECINO)]
    costo = np.where(factible & (q < NC)[:, None], m + tarde * (u[:, None] & (m > LIMITE)), 0.0)
    despues = np.where(factible & (np.arange(n + 1) < n), b[:, None] | 1 << np.minimum(np.arange(n + 1), n - 1), b[:, None])
    total = llamadas + n / SERVICIO; prob = np.r_[(np.outer(peso, [urgente, 1 - urgente]) * llamadas).ravel(), np.full(n, 1 / SERVICIO)] / total
    sigue = np.stack([despues * (NC + 1) + k for k in range(NC)] + [(despues & ~(1 << i)) * (NC + 1) + NC for i in range(n)], 2)
    entradas = np.c_[1 - libre, np.eye(6)[z] * (q < NC)[:, None], u, q < NC].astype("float32")
    p = Ciudad(prob, np.repeat(costo[:, :, None], len(prob), 2), sigue, factible, entradas, NC)
    p.bases, p.b, p.q, p.zona, p.urgente, p.m, p.libre, p.por_llamada = tuple(bases), b, q, z, u, m, libre, llamadas / total
    return p


def con_recargo(p, recargo=(0,) * 6, limite=True):
    """Enviar la ambulancia libre con menos minutos más el recargo de su base. En una urgencia, primero las que llegan a tiempo."""
    n = p.NA - 1; x = p.m[:, :n] + np.array(recargo)[list(p.bases)] + 1e4 * (limite & p.urgente[:, None] & (p.m[:, :n] > LIMITE)) + 1e-6 * np.arange(n)
    return np.where(p.factible[:, n], n, np.where(p.factible[:, :n], x, np.inf).argmin(1))


def cercana(p):
    return con_recargo(p)


def costo(p, politica):
    """Minutos equivalentes por llamada, en el largo plazo."""
    return promedio(p, politica) / p.por_llamada


def medidas(p, politica):
    """Fracción de urgencias que llegan tarde, minutos medios de una urgencia y de las otras, y fracción que atiende el vecino."""
    f = frecuencia(p, politica) * (p.q < NC); m = p.m[np.arange(p.NE), politica]; u = f * p.urgente; o = f - u
    return [float(x) for x in ((u * (m > LIMITE)).sum() / u.sum(), (u * m).sum() / u.sum(), (o * m).sum() / o.sum(), (f * m).sum() / f.sum(), f[politica == p.NA - 1].sum() / f.sum())]
