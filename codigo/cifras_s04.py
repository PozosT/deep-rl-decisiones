"""Cifras de la semana 4. Escribe cifras_s04.json, que leen las páginas. Necesita PyTorch.

    python cifras_s04.py        cerca de cinco minutos con cuatro procesadores
"""
import json
import multiprocessing as mp
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
import torch
from unidad_camas import Unidad
from aprendizaje import Simulador, q_learning
from comparar import simular
from q_red import DESPUES, FACTIBLE, O, W, evaluar_red, q_learning_red, un_dia

torch.set_num_threads(1)
u = Unidad()
V, OPT, Q = u.optimo()
R1 = u.reserva(1)
V1 = u.evaluar(R1)[0].ravel()
diario = lambda pi: float(u.evaluar(np.asarray(pi).reshape(11, 11))[1]["costo"])
X = (O + W).astype(float)                    # pacientes hospitalizados y en espera
S = 20                                       # semillas
DIAS, CADA = 60_000, 1_000
VARIANTES = dict(sin=dict(), corta=dict(memoria=500), memoria=dict(memoria=DIAS), copia=dict(memoria=DIAS, copia=500),
                 posdecision=dict(memoria=DIAS, posdecision=True))


def cadena(pi):
    """Matriz de transición, costo esperado y fracción de los días en cada estado con la política pi."""
    R, T, _, L, C = u.modelo()
    y, z = O + pi.ravel(), W - pi.ravel()
    P = np.array([np.outer(T[a], L[b]).ravel() for a, b in zip(y, z)])
    return P, R[y] + C[z], np.linalg.matrix_power(P, 4096)[0]


P1, C1, D1 = cadena(R1)


def corrida(nombre):
    marcas = range(CADA, DIAS + 1, CADA)
    fotos = q_learning_red(DIAS, R=S, marcas=marcas, **VARIANTES[nombre])
    q = np.array([fotos[t] for t in marcas])                       # (marcas, semillas, 121, 11)
    pi = q.argmin(3)
    costo = np.array([[diario(p) for p in fila] for fila in pi])
    # Red que se usa: la última, o la mejor de las 20 últimas según diez años simulados de cada una
    ult = pi[-20:]
    sim = simular(ult.reshape(-1, 121), 1, 99, dias=3650).mean((1, 2)).reshape(20, S)      # las mismas llegadas para todas
    cual = sim.argmin(0), np.arange(S)
    escogida = costo[-20:][cual]
    distintas = simular(ult.reshape(-1, 121), 1, 99, dias=3650, comunes=False).mean((1, 2)).reshape(20, S)      # para la semana 5
    distintas = costo[-20:][distintas.argmin(0), np.arange(S)]
    return nombre, dict(marcas=list(marcas), costo=costo.round(4).tolist(), v75=q[:, :, 82].min(2).round(2).tolist(), escogida=escogida.tolist(), escogida_distintas=distintas.tolist(),
                        simulado=sim[cual].round(4).tolist(), politicas=ult[cual].tolist(),
                        politica=pi[-1, 0].tolist(), q75=q[-1, :, 82, :4].round(2).tolist(), a75=pi[:, :, 82].tolist())


def tabla(semilla):
    _, _, fotos = q_learning(Simulador(u, semilla), 100_000, marcas=(20_000, 60_000, 100_000))
    return {str(t): diario(pi) for t, (pi, _) in fotos.items()}


def tabla_posdecision(semilla, exponente=.6):
    """Q-learning tabular con una casilla por pareja (o + a, w - a)."""
    rng = np.random.default_rng(semilla)
    q, n, sale = np.zeros(121), np.zeros(121), {}
    D, m = DESPUES.numpy(), FACTIBLE.sum(1)
    o, w = np.array([6]), np.array([2])
    for t in range(60_000):
        k = o[0] * 11 + w[0]
        a = int(rng.random() * m[k]) if rng.random() < .1 else int(q[D[k, :m[k]]].argmin())
        c, o, w = un_dia(o, w, np.array([a]), rng)
        k2, j = o[0] * 11 + w[0], D[k, a]
        n[j] += 1
        q[j] += n[j]**-exponente * (c[0] + u.gamma * q[D[k2, :m[k2]]].min() - q[j])
        if t + 1 in (20_000, 60_000):
            sale[str(t + 1)] = diario(np.where(FACTIBLE, q[D], np.inf).argmin(1))
    return sale


def evaluacion(nombre):
    pocos = (X <= 6) / (X <= 6).sum()
    op = dict(operacion=dict(pesos=D1), pocos=dict(pesos=pocos), pocos_sin=dict(pesos=pocos, sesgos=False),
              pocos_sin_copia=dict(pesos=pocos, sesgos=False, copia=500), operacion_sin=dict(pesos=D1, sesgos=False))[nombre]
    h = evaluar_red(P1, C1, pasos=20_000, R=S, cada=1000, **op)
    return nombre, dict(pasos=[t for t, _, _ in h], v75=[v[:, 82].tolist() for _, v, _ in h], v21=[v[:, 23].tolist() for _, v, _ in h],
                        perdida=[p.tolist() for _, _, p in h], valores=np.median(h[-1][1], 0).tolist())


def un_parametro():
    """v(s) = theta x con la regla de una cama: tendencia, límite y dos corridas."""
    avance = u.gamma * P1 @ X - X
    res = dict(manana={str(int(x)): float((P1 @ X)[x * 11]) for x in range(1, 11)})
    for nombre, d in (("operacion", D1), ("pocos", (X <= 6) / (X <= 6).sum())):
        A, b = float(d @ (X * avance)), float(d @ (X * C1))
        res[nombre] = dict(A=A, b=b, limite=-b / A, montecarlo=float(d @ (X * V1) / (d @ X**2)))
    Aop, Apo = res["operacion"]["A"], res["pocos"]["A"]
    res["fraccion"] = Apo / (Apo - Aop)
    return res


if __name__ == "__main__":
    with ProcessPoolExecutor(4, mp_context=mp.get_context("spawn")) as ex:
        c = ex.map(corrida, VARIANTES)
        e = ex.map(evaluacion, ("operacion", "pocos", "pocos_sin", "pocos_sin_copia", "operacion_sin"))
        t = ex.map(tabla, range(S)); p = ex.map(tabla_posdecision, range(S))
        sal = dict(corridas=dict(c), evaluacion=dict(e), tabla=list(t), tabla_posdecision=list(p))
    sal.update(optimo=diario(OPT), reserva1=diario(R1), parametro=un_parametro(), v_regla=V1.tolist(), frecuencia=D1.tolist())
    Path(__file__).with_suffix(".json").write_text(json.dumps(sal))
