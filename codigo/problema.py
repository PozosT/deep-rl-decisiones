"""Problemas pequeños definidos con una sola tabla de sucesos (semanas 10 y 11).

Un problema tiene estados, decisiones y sucesos. En cada período ocurre un suceso k con probabilidad prob[k], que no
depende del estado. La tabla `costo[s, a, k]` tiene el costo y `sigue[s, a, k]` el estado siguiente. Con esas dos tablas
se calcula el óptimo, se simula, y se entrenan DQN y DCL, así que todos los métodos resuelven exactamente el mismo problema.
"""
from dataclasses import dataclass
import numpy as np


@dataclass
class Problema:
    prob: np.ndarray           # (sucesos,)
    costo: np.ndarray          # (estados, decisiones, sucesos)
    sigue: np.ndarray          # (estados, decisiones, sucesos)
    factible: np.ndarray       # (estados, decisiones)
    entradas: np.ndarray       # (estados, variables), lo que recibe la red
    inicio: int = 0

    def __post_init__(self):
        self.NE, self.NA, self.NK = self.costo.shape
        self.esperado = np.where(self.factible, self.costo @ self.prob, np.inf)          # costo esperado de hoy
        self.acumulada = np.cumsum(self.prob); self.acumulada[-1] = 1.0

    def suceso(self, forma, rng):
        return np.searchsorted(self.acumulada, rng.random(forma), side="right")


def optima(p, gamma=1.0, tol=1e-9, veces=100_000):
    """Iteración de valor. Devuelve el costo por período, la política y la tabla q.

    Con gamma = 1 se minimiza el costo promedio de largo plazo, y q se mide respecto del estado inicial.
    """
    v = np.zeros(p.NE)
    for _ in range(veces):
        q = p.esperado + gamma * (v[p.sigue] @ p.prob); n = q.min(1); d = n - v
        v = n - (n[p.inicio] if gamma == 1 else 0)
        if (np.ptp(d) if gamma == 1 else np.abs(d).max()) < tol:
            break
    return promedio(p, q.argmin(1)), q.argmin(1), q


def frecuencia(p, politica, veces=20_000):
    """Fracción de los períodos que empieza en cada estado, en el largo plazo, si se comienza en `inicio`."""
    s = np.arange(p.NE); a_donde = p.sigue[s, politica].ravel(); d = np.eye(1, p.NE, p.inicio)[0]
    for _ in range(veces):
        n = (d + np.bincount(a_donde, (d[:, None] * p.prob).ravel(), minlength=p.NE)) / 2          # la mitad evita los ciclos y no cambia el resultado
        if np.abs(n - d).sum() < 1e-12:
            break
        d = n
    return n


def promedio(p, politica):
    """Costo exacto por período en el largo plazo."""
    return float(frecuencia(p, politica) @ p.esperado[np.arange(p.NE), politica])


def valores(p, politica, tol=1e-9):
    """q de la política con gamma = 1, para el costo adicional de cada decisión."""
    s, v = np.arange(p.NE), np.zeros(p.NE)
    for _ in range(100_000):
        q = p.esperado + v[p.sigue] @ p.prob; n = q[s, politica]; d = n - v; v = n - n[p.inicio]
        if np.ptp(d) < tol:
            break
    return q


def simular(p, politicas, periodos, replicas, semilla=0, calentar=100):
    """Costo de cada período con las mismas llegadas para todas las políticas. Forma (políticas, réplicas, períodos)."""
    P = np.asarray(politicas).reshape(-1, p.NE); rng = np.random.default_rng(semilla); cual = np.arange(len(P))[:, None]
    s, sal = np.full((len(P), replicas), p.inicio), np.empty((len(P), replicas, periodos))
    for t in range(-calentar, periodos):
        k = p.suceso(replicas, rng); a = P[cual, s]
        if t >= 0:
            sal[:, :, t] = p.costo[s, a, k]
        s = p.sigue[s, a, k]
    return sal


