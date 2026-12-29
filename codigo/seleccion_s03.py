"""Selección de la red de la semana 3. Escribe seleccion_s03.json. Necesita PyTorch.

    python seleccion_s03.py        cerca de dos minutos con cuatro procesadores

Compara capas, neuronas, activación oculta y activación de salida. Entrena muchas redes al mismo tiempo, con un tensor (redes, entradas, salidas) por capa.
"""
import json
import multiprocessing as mp
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
import torch
from aprendizaje import Simulador, registro
from cifras_s03 import D1, MOD, R1, decidir, diario, rmse, u, y
from red import ESTADOS, escalar

torch.set_num_threads(1)
F = torch.nn.functional
ACT = dict(relu=torch.relu, tanh=torch.tanh, sigmoide=torch.sigmoid, gelu=F.gelu, ninguna=lambda z: z)
TASAS, S = (1e-3, 3e-3, 1e-2, 3e-2), 10


def crear(R, tam, semilla):
    """Parámetros iniciales de R redes con las capas `tam`, sacados como lo hace PyTorch."""
    g = torch.Generator().manual_seed(semilla)
    return [((torch.rand(R, *f, generator=g) * 2 - 1) / e**.5).requires_grad_() for e, s in zip(tam, tam[1:]) for f in ((e, s), (1, s))]


def salida(p, x, act):
    for i in range(0, len(p), 2):
        x = torch.baddbmm(p[i + 1], x, p[i])
        x = act(x) if i < len(p) - 2 else x
    return x[:, :, 0]


def adam(p, perdida, tasa, pasos, cada, revisar):
    """Adam con una tasa por red. `tasa` tiene forma (R, 1, 1)."""
    m, v = [torch.zeros_like(a) for a in p], [torch.zeros_like(a) for a in p]
    for k in range(pasos + 1):
        if k % cada == 0:
            with torch.no_grad():
                revisar(k)
        g = torch.autograd.grad(perdida().sum(), p)
        with torch.no_grad():
            for a, b, m_, v_ in zip(p, g, m, v):
                m_.mul_(.9).add_(b, alpha=.1); v_.mul_(.999).addcmul_(b, b, value=.001)
                a -= tasa * (m_ / (1 - .9**(k + 1))) / ((v_ / (1 - .999**(k + 1))).sqrt() + 1e-8)


def valor(x, pasos=2000, cada=50):
    """La red aprende v* en 40 estados, escoge el paso con otros 20 y se prueba en los 61 restantes. Diez semillas por cuatro tasas."""
    capas, ancho, act = x
    orden = np.array([np.random.default_rng(s).permutation(121) for s in range(S)] * len(TASAS)); r = np.arange(len(orden))[:, None]
    e, va, pr = orden[:, :40], orden[:, 40:60], orden[:, 60:]
    med, de = y[e].mean(1, keepdims=True), y[e].std(1, keepdims=True)
    X = escalar(ESTADOS); xe, ye = X[e], torch.tensor((y[e] - med) / de, dtype=torch.float32)
    p = crear(S, [2] + [ancho] * capas + [1], 7); p = [a.detach().repeat(len(TASAS), 1, 1).requires_grad_() for a in p]
    tasa = torch.tensor(np.repeat(TASAS, S), dtype=torch.float32)[:, None, None]
    mejor, v, paso = np.full(len(orden), np.inf), np.zeros((len(orden), 121)), np.zeros(len(orden), int)
    ecm = lambda f, i: np.sqrt(((f[r, i] - y[i])**2).mean(1))

    def revisar(k):
        f = salida(p, X.expand(len(orden), 121, 2), ACT[act]).numpy() * de + med
        z = ecm(f, va); b = z < mejor
        mejor[b], v[b], paso[b] = z[b], f[b], k
    adam(p, lambda: ((salida(p, xe, ACT[act]) - ye)**2).mean(1), tasa, pasos, cada, revisar)
    forma = lambda a: np.asarray(a, float).reshape(len(TASAS), S).round(4).tolist()
    return dict(capas=capas, ancho=ancho, act=act, parametros=sum(a[0].numel() for a in p), val=forma(mejor), prueba=forma(ecm(v, pr)), ent=forma(ecm(v, e)),
                maximo=forma(abs(v - y).max(1)), paso=forma(paso), costo=forma([diario(decidir(f)) for f in v]))


