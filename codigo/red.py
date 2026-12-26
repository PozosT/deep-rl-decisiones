"""Red neuronal en PyTorch que aproxima una función de valor de la unidad (semana 3)."""
import copy
import numpy as np
import torch
from torch import nn

ESTADOS = np.array([(o, w) for o in range(11) for w in range(11)], dtype=float)


def crear_red(ancho=32, capas=2, semilla=0):
    """Entradas (camas ocupadas, pacientes en espera), capas ocultas con ReLU y una salida."""
    torch.manual_seed(semilla)
    partes, entradas = [], 2
    for _ in range(capas):
        partes += [nn.Linear(entradas, ancho), nn.ReLU()]
        entradas = ancho
    return nn.Sequential(*partes, nn.Linear(entradas, 1))


def parametros(red):
    return sum(p.numel() for p in red.parameters())


def escalar(estados):
    """Lleva las dos entradas al intervalo de -1 a 1."""
    return torch.tensor((np.asarray(estados, dtype=float) - 5) / 5, dtype=torch.float32)


class Aproximador:
    """La red junto con la media y la desviación de las etiquetas, para predecir en unidades de costo."""

    def __init__(self, red, etiquetas):
        self.red, self.media, self.escala = red, float(np.mean(etiquetas)), float(np.std(etiquetas))

    def __call__(self, estados):
        with torch.no_grad():
            return self.red(escalar(estados)).numpy().ravel() * self.escala + self.media


def entrenar(red, estados, etiquetas, pasos=2000, tasa=0.01, cada=0, revisar=None):
    """Minimiza el error cuadrático medio con Adam y todos los datos en cada paso.

    Si se da `revisar`, cada `cada` pasos se llama con el aproximador y se guarda lo que devuelve.
    """
    f = Aproximador(red, etiquetas)
    x = escalar(estados)
    y = torch.tensor((np.asarray(etiquetas) - f.media) / f.escala, dtype=torch.float32)[:, None]
    optimizador = torch.optim.Adam(red.parameters(), lr=tasa)
    historia = []
    for paso in range(pasos + 1):
        if revisar and paso % cada == 0:
            historia.append((paso, *revisar(f)))
        optimizador.zero_grad()
        perdida = ((red(x) - y) ** 2).mean()
        perdida.backward()
        optimizador.step()
    return f, historia


def entrenar_con_parada(red, datos, validacion, pasos=1500, tasa=0.005, cada=25, extra=None):
    """Igual que `entrenar`, pero conserva la red que tuvo el menor error de validación.

    Los retornos de un mismo estado se resumen en su promedio y su número de visitas. El gradiente es el
    mismo que con todas las filas, y el entrenamiento es mucho más rápido.
    """
    def resumir(estados, G, media, escala):
        k = np.array([o * 11 + w for o, w in estados]); n = np.bincount(k, minlength=121)
        return k, n / n.sum(), np.bincount(k, (G - media) / escala, minlength=121) / np.maximum(n, 1)
    (se, Ge), (sv, Gv) = datos, validacion
    f = Aproximador(red, Ge)
    ke, pe, me = resumir(se, Ge, f.media, f.escala)
    kv = np.array([o * 11 + w for o, w in sv])
    x, y, p = escalar(ESTADOS), torch.tensor(me, dtype=torch.float32)[:, None], torch.tensor(pe, dtype=torch.float32)[:, None]
    optimizador = torch.optim.Adam(red.parameters(), lr=tasa)
    historia, mejor, guardada = [], np.inf, None
    for paso in range(pasos + 1):
        if paso % cada == 0:
            v = f(ESTADOS)
            error_e, error_v = (float(np.sqrt(np.mean((v[k] - G) ** 2))) for k, G in ((ke, Ge), (kv, Gv)))
            historia.append((paso, error_e, error_v, *(extra(v) if extra else ())))
            if error_v < mejor:
                mejor, guardada, cual = error_v, copy.deepcopy(red), paso
        optimizador.zero_grad()
        (p * (red(x) - y) ** 2).sum().backward()
        optimizador.step()
    elegida = Aproximador(guardada, Ge)
    return elegida, f, cual, historia
