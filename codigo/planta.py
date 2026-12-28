"""Programación de una planta de empaques a la que llegan órdenes todo el tiempo (semana 12).

Cada orden pasa por varias máquinas en un orden fijo. Cuando una máquina queda libre se escoge cuál de las órdenes que la esperan
sigue. Se paga el peso de la orden por cada hora de atraso. Todo se simula para muchas plantas a la vez.
"""
import numpy as np

MAQUINAS = ("Impresión", "Barnizado", "Laminado", "Troquelado", "Pegado")
TIPOS = (("Caja sencilla", (0, 3, 4), .35), ("Caja barnizada", (0, 1, 3, 4), .25), ("Estuche laminado", (0, 2, 3, 4), .20), ("Etiqueta", (0, 1, 3), .10), ("Exhibidor", (2, 3, 4), .10))
HORAS = np.array([1.9, 3.9, 4.5, 1.7, 1.9])               # horas medias de una orden de tamaño 1 en cada máquina
LLEGADAS, HOLGURA = .52, (1.5, 4.0)                       # órdenes por hora, y plazo como múltiplo de las horas de trabajo de la orden
PESOS, P_PESOS = np.array([1.0, 2.0, 4.0]), (.5, .3, .2)
NADA = 1e9


class Ordenes:
    """N órdenes para cada una de B plantas. `maq` y `hor` tienen la máquina y las horas de cada paso, y -1 y 0 si ya no hay más."""

    def __init__(self, llega, maq, hor, vence, peso, M):
        self.llega, self.maq, self.hor, self.vence, self.peso, self.M = llega, maq, hor, vence, peso, M; self.B, self.N, self.K = maq.shape
        self.pasos = (maq >= 0).sum(2); self.resta = np.concatenate([np.cumsum(hor[:, :, ::-1], 2)[:, :, ::-1], np.zeros((self.B, self.N, 1))], 2)      # horas que faltan desde cada paso

    def una(self, b):
        """Las órdenes de la planta b, como un grupo de una sola planta."""
        return Ordenes(*(getattr(self, k)[b:b + 1].copy() for k in ("llega", "maq", "hor", "vence", "peso")), self.M)


def ordenes(B, N, semilla, llegadas=LLEGADAS, holgura=HOLGURA, tipos=TIPOS, horas=HORAS):
    rng = np.random.default_rng(semilla); K = max(len(r) for _, r, _ in tipos); rutas = np.array([[*r, *[-1] * (K - len(r))] for _, r, _ in tipos])
    maq = rutas[rng.choice(len(tipos), (B, N), p=[x[2] for x in tipos])]; tam = rng.uniform(.4, 1.6, (B, N, 1)); hor = np.where(maq >= 0, np.round(tam * np.asarray(horas)[maq] * rng.uniform(.7, 1.3, maq.shape), 1), 0)
    llega = np.cumsum(rng.exponential(1 / llegadas, (B, N)), 1); peso = PESOS[rng.choice(3, (B, N), p=P_PESOS)]
    return Ordenes(llega, maq, hor, llega + rng.uniform(*holgura, (B, N)) * hor.sum(2), peso, len(horas))


