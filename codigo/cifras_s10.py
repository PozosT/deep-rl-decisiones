"""Cifras de la semana 10. Escribe cifras_s10.json, que leen las páginas. Solo los entrenamientos necesitan PyTorch.

    python cifras_s10.py        unos siete minutos con cuatro procesadores
"""
import json
import multiprocessing as mp
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from comparar import cvar, intervalo, media_intercuartilica, remuestreo
from mantenimiento import I, W, estados, falla_sin_medir, linea, por_desgaste, por_suma
from problema import dcl, dqn, frecuencia, optima, promedio, simular, valores
from reposicion import bodega, nivel

SEMILLAS, PERIODOS = 12, 60_000
r3 = lambda x: np.round(x, 4).tolist()


def bodega_exacta():
    sal = dict(demora=[])
    for L in (1, 2, 3, 4):
        p, E = bodega(L); g, pi, _ = optima(p); casos = range(5 * L + 5, 5 * L + 13)
        b = min((promedio(p, nivel(E, S)), S) for S in casos); c = min((promedio(p, nivel(E, S, k)), S, k) for S in casos for k in range(4, 9))
        sal["demora"].append([L, p.NE, g, *b, *c])
        if L == 2:
            sal.update(optima=pi.tolist(), frecuencia=r3(frecuencia(p, pi)), q=r3(valores(p, pi)), niveles=[[S, *(promedio(p, nivel(E, S, k)) for k in (4, 5, 6, 7, 8, 12))] for S in range(14, 25)], constante=[[k, promedio(p, np.full(p.NE, k))] for k in (3, 4, 5)])
            reglas = [nivel(E, 19), nivel(E, 19, 6), pi]
            C = simular(p, reglas, 52, 4000, 7); ano = C.mean(2); sal["ano"] = dict(cvar=[float(cvar(x)) for x in ano], dif=[float(x) for x in intervalo(ano[1] - ano[0])], dif_sd=float((ano[1] - ano[0]).std(ddof=1)), gana=float((ano[1] < ano[0]).mean()))
    tasas = (4.0, 4.4, 4.7, 5.0, 5.3, 5.6, 6.0); sal["tasa"], pesos = [], np.exp(-.5 * ((np.array(tasas[1:6]) - 5) / (5 / 52)**.5)**2)
    pares, tabla = [(S, k) for S in range(17, 23) for k in range(5, 9)], []
    for m in tasas:
        p, E = bodega(media=m); f = [promedio(p, nivel(E, S, k)) for S, k in pares]; tabla.append(f); j = int(np.argmin(f))
        sal["tasa"].append([m, optima(p)[0], promedio(p, nivel(E, 19)), f[pares.index((19, 6))], f[j], *pares[j]])
    medio = np.average(np.array(tabla)[1:6], axis=0, weights=pesos); sal["con_tasa_incierta"] = [[*pares[j], float(medio[j])] for j in medio.argsort()[:5]] + [[19, 6, float(medio[pares.index((19, 6))])]]
    sal["alquiler"] = []
    for a in (4, 6, 9, 14, 19):
        p, E = bodega(alquilar=a); sal["alquiler"].append([a, optima(p)[0], promedio(p, nivel(E, 19, 6)), *min((promedio(p, nivel(E, S, k)), S, k) for S, k in pares)])
    return sal