def dqn(p, periodos, R=12, semilla=0, gamma=.95, doble=True, grupo=64, copia=500, tasa=1e-3, epsilon=.1, ancho=64, escala=100.0, cuadrado=False, marcas=()):
    """DQN de la semana 6 para cualquier Problema, con R semillas a la vez. Devuelve la política de cada semilla en cada marca.

    La pérdida es la de Huber. Con `cuadrado` se usa el error al cuadrado, que no reduce el peso de los costos grandes y poco frecuentes.
    """
    import torch
    from q_red import Redes
    rng, r = np.random.default_rng(semilla), np.arange(R); X = torch.tensor(p.entradas, dtype=torch.float32)
    pena = torch.tensor(np.where(p.factible, 0, 1e9), dtype=torch.float32); red = Redes(R, X.shape[1], ancho, p.NA, semilla)
    opt, fija = torch.optim.Adam(red.entrenables, lr=tasa), red.copia(); q = lambda s, w=None: red(X[s], w) + pena[s]
    S, A, C, L = (np.zeros((periodos, R), t) for t in (int, int, float, int)); s = np.full(R, p.inicio); marcas, fotos = set(marcas), {}
    todos = torch.arange(p.NE).expand(R, p.NE); peso = p.factible / p.factible.sum(1, keepdims=True); acum = peso.cumsum(1)
    for t in range(periodos):
        with torch.no_grad():
            a = q(torch.tensor(s)[:, None])[:, 0].argmin(1).numpy()
        a = np.where(rng.random(R) < epsilon, (rng.random(R)[:, None] * (1 - 1e-9) > acum[s]).sum(1), a)
        k = p.suceso(R, rng); S[t], A[t], C[t], L[t] = s, a, p.costo[s, a, k], p.sigue[s, a, k]; s = L[t]
        if t >= 500:
            i = rng.integers(0, t + 1, (grupo, R)); hoy, dec, luego = (torch.tensor(m[i, r].T) for m in (S, A, L))
            with torch.no_grad():
                ql = q(luego, fija); sig = ql.gather(2, q(luego).argmin(2, keepdim=True))[:, :, 0] if doble else ql.min(2).values
                y = torch.tensor(C[i, r].T / escala, dtype=torch.float32) + gamma * sig
            opt.zero_grad(); (torch.nn.functional.mse_loss if cuadrado else torch.nn.functional.smooth_l1_loss)(q(hoy).gather(2, dec[:, :, None])[:, :, 0], y, reduction="none").mean(1).sum().backward(); opt.step()
        if (t + 1) % copia == 0:
            fija = red.copia()
        if t + 1 in marcas:
            with torch.no_grad():
                fotos[t + 1] = q(todos).argmin(2).numpy()
    return fotos


def ppo(p, rondas, R=6, semilla=0, unidades=16, largo=128, epocas=6, grupo=256, corte=.2, gamma=.95, lam=.9, entropia=.003, tasa=1e-3, ancho=64, escala=100.0, marcas=()):
    """PPO de la semana 7 para cualquier Problema, con R semillas a la vez. Devuelve las probabilidades (R, estados, decisiones) en cada marca."""
    import torch
    from q_red import Redes
    rng, f = np.random.default_rng(semilla), torch.arange(R)[:, None]; X = torch.tensor(p.entradas, dtype=torch.float32); pena = torch.tensor(np.where(p.factible, 0, -1e9), dtype=torch.float32)
    actor, critico = Redes(R, X.shape[1], ancho, p.NA, semilla), Redes(R, X.shape[1], ancho, 1, semilla + 1000); opt = torch.optim.Adam(actor.entrenables + critico.entrenables, lr=tasa)
    log_p = lambda s: torch.log_softmax(actor(X[s]) + pena[s], 2); s, M, fotos = np.full((R, unidades), p.inicio), largo * unidades, {}
    todos = torch.arange(p.NE).expand(R, p.NE); plano = lambda m: torch.tensor(np.moveaxis(m, 1, 0).reshape(R, -1).copy())
    for ronda in range(1, rondas + 1):
        S, A, C = np.zeros((largo + 1, R, unidades), int), np.zeros((largo, R, unidades), int), np.zeros((largo, R, unidades), "float32")
        with torch.no_grad():
            acum = log_p(todos).exp().numpy().cumsum(2); v = critico(X[todos])[:, :, 0].numpy()          # hay pocos estados, así que se calculan todos una vez
        filas = np.arange(R)[:, None]
        for t in range(largo):
            c = acum[filas, s]; a = np.minimum((rng.random((R, unidades, 1)) * c[:, :, -1:] >= c).sum(2), p.NA - 1); k = p.suceso((R, unidades), rng)
            S[t], A[t], C[t], s = s, a, p.costo[s, a, k], p.sigue[s, a, k]
        S[largo] = s; v = v[filas, S]; ven, suma = np.zeros_like(C), 0.0
        for t in reversed(range(largo)):
            suma = C[t] / escala + gamma * v[t + 1] - v[t] + gamma * lam * suma; ven[t] = suma
        hoy, dec, g_, meta = plano(S[:-1]), plano(A), plano(ven), plano(ven + v[:-1]); g_ = (g_ - g_.mean(1, keepdim=True)) / (g_.std(1, keepdim=True) + 1e-8)
        with torch.no_grad():
            antes = log_p(hoy).gather(2, dec[:, :, None])[:, :, 0]
        opt.param_groups[0]["lr"] = tasa * (1 - (ronda - 1) / rondas)
        for _ in range(epocas):
            orden = torch.tensor(rng.permuted(np.tile(np.arange(M), (R, 1)), axis=1))
            for j in range(0, M, grupo):
                i = orden[:, j:j + grupo]; h, g = hoy[f, i], g_[f, i]; lp = log_p(h); razon = (lp.gather(2, dec[f, i][:, :, None])[:, :, 0] - antes[f, i]).exp()
                actor_ = torch.maximum(razon * g, razon.clamp(1 - corte, 1 + corte) * g).mean(1); ent = -(lp.exp() * lp.clamp(min=-30)).sum(2).mean(1); critico_ = ((critico(X[h])[:, :, 0] - meta[f, i])**2).mean(1)
                opt.zero_grad(); (actor_ - entropia * ent + critico_).sum().backward(); opt.step()
        if ronda in marcas:
            with torch.no_grad():
                fotos[ronda] = log_p(todos).exp().numpy()
    return fotos


