"""Línea de envasado que se desgasta (semana 10).

Al comenzar el turno se ve el desgaste de la línea, de 0 a 4, y los lotes que hay en el almacén. Se decide parar, producir dos
lotes o hacer mantenimiento, que ocupa el turno completo. Si la línea falla mientras produce, ese turno no sale ningún lote
y el siguiente se gasta en la reparación.
"""
from itertools import product
import numpy as np
from problema import Problema

PARAR, PRODUCIR, MANTENER = 0, 1, 2
FALLA = (0.0, .05, .12, .25, .45)               # probabilidad de falla en un turno de producción, por nivel de desgaste
ALMACEN, LOTES = 8, 2
DEMANDA = (.20, .35, .30, .15)                  # lotes que se despachan por turno, de 0 a 3
GUARDAR, FALTANTE, PREVENTIVO, REPARAR, DESGASTE = 1.0, 20.0, 5.0, 60.0, .3


def estados(niveles=5):
    """Desgaste y lotes de cada estado. El estado (w, i) tiene el índice 9·w + i, y w = niveles significa línea dañada."""
    return tuple(x.ravel() for x in np.indices((niveles + 1, ALMACEN + 1)))


W, I = estados()
DANADA = 5


def linea(falla=FALLA, demanda=DEMANDA, preventivo=PREVENTIVO, reparar=REPARAR, faltante=FALTANTE, desgaste=DESGASTE):
    """`falla` tiene la probabilidad de cada nivel de desgaste, y `desgaste` la de subir un nivel en un turno de producción."""
    N = len(falla); W, I = estados(N)
    # Un número al azar decide la falla. Los cortes son las probabilidades de cada nivel, así que hay seis intervalos.
    cortes = np.unique([0.0, *falla, 1.0]); tramos = list(zip(cortes[:-1], np.diff(cortes)))
    S = [(pd * pt * pw, d, u, mas) for (d, pd), (u, pt), (mas, pw) in product(enumerate(demanda), tramos, ((0, 1 - desgaste), (1, desgaste)))]
    prob, d, u, mas = (np.array(x) for x in zip(*S)); f = np.array([*falla, 2.0])
    w, i, a = W[:, None, None], I[:, None, None], np.arange(3)[None, :, None]; d, u, mas = d[None, None], u[None, None], mas[None, None]
    falla_hoy = (a == PRODUCIR) & (w < N) & (u < f[w] - 1e-12)
    hay = np.minimum(i + LOTES * ((a == PRODUCIR) & ~falla_hoy), ALMACEN); quedan = np.maximum(hay - d, 0)
    costo = GUARDAR * quedan + faltante * np.maximum(d - hay, 0) + (a == MANTENER) * np.where(w == N, reparar, preventivo)
    w2 = np.where(a == MANTENER, 0, np.where(falla_hoy, N, np.where(a == PRODUCIR, np.minimum(w + mas, N - 1), w)))
    factible = np.ones((len(W), 3), bool); factible[W == N] = [False, False, True]
    entradas = np.c_[2 * np.minimum(W, N - 1) / (N - 1) - 1, W == N, I / 4 - 1].astype("float32")
    lleno = (len(W), 3, len(prob)); return Problema(prob, np.broadcast_to(costo, lleno).astype(float), np.broadcast_to(w2 * 9 + quedan, lleno).copy(), factible, entradas, 3)


def por_desgaste(k, m):
    """Mantener desde el desgaste k, y si no, producir mientras haya m lotes o menos."""
    return np.where((W >= k), MANTENER, np.where(I <= m, PRODUCIR, PARAR))


def por_suma(k, m):
    """Mantener si el desgaste más los lotes suman k o más y la línea tiene algún desgaste."""
    return np.where((W == DANADA) | (W >= 1) & (W + I >= k), MANTENER, np.where(I <= m, PRODUCIR, PARAR))


def falla_sin_medir(turnos=12, falla=FALLA, desgaste=DESGASTE):
    """Probabilidad de falla según los turnos producidos desde el último mantenimiento, cuando el desgaste no se puede ver."""
    b, sal = np.array([1.0, 0, 0, 0, 0]), []
    for _ in range(turnos):
        sal.append(float(b @ falla)); b = b * (1 - np.array(falla)) / (1 - sal[-1])          # la línea no falló
        b = b * (1 - desgaste * (np.arange(5) < 4)) + np.append(0, b[:-1]) * desgaste
    return sal