class Planta:
    """Simula B plantas de decisión en decisión. En cada una hay una máquina libre, `m`, y al menos una orden que la espera."""

    def __init__(self, o):
        self.o, self.t = o, np.zeros(o.B); self.paso = np.zeros((o.B, o.N), int); self.listo = o.llega.copy(); self.libre = np.zeros((o.B, o.M)); self.fin = np.full((o.B, o.N), NADA)
        self.b = np.arange(o.B); self.m = np.zeros(o.B, int); self.vivas = np.ones(o.B, bool); self.costo = np.zeros(o.B); self.dt = np.zeros(o.B); self._avanzar()

    def maquina(self, k=0):
        """Máquina del paso actual de cada orden, o del paso k después. Vale -1 si no hay."""
        i = np.minimum(self.paso + k, self.o.K - 1); return np.where(self.paso + k < self.o.pasos, np.take_along_axis(self.o.maq, i[:, :, None], 2)[:, :, 0], -1)

    def horas(self, k=0):
        i = np.minimum(self.paso + k, self.o.K - 1); return np.where(self.paso + k < self.o.pasos, np.take_along_axis(self.o.hor, i[:, :, None], 2)[:, :, 0], 0.0)

    def resta(self):
        return np.take_along_axis(self.o.resta, self.paso[:, :, None], 2)[:, :, 0]

    def esperan(self):
        """Órdenes que esperan la máquina que está libre."""
        return (self.listo <= self.t[:, None] + 1e-9) & (self.maquina() == self.m[:, None]) & self.vivas[:, None]

    def _avanzar(self):
        """Mueve el reloj hasta que haya una decisión y suma el costo de las órdenes atrasadas en ese tiempo."""
        self.costo = np.zeros(self.o.B); inicio = self.t.copy(); falta = self.vivas.copy()
        while falta.any():
            maq = self.maquina(); espera = (self.listo <= self.t[:, None] + 1e-9) & (maq >= 0); cola = np.zeros((self.o.B, self.o.M), bool); i, j = np.nonzero(espera); cola[i, maq[i, j]] = True
            hay = cola & (self.libre <= self.t[:, None] + 1e-9); con = hay.any(1); self.m = np.where(falta & con, hay.argmax(1), self.m); falta &= ~con
            if not falta.any():
                break
            sig = np.where((self.listo > self.t[:, None] + 1e-9) & (maq >= 0), self.listo, np.inf).min(1); sig = np.minimum(sig, np.where(self.libre > self.t[:, None] + 1e-9, self.libre, np.inf).min(1)); acaba = falta & np.isinf(sig)
            ult = np.where(acaba, np.where(self.fin < NADA, self.fin, 0).max(1), np.where(falta, sig, self.t)); ult = np.maximum(ult, self.t)
            self.costo += (self.o.peso * np.clip(np.minimum(self.fin, ult[:, None]) - np.maximum(self.o.vence, self.t[:, None]), 0, None)).sum(1); self.t = ult; self.vivas &= ~acaba; falta &= ~acaba
        self.dt = self.t - inicio

    def decidir(self, j):
        """La máquina libre comienza la orden j[b] en cada planta. Deja en `costo` y `dt` lo que pasa hasta la próxima decisión."""
        b = self.b[self.vivas]; j = np.asarray(j)[b]; f = self.t[b] + self.horas()[b, j]; self.libre[b, self.m[b]] = f; self.listo[b, j] = f; self.paso[b, j] += 1
        ult = self.paso[b, j] == self.o.pasos[b, j]; self.fin[b[ult], j[ult]] = f[ult]; self._avanzar()


# ---------- Reglas. Cada una da un puntaje a las órdenes que esperan, y sigue la de menor puntaje ----------
llegada = lambda p: p.listo                                                         # la que llegó primero a la máquina
corta = lambda p: p.horas()                                                         # la de menos horas en esta máquina
vence = lambda p: p.o.vence                                                         # la que vence primero
corta_peso = lambda p: p.horas() / p.o.peso                                         # menos horas por unidad de peso
urgencia = lambda k: lambda p: -p.o.peso / np.maximum(p.horas(), .1) * np.exp(-np.maximum(p.o.vence - p.t[:, None] - p.resta(), 0) / (k * 2.4))      # ATC con holgura en múltiplos de la hora media


def cola_siguiente(p):
    """Horas de trabajo que ya esperan en la próxima máquina de cada orden, más lo que le falta a la que está en proceso. Cero si la orden termina aquí."""
    maq, h = p.maquina(), np.where(p.listo <= p.t[:, None] + 1e-9, p.horas(), 0); C = np.stack([np.where(maq == m, h, 0).sum(1) for m in range(p.o.M)], 1) + np.maximum(p.libre - p.t[:, None], 0); s = p.maquina(1)
    return np.where(s >= 0, np.take_along_axis(C, np.maximum(s, 0), 1), 0)


urgencia_cola = lambda k, c: lambda p: urgencia(k)(p) * np.exp(-c * cola_siguiente(p) / 10)          # la urgencia baja si la próxima máquina tiene mucho trabajo


def simular(o, regla):
    """Atraso ponderado de cada orden, con forma (plantas, órdenes)."""
    p = Planta(o)
    while p.vivas.any():
        p.decidir(np.where(p.esperan(), regla(p), np.inf).argmin(1))
    return o.peso * np.maximum(p.fin - o.vence, 0)
