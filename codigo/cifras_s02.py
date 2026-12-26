"""Cifras de la semana 2. Escribe cifras_s02.json, que leen las páginas.

    python cifras_s02.py              todo, cerca de tres minutos con cuatro procesadores
    python cifras_s02.py evaluacion   solo una parte (q, evaluacion o modelo)
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from unidad_camas import Unidad
from aprendizaje import Simulador, registro, monte_carlo, td0, q_learning, politica, estimar_unidad

u = Unidad()
V, OPT, Q = u.optimo()
R1 = u.reserva(1)
MARCAS = [365, 1000, 3650, 10_000, 30_000, 100_000, 300_000, 1_000_000]
CASOS = {"base": {}, "eps02": {"epsilon": .02}, "eps30": {"epsilon": .3}, "azar": {"epsilon": 1.},
         "paso1": {"exponente": 1.}, "fijo": {"alfa": .1}}
diario = lambda pi: float(u.evaluar(pi)[1]["costo"])


def entrenar(x):
    caso, semilla = x
    q, n, f = q_learning(Simulador(u, semilla), MARCAS[-1], marcas=MARCAS, **CASOS[caso])
    r = dict(costo=[diario(f[m][0]) for m in MARCAS], pagado=[f[m][1] for m in MARCAS],
             distintos=[int((f[m][0] != OPT).sum()) for m in MARCAS], q75=q[7][5])
    if caso == "base":
        r["politica"] = f[MARCAS[-1]][0].tolist()
        r["visitas"] = [[sum(n[o][w]) for w in range(11)] for o in range(11)]
        r["n75"] = n[7][5]
    return r


def evaluar(x):
    """Monte Carlo y TD(0) con el mismo registro, para el estado (7, 5) y «dejar una cama libre».

    TD(0) se corre con dos valores iniciales, cero y el costo medio observado dividido entre 1 - gamma.
    """
    dias, semilla = x
    f = registro(Simulador(u, 500 + semilla), R1, (6, 2), dias)
    G = monte_carlo(f, (7, 5), u.gamma)
    paso, inicio = (lambda k: k ** -.6), float(np.mean([c for _, _, c, _ in f])) / (1 - u.gamma)
    return dict(mc=float(G.mean()), td=float(td0(f, u, paso, inicio)[0][7, 5]),
                td_cero=float(td0(f, u, paso)[0][7, 5]), visitas=len(G), desviacion=float(G.std()))


def con_modelo(x):
    dias, semilla = x
    return diario(estimar_unidad(u, Simulador(u, 900 + semilla), R1, dias).optimo()[1])


DIAS = {"evaluacion": [3650, 36_500], "modelo": [30, 90, 365]}


def por_dias(ex, funcion, parte):
    r = list(ex.map(funcion, [(d, s) for d in DIAS[parte] for s in range(20)]))
    return {str(d): r[20 * i:20 * i + 20] for i, d in enumerate(DIAS[parte])}


if __name__ == "__main__":
    archivo, partes = Path(__file__).with_suffix(".json"), sys.argv[1:] or ["q", "evaluacion", "modelo"]
    sal = json.loads(archivo.read_text()) if archivo.exists() else {}
    sal.update(marcas=MARCAS, optimo=diario(OPT), reserva1=diario(R1), sin_reserva=diario(u.reserva(0)),
               miope=diario(u.miope()), v75_r1=float(u.evaluar(R1)[0][7, 5]))
    with ProcessPoolExecutor() as ex:
        if "q" in partes:
            q = list(ex.map(entrenar, [(c, s) for c in CASOS for s in range(10)]))
            sal["q"] = {c: q[10 * i:10 * i + 10] for i, c in enumerate(CASOS)}
        if "evaluacion" in partes:
            sal["evaluacion"] = por_dias(ex, evaluar, "evaluacion")
        if "modelo" in partes:
            sal["modelo"] = por_dias(ex, con_modelo, "modelo")
    archivo.write_text(json.dumps(sal))
