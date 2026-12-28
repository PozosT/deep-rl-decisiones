"""Comparación de políticas por simulación (semana 5). Solo necesita numpy.

Una política es un arreglo de 11 x 11 con las admisiones de cada estado (o, w). Un año es una réplica.
"""
import numpy as np

CAMAS = LISTA = 10


def simular(politicas, anos, semilla, dias=365, comunes=True, calentar=30, inicio=(6, 2), urg=1.0, prog=2.0, alta=0.4):
    """Costo de cada día, con forma (políticas, años, días).

    comunes   con True, todas las políticas reciben las mismas urgencias, los mismos programados y las mismas altas.
    calentar  días que se simulan antes de empezar a registrar.
    urg, prog y alta pueden ser un número o un arreglo con un valor por año.
    """
    pi = np.array([np.asarray(p).reshape(-1) for p in politicas])
    m, rng = len(pi), np.random.default_rng(semilla)
    forma, cual = (1 if comunes else m, anos), np.arange(m)[:, None]
    urg, prog, alta = (np.broadcast_to(np.asarray(x, float), (anos,)) for x in (urg, prog, alta))
    o, w = np.full((m, anos), inicio[0]), np.full((m, anos), inicio[1])
    costos = np.empty((m, anos, dias))
    for t in range(-calentar, dias):
        urgencias, nuevos = rng.poisson(urg, forma), rng.poisson(prog, forma)
        sale = rng.random((*forma, CAMAS)) < alta[:, None]         # un número por cama; el paciente sale si es menor que `alta`
        a = pi[cual, o * 11 + w]
        ocupadas, lista = o + a, w - a
        n = np.minimum(ocupadas + urgencias, CAMAS)
        if t >= 0:
            costos[:, :, t] = lista + 15 * (ocupadas + urgencias - n) + 10 * np.maximum(lista + nuevos - LISTA, 0)
        o = n - (sale & (np.arange(CAMAS) < n[..., None])).sum(-1)
        w = np.minimum(lista + nuevos, LISTA)
    return costos


# Percentil 97,5 de la distribución t, por grados de libertad. Desde 30 se usa la aproximación de abajo.
T975 = [None, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131,
        2.120, 2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045]


def t975(gl):
    """Percentil 97,5 de la t con gl grados de libertad."""
    return T975[gl] if gl < 30 else 1.96 + 2.4 / gl


def intervalo(x):
    """Media e intervalo del 95 % con réplicas independientes."""
    x = np.asarray(x, float)
    mitad = t975(len(x) - 1) * x.std(ddof=1) / len(x)**.5
    return x.mean(), x.mean() - mitad, x.mean() + mitad


def cvar(x, nivel=0.95):
    """Promedio del (1 - nivel) de los costos más altos. El último se cuenta en la fracción que falte."""
    x = np.sort(np.asarray(x, float))[::-1]
    k = (1 - nivel) * len(x)
    n = int(np.floor(k + 1e-9))
    return (x[:n].sum() + (k - n) * (x[n] if n < len(x) else 0)) / k


def media_intercuartilica(x):
    """Promedio de la mitad central. El número de datos debe ser múltiplo de cuatro."""
    x = np.sort(np.asarray(x, float), axis=0)
    c = len(x) // 4
    return x[c:len(x) - c].mean(axis=0)


def remuestreo(x, medida, veces=5000, semilla=0):
    """Intervalo del 95 % por remuestreo con reemplazo (bootstrap, método de los percentiles)."""
    x, rng = np.asarray(x, float), np.random.default_rng(semilla)
    valores = [medida(x[rng.integers(len(x), size=len(x))]) for _ in range(veces)]
    return tuple(np.quantile(valores, [.025, .975]))