def mejor_decision(p, estados, politica, M=256, periodos=40, gamma=.95, semilla=0):
    """Decisión de menor costo simulado en cada estado. Todas las decisiones de un estado reciben los mismos sucesos."""
    rng = np.random.default_rng(semilla); s = np.repeat(np.asarray(estados)[:, None], p.NA, 1)[:, :, None]; a = np.arange(p.NA)[None, :, None]
    s = np.where(p.factible[estados][:, :, None], s, p.inicio); a = np.where(p.factible[estados][:, :, None], a, politica[p.inicio])
    s, a, total = np.broadcast_to(s, (*s.shape[:2], M)), np.broadcast_to(a, (*s.shape[:2], M)), 0.0
    for t in range(periodos):
        k = p.suceso((len(s), 1, M), rng); total = total + gamma**t * p.costo[s, a, k]; s = p.sigue[s, a, k]; a = politica[s]
    return np.where(p.factible[estados], total.mean(2), np.inf).argmin(1)


def dcl(p, inicial, rondas=3, n=1000, M=256, periodos=40, gamma=.95, semilla=0, epsilon=.1, ancho=64, pasos=2000, grupo=128, tasa=2e-3):
    """DCL de la semana 8 para cualquier Problema. Devuelve las políticas, desde la inicial."""
    import torch
    from q_red import Redes
    rng, P = np.random.default_rng(semilla), [np.asarray(inicial)]; X = torch.tensor(p.entradas, dtype=torch.float32); U = 100
    pena = torch.tensor(np.where(p.factible, 0, -1e9), dtype=torch.float32); acum = (p.factible / p.factible.sum(1, keepdims=True)).cumsum(1)
    for r in range(rondas):
        s, visto = np.full(U, p.inicio), []
        for t in range(100 + 5 * (n // U)):
            a = np.where(rng.random(U) < epsilon, (rng.random(U)[:, None] * (1 - 1e-9) > acum[s]).sum(1), P[-1][s]); s = p.sigue[s, a, p.suceso(U, rng)]
            if t >= 100 and t % 5 == 0:
                visto.append(s)
        visto = np.concatenate(visto); d = torch.tensor(mejor_decision(p, visto, P[-1], M, periodos, gamma, int(rng.integers(1 << 31)))); e = torch.tensor(visto)
        g = torch.Generator().manual_seed(semilla * 100 + r); red = Redes(1, X.shape[1], ancho, p.NA, semilla * 100 + r); opt = torch.optim.Adam(red.entrenables, lr=tasa)
        for j in range(pasos):
            opt.param_groups[0]["lr"] = tasa * (1 - j / pasos); i = torch.randint(len(e), (grupo,), generator=g)
            opt.zero_grad(); torch.nn.functional.cross_entropy(red(X[e[i]][None])[0] + pena[e[i]], d[i]).backward(); opt.step()
        with torch.no_grad():
            P.append((red(X[None])[0] + pena).argmax(1).numpy())
    return P
