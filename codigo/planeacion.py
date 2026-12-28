"""Simulación de cada decisión (rollout) y DCL en la unidad de 20 camas (semana 8). DCL necesita PyTorch."""
import numpy as np
from unidad20 import CAMAS, FACTIBLE, GAMMA, LISTA, MAXIMO, NE, U20, _ACUM
from unidad_camas import poisson

# Un número entero de 0 a 65.535 determina las altas y las llegadas. Así un escenario se guarda completo antes de decidir.
_M = 65_536
_u = (np.arange(_M) + .5) / _M
ALTAS = np.minimum(np.array([np.searchsorted(_ACUM[n], _u) for n in range(CAMAS + 1)]), np.arange(CAMAS + 1)[:, None]).astype(np.int8)
URGENCIAS, NUEVOS = (np.minimum(np.searchsorted(poisson(t, U20.tope).cumsum(), _u), U20.tope).astype(np.int8) for t in (U20.urg, U20.prog))


def escenarios(forma, dias, rng):
    """Urgencias, programados y números para las altas de cada día."""
    k = rng.integers(0, _M, (3, dias, *forma))
    return URGENCIAS[k[0]], NUEVOS[k[1]], k[2]


def simular_decision(s, a, politica, esc):
    """Costo descontado de tomar `a` hoy en `s` y seguir `politica` después. `s` y `a` se combinan con los escenarios."""
    U, N, K = esc
    o, w = np.divmod(np.asarray(s), 31); a = np.asarray(a)
    total, peso = 0.0, 1.0
    for t in range(len(U)):
        y, z = o + a, w - a
        n = np.minimum(y + U[t], CAMAS); lista = z + N[t]
        total = total + peso * (z + 15.0 * (y + U[t] - n) + 10.0 * np.maximum(lista - LISTA, 0))
        o, w = n - ALTAS[n, K[t]], np.minimum(lista, LISTA)
        a = politica[o * 31 + w]; peso *= GAMMA
    return total


def mejor_decision(estados, politica, M=256, dias=60, semilla=0, comunes=True, mitades=True, detalle=False):
    """Decisión de menor costo simulado en cada estado, con `M` escenarios por decisión como máximo.

    comunes   los mismos escenarios para todas las decisiones de un estado.
    mitades   cada vez que se duplican los escenarios se descarta la mitad de las decisiones, la de mayor costo.
    Devuelve la decisión escogida y el número de escenarios usados. Con `detalle`, también los costos medios.
    """
    rng = np.random.default_rng(semilla); estados = np.asarray(estados); S = len(estados)
    vivas = FACTIBLE[estados].copy(); suma, cuenta, usados = np.zeros((S, 21)), np.zeros((S, 21)), 0
    lotes, m = [], M // 2 ** 4 if mitades else M
    while sum(lotes) < M:
        lotes.append(m if not lotes else sum(lotes))
    for b in lotes:
        i, j = np.nonzero(vivas); usados += len(i) * b
        for ini in range(0, len(i), 4000):
            ii, jj = i[ini:ini + 4000], j[ini:ini + 4000]
            if comunes:
                quien, donde = np.unique(ii, return_inverse=True); esc = escenarios((len(quien), b), dias, rng); esc = tuple(x[:, donde] for x in esc)
            else:
                esc = escenarios((len(ii), b), dias, rng)
            suma[ii, jj] += simular_decision(estados[ii, None], jj[:, None], politica, esc).sum(1); cuenta[ii, jj] += b
        if mitades and b != lotes[-1]:
            media = np.where(vivas, suma / np.maximum(cuenta, 1), np.inf); quedan = np.maximum((vivas.sum(1) + 1) // 2, 1)
            vivas &= media.argsort(1).argsort(1) < quedan[:, None]
    media = np.where(vivas, suma / np.maximum(cuenta, 1), np.inf)
    return (media.argmin(1), usados, media) if detalle else (media.argmin(1), usados)


def visitar(politica, n, rng, calentar=200, cada=10, epsilon=.1):
    """n estados de la operación con `politica`. Con probabilidad `epsilon` un día se decide al azar, para variar los estados."""
    U = 200; s, sal = np.full(U, 6 * 31 + 2), []
    for t in range(calentar + cada * (n // U + 1)):
        a = np.where(rng.random(U) < epsilon, (rng.random(U) * (MAXIMO[s] + 1)).astype(int), politica[s])
        u, v, k = (x[0] for x in escenarios((U,), 1, rng)); o, w = np.divmod(s, 31); m = np.minimum(o + a + u, CAMAS)
        s = (m - ALTAS[m, k]) * 31 + np.minimum(w - a + v, LISTA)
        if t >= calentar and (t - calentar) % cada == 0:
            sal.append(s.copy())
    return np.concatenate(sal)[:n]


def clasificar(estados, decisiones, semilla=0, ancho=64, pasos=3000, grupo=256, tasa=2e-3):
    """Red que da una probabilidad a cada decisión, entrenada con las decisiones escogidas. Devuelve la política (651)."""
    import torch
    from q_red import Redes
    from unidad20 import ENTRADAS
    g = torch.Generator().manual_seed(semilla); X = torch.tensor(ENTRADAS); pena = torch.tensor(np.where(FACTIBLE, 0, -1e9), dtype=torch.float32)
    red = Redes(1, 2, ancho, 21, semilla); opt = torch.optim.Adam(red.entrenables, lr=tasa); s, d = torch.tensor(estados), torch.tensor(decisiones)
    for k in range(pasos):
        opt.param_groups[0]["lr"] = tasa * (1 - k / pasos)
        i = torch.randint(len(s), (grupo,), generator=g)
        opt.zero_grad(); torch.nn.functional.cross_entropy(red(X[s[i]][None])[0] + pena[s[i]], d[i]).backward(); opt.step()
    with torch.no_grad():
        return (red(X[None])[0] + pena).argmax(1).numpy()


def dcl(inicial, rondas=3, n=4000, M=256, dias=60, semilla=0, **op):
    """Deep Controlled Learning. Devuelve la lista de políticas, desde la inicial, y los días simulados en cada ronda."""
    rng, P, gasto = np.random.default_rng(semilla), [np.asarray(inicial)], []
    for r in range(rondas):
        s = visitar(P[-1], n, rng)
        a, usados = mejor_decision(s, P[-1], M, dias, int(rng.integers(1 << 31)), **op)
        P.append(clasificar(s, a, semilla * 100 + r)); gasto.append(int(usados * dias))
    return P, gasto