def linea_exacta():
    p = linea(); g, pi, _ = optima(p); sal = dict(optimo=g, optima=pi.tolist(), frecuencia=r3(frecuencia(p, pi)), q=r3(np.where(p.factible, valores(p, pi), 1e6)))
    sal["desgaste"] = [[k, *(promedio(p, por_desgaste(k, m)) for m in (1, 2, 3, 4))] for k in range(1, 6)]; sal["suma"] = [[k, *(promedio(p, por_suma(k, m)) for m in (1, 2, 3, 4))] for k in range(1, 7)]
    F, f = frecuencia(p, por_suma(3, 2)), frecuencia(p, por_desgaste(2, 2)); acc = lambda F, pi: [float(F[(pi == 2) & (W < 5)].sum()), float(F[W == 5].sum()), float(F[pi == 1].sum())]
    sal["acciones"] = [acc(f, por_desgaste(2, 2)), acc(F, por_suma(3, 2))]
    C = simular(p, [por_desgaste(2, 2), por_suma(3, 2)], 90, 4000, 9).mean(2); sal["mes"] = dict(cvar=[float(cvar(x)) for x in C], dif=[float(x) for x in intervalo(C[1] - C[0])], dif_sd=float((C[1] - C[0]).std(ddof=1)), gana=float((C[1] < C[0]).mean()))
    sal["reparar"] = [[c, *(lambda q: (optima(q)[0], promedio(q, por_suma(3, 2)), promedio(q, por_desgaste(2, 2)), *min((promedio(q, por_suma(k, m)), k, m) for k in range(1, 7) for m in range(1, 5))))(linea(reparar=c))] for c in (15, 30, 60, 90, 120)]
    sal["falla_x"] = [[x, *(lambda q: (optima(q)[0], promedio(q, por_suma(3, 2)), promedio(q, por_desgaste(2, 2))))(linea(falla=tuple(x * np.array((0, .05, .12, .25, .45)))))] for x in (.5, .75, 1, 1.5, 2)]
    h = falla_sin_medir(); s = linea(falla=h, desgaste=1.0); Ws, Is = estados(12)
    cal = lambda k, c, m: np.where((Ws == 12) | (Ws >= 1) & (Ws + c * Is >= k), 2, np.where(Is <= m, 1, 0))
    sal["sin_medir"] = dict(falla=h, optimo=optima(s)[0], calendario=min((promedio(s, cal(k, 0, m)), k, m) for k in range(1, 12) for m in range(1, 5)), mixta=min((promedio(s, cal(k, c, m)), k, c, m) for k in range(2, 14) for c in (1, 2, 3) for m in range(1, 5)))
    return sal


def entrenar(caso):
    import torch
    torch.set_num_threads(1); cual, metodo, s = caso
    p, E = bodega() if cual == "bodega" else (linea(), None)
    if metodo == "dqn":
        marcas = list(range(2000, PERIODOS + 1, 2000)); f = dqn(p, PERIODOS, R=4, semilla=s, marcas=marcas); P = np.array([f[k] for k in marcas])
        sim = simular(p, P[-10:].reshape(40, -1), 2000, 1, 99).mean((1, 2)).reshape(10, 4); sel = P[-10:][sim.argmin(0), np.arange(4)]
        return caso, dict(costo=[[promedio(p, x) for x in y] for y in P], escogida=[promedio(p, x) for x in sel], politicas=sel.tolist())
    inicial = (nivel(E, 19) if metodo == "dcl" else np.full(p.NE, 5)) if E is not None else por_desgaste(2 if metodo == "dcl" else 5, 2)
    P = dcl(p, inicial, semilla=s); return caso, dict(costo=[promedio(p, x) for x in P], politica=P[-1].tolist())


if __name__ == "__main__":
    casos = [(c, "dqn", s) for c in ("bodega", "linea") for s in (0, 1, 2)] + [(c, m, s) for c in ("bodega", "linea") for m in ("dcl", "dcl_simple") for s in range(SEMILLAS)]
    with ProcessPoolExecutor(4, mp_context=mp.get_context("spawn")) as ex:
        hechos = list(ex.map(entrenar, casos))
    sal = dict(bodega=bodega_exacta(), linea=linea_exacta(), marcas=list(range(2000, PERIODOS + 1, 2000)))
    for c in ("bodega", "linea"):
        D = [r for (a, m, _), r in hechos if a == c and m == "dqn"]; esc = sum((x["escogida"] for x in D), [])
        sal[c]["dqn"] = dict(costo=r3(np.concatenate([x["costo"] for x in D], 1)), escogida=esc, politicas=sum((x["politicas"] for x in D), []), iqm=float(media_intercuartilica(esc)), intervalo=remuestreo(esc, media_intercuartilica))
        for m in ("dcl", "dcl_simple"):
            R = [r for (a, b, _), r in hechos if a == c and b == m]; fin = [x["costo"][-1] for x in R]
            sal[c][m] = dict(costo=r3([x["costo"] for x in R]), politica=R[0]["politica"], iqm=float(media_intercuartilica(fin)), intervalo=remuestreo(fin, media_intercuartilica))
    Path(__file__).with_suffix(".json").write_text(json.dumps(sal))
