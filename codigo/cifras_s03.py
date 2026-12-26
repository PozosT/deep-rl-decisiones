"""Cifras de la semana 3. Escribe cifras_s03.json, que leen las páginas. Necesita PyTorch.

    python cifras_s03.py        cerca de un minuto con cuatro procesadores
"""
import json
import multiprocessing as mp
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
import torch
from unidad_camas import Unidad
from aprendizaje import Simulador, registro, retornos
from red import ESTADOS, crear_red, entrenar, entrenar_con_parada, parametros

torch.set_num_threads(1)
u = Unidad()
V, OPT, Q = u.optimo()
MOD, y = u.modelo(), V.ravel()
R1 = u.reserva(1)
V1 = u.evaluar(R1)[0].ravel()
diario = lambda pi: float(u.evaluar(pi)[1]["costo"])
decidir = lambda v: u._q(np.asarray(v).reshape(11, 11), MOD).argmin(axis=2)
rmse = lambda e, p=None: float(np.sqrt(np.average(np.asarray(e) ** 2, weights=p)))


def visitas_largo_plazo(pi):
    """Fracción de los días que el sistema pasa en cada estado con la política pi."""
    R, T, _, L, _ = MOD
    P = np.array([np.outer(T[o + pi[o, w]], L[w - pi[o, w]]).ravel() for o in range(11) for w in range(11)])
    return np.linalg.matrix_power(P, 4096)[0]


D1 = visitas_largo_plazo(R1)


def lineal(estados, g, pesos=None):
    A = lambda e: np.c_[np.ones(len(e)), np.asarray(e, float)]
    return A(ESTADOS) @ np.linalg.lstsq(A(estados), g, rcond=None)[0]


def exactos(x):
    """La red aprende v* en n estados y se prueba en los demás."""
    n, ancho, semilla = x
    i = np.random.default_rng(semilla).permutation(121)[:n]
    fuera = np.setdiff1d(np.arange(121), i)
    f, _ = entrenar(crear_red(ancho, semilla=semilla), ESTADOS[i], y[i], pasos=2500)
    v = f(ESTADOS); pi = decidir(v)
    l = lineal(ESTADOS[i], y[i])
    return dict(n=n, ancho=ancho, ent=rmse((v - y)[i]), prueba=rmse((v - y)[fuera]), maximo=float(abs(v - y).max()),
                costo=diario(pi), distintos=int((pi != OPT).sum()), lineal=rmse((l - y)[fuera]), costo_lineal=diario(decidir(l)),
                incluye75=bool(82 in i), v75=float(v[82]))


def tasas(x):
    tasa, semilla = x
    i = np.random.default_rng(semilla).permutation(121)[:40]
    _, h = entrenar(crear_red(32, semilla=semilla), ESTADOS[i], y[i], 1000, tasa, 50, lambda f: (rmse(f(ESTADOS[i]) - y[i]),))
    return dict(tasa=tasa, pasos=[a for a, _ in h], error=[b for _, b in h])


def con_retornos(semilla, anos=10):
    """La red aprende v_pi con los retornos observados en un registro y se valida con otro."""
    def datos(s):
        f = registro(Simulador(u, s), R1, (6, 2), 365 * anos)
        return [z[0] for z in f][:-100], np.array(retornos(f, u.gamma))[:-100]
    ent, val = datos(500 + semilla), datos(5000 + semilla)
    k = np.array([o * 11 + w for o, w in ent[0]]); n = np.bincount(k, minlength=121)
    tabla = np.where(n > 0, np.bincount(k, ent[1], minlength=121) / np.maximum(n, 1), ent[1].mean())
    res = lambda v: dict(error=rmse(v - V1, D1), costo=diario(decidir(v)))
    elegida, final, paso, h = entrenar_con_parada(crear_red(32, semilla=semilla), ent, val, extra=lambda v: (rmse(v - V1, D1),))
    # Valores de la red sin parada temprana, su política, y dónde pasa el tiempo la unidad si se usa.
    v = final(ESTADOS); pi = decidir(v)
    caso = dict(v=v.tolist(), politica=pi.tolist(), visitas=n.tolist(), destino=visitas_largo_plazo(pi).tolist())
    return dict(tabla=res(tabla), lineal=res(lineal(*ent)), elegida=res(elegida(ESTADOS)), final=res(v), caso=caso,
                paso=paso, historia=h, desviacion=float(ent[1].std()), visitados=int((n > 0).sum()))


if __name__ == "__main__":
    S = range(10)
    casos = sorted({(40, a, s) for a in (2, 4, 8, 16, 32, 64) for s in S} | {(n, 32, s) for n in (10, 20, 40, 80) for s in S})
    with ProcessPoolExecutor(4, mp_context=mp.get_context("spawn")) as ex:
        e = ex.map(exactos, casos); t = ex.map(tasas, [(a, s) for a in (1e-4, 1e-3, 1e-2, 1e-1, 1.) for s in range(5)])
        r = ex.map(con_retornos, range(20))
        sal = dict(exactos=list(e), tasas=list(t), retornos=list(r))
    sal.update(optimo=diario(OPT), reserva1=diario(R1),
               v_regla=V1.tolist(), parametros={str(a): parametros(crear_red(a)) for a in (2, 4, 8, 16, 32, 64)})
    Path(__file__).with_suffix(".json").write_text(json.dumps(sal))