def probabilidad(x, dias=365, pasos=1500, cada=25, R=40):
    """Probabilidad de remitir al menos una urgencia, con un año de datos de sí o no y la regla de una cama libre. Cuarenta registros."""
    act, perdida = x
    real = MOD[2][(np.indices((11, 11))[0] + R1).ravel()]

    def datos(k):
        i = np.array([z[0][0] * 11 + z[0][1] for z in registro(Simulador(u, k), R1, (6, 2), dias)])
        return i, np.random.default_rng(k).random(len(i)) < real[i]
    X, sale = escalar(ESTADOS), (torch.sigmoid if act == "sigmoide" else lambda z: z)
    (ie, ye), (iv, yv) = (map(np.array, zip(*[datos(b + k) for k in range(R)])) for b in (100, 9000))
    ye, yv = torch.tensor(ye, dtype=torch.float32), torch.tensor(yv, dtype=torch.float32)
    p = crear(R, [2, 32, 32, 1], 7)
    L = (lambda z, t: F.binary_cross_entropy_with_logits(z, t, reduction="none").mean(1)) if perdida == "entropia" else (lambda z, t: ((sale(z) - t)**2).mean(1))
    mejor, q = np.full(R, np.inf), np.zeros((R, 121))

    def revisar(k):
        z = salida(p, X.expand(R, 121, 2), torch.relu); l = L(z.gather(1, torch.tensor(iv)), yv).numpy(); b = l < mejor
        mejor[b], q[b] = l[b], sale(z).numpy()[b]
    adam(p, lambda: L(salida(p, X[ie], torch.relu), ye), torch.full((R, 1, 1), 3e-3), pasos, cada, revisar)
    return dict(act=act, perdida=perdida, error=[rmse(a - real, D1) for a in q], negativos=(q < 0).sum(1).tolist(), minimo=q.min(1).round(4).tolist(), maximo=q.max(1).round(4).tolist(),
                q0=q[0].round(4).tolist(), real=real.round(4).tolist())


if __name__ == "__main__":
    t = time.time()
    casos = [(c, a, "relu") for c in (4, 3, 2, 1) for a in (32, 8)] + [(1, 128, "relu"), (2, 128, "relu")] + [(c, 32, k) for c in (4, 2) for k in ("tanh", "sigmoide", "gelu", "ninguna")]
    with ProcessPoolExecutor(4, mp_context=mp.get_context("spawn")) as ex:
        pr = ex.map(probabilidad, [("ninguna", "cuadratica"), ("sigmoide", "cuadratica"), ("sigmoide", "entropia")])
        R = list(ex.map(valor, casos)); pr = list(pr)
    Path(__file__).with_suffix(".json").write_text(json.dumps(dict(tasas=TASAS, valor=R, probabilidad=pr)))
    print("segundos", round(time.time() - t))
    for r in R:
        v, k = np.median(r["val"], 1), np.argmin(np.median(r["val"], 1))
        print(r["capas"], r["ancho"], r["act"], r["parametros"], "tasa", TASAS[k], "val", v.round(2), "prueba", np.round(np.median(r["prueba"][k]), 2), "peor", np.round(max(r["prueba"][k]), 2), "costo", np.round(np.median(r["costo"][k]), 3), np.round(max(r["costo"][k]), 3), "max", np.round(np.median(r["maximo"][k]), 1))
    for r in pr:
        print(r["act"], r["perdida"], "error", np.round(np.median(r["error"]), 4), "registros con negativos", sum(n > 0 for n in r["negativos"]), "mediana de negativos", np.median(r["negativos"]), "min", np.median(r["minimo"]).round(3), min(r["minimo"]), "max", np.median(r["maximo"]).round(3), max(r["maximo"]))
