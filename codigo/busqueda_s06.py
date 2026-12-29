"""Búsqueda de hiperparámetros de DQN doble en la unidad de 20 camas (semana 6). Escribe busqueda_s06.json. Necesita PyTorch.

    python busqueda_s06.py        cerca de 25 minutos con cuatro procesadores

1. Saca 32 combinaciones al azar y entrena cada una con cuatro semillas durante 60.000 días.
2. Mide cada política con diez años simulados, y con esas mediciones reproduce la búsqueda al azar y la reducción sucesiva.
3. Entrena de nuevo la combinación escogida y los ajustes de la comparación con doce semillas que no se usaron en la búsqueda.
"""
import json
import multiprocessing as mp
import time
from concurrent.futures import ProcessPoolExecutor
from itertools import combinations
from pathlib import Path
import numpy as np
import torch
from dqn import dqn
from unidad20 import costo, costo_diario, reserva, simular

torch.set_num_threads(1)
N, S, DIAS, CADA = 32, 4, 60_000, 2_000                    # combinaciones, semillas, días y días entre revisiones
MARCAS = range(CADA, DIAS + 1, CADA)
BASE = dict(tasa=1e-3, ancho=64, copia=500, memoria=60_000, epsilon=.1)      # los ajustes de la comparación de variantes


def sacar(rng):
    """Una combinación al azar. La tasa, la copia y la memoria se sacan en escala logarítmica."""
    log = lambda a, b: float(np.exp(rng.uniform(np.log(a), np.log(b))))
    return dict(tasa=float(f"{log(1e-4, 1e-2):.2g}"), ancho=int(rng.choice([16, 32, 64, 128])), copia=int(round(log(50, 3000), -1)),
                memoria=int(round(log(2000, 60_000), -2)), epsilon=round(float(rng.uniform(.02, .3)), 2))


def entrenar(x):
    """Costos de todas las revisiones de una combinación, con forma (revisiones, semillas)."""
    ajustes, semillas, semilla = x
    fotos = dqn(DIAS, R=semillas, semilla=semilla, doble=True, marcas=MARCAS, **ajustes)
    pi = np.array([fotos[t] for t in MARCAS]).argmin(3)
    forma = pi.shape[:2]
    sim = simular(pi, 3650, 99).mean(1).reshape(forma)                       # lo que ve quien busca
    ult = sim[-10:].argmin(0), np.arange(semillas)                            # la mejor de las diez últimas revisiones, por simulación
    return dict(ajustes=ajustes, sim=sim.round(4).tolist(), exacto=costo_diario(pi).reshape(forma).round(4).tolist(),
                escogida=costo_diario(pi[-10:][ult]).round(4).tolist(), J=costo(pi[-10:][ult]).round(4).tolist())


def simulado(r, dia=DIAS, k=3):
    """Lo que ve quien busca en el día `dia`: en cada semilla, la política de menor costo simulado entre las últimas k revisiones."""
    t = dia // CADA
    return np.array(r["sim"])[t - k:t].min(0)


def rangos(a):
    """Posición de cada valor en el orden de menor a mayor, con el promedio en los empates."""
    return np.array([(a < v).sum() + ((a == v).sum() - 1) / 2 for v in a])


def resumen(R, repeticiones=4000):
    """Reproduce varias búsquedas con las corridas completas y mide qué tan útil es el orden temprano."""
    dias, todo = [d for d in MARCAS if d >= 6000], np.arange(N)
    sim = {d: np.array([simulado(r, d) for r in R]) for d in dias}                                     # (combinaciones, semillas)
    s, x = (np.array([r[k] for r in R])[:, -3:] for k in ("sim", "exacto"))
    exacto = np.take_along_axis(x, s.argmin(1)[:, None], 1)[:, 0].mean(1)                              # costo de largo plazo de las políticas escogidas
    rho = lambda a, b: float(np.corrcoef(rangos(a), rangos(b))[0, 1])
    rng, estrategias = np.random.default_rng(0), []
    for nombre, etapas in dict(azar=[(8, DIAS)], larga=[(14, 24_000), (4, DIAS)], corta=[(N, 6000), (10, 18_000), (4, DIAS)], todas=[(N, DIAS)]).items():
        gasto = sum(n * (d - a) for (n, d), a in zip(etapas, [0] + [d for _, d in etapas])); costos = []
        for _ in range(repeticiones if etapas[0][0] < N else 1):
            k = rng.choice(todo, etapas[0][0], replace=False)
            for (_, d), quedan in zip(etapas, [n for n, _ in etapas[1:]] + [1]):
                k = k[np.argsort(sim[d][k].mean(1))[:quedan]]
            costos.append(exacto[k[0]])
        estrategias.append(dict(nombre=nombre, etapas=etapas, dias=gasto, costo=float(np.mean(costos))))
    semillas = {}
    for n in (1, 2, 3):                                                                                # escoger con n semillas y mirar las demás
        c = [list(q) for q in combinations(range(S), n)]; f = [[j for j in range(S) if j not in q] for q in c]; w = [sim[DIAS][:, q].mean(1).argmin() for q in c]
        semillas[n] = dict(usadas=[float(sim[DIAS][i, q].mean()) for i, q in zip(w, c)], otras=[float(sim[DIAS][i, q].mean()) for i, q in zip(w, f)])
    return dict(exacto=exacto.round(4).tolist(), correlacion={d: rho(v.mean(1), sim[DIAS].mean(1)) for d, v in sim.items()},
                ajustes={k: rho(np.array([r["ajustes"][k] for r in R], float), exacto) for k in BASE}, estrategias=estrategias, semillas=semillas)


if __name__ == "__main__":
    t0, rng, archivo = time.time(), np.random.default_rng(6), Path(__file__).with_suffix(".json")
    combinaciones = [sacar(rng) for _ in range(N)]
    R = json.loads(archivo.read_text())["busqueda"] if archivo.exists() else []       # si ya está hecha la búsqueda, solo repite la evaluación final
    with ProcessPoolExecutor(4, mp_context=mp.get_context("spawn")) as ex:
        for r in ex.map(entrenar, [(c, S, 100 + i) for i, c in enumerate(combinaciones[len(R):], len(R))]):
            R.append(r); print(len(R), r["ajustes"], simulado(r).mean().round(3), round(time.time() - t0), flush=True)
        assert [r["ajustes"] for r in R] == combinaciones
        ganadora = min(R, key=lambda r: simulado(r).mean())["ajustes"]
        # Doce semillas nuevas para la ganadora y para los ajustes de la comparación
        F = list(ex.map(entrenar, [(a, S, 9000 + j) for j in range(3) for a in (ganadora, BASE)]))
    juntar = lambda L: dict(ajustes=L[0]["ajustes"], **{k: np.concatenate([np.array(r[k]).reshape(-1, S) for r in L], 1).squeeze().tolist() for k in ("sim", "exacto", "escogida", "J")})
    final = dict(ganadora=juntar(F[::2]), base=juntar(F[1::2]))
    archivo.write_text(json.dumps(dict(marcas=list(MARCAS), base=BASE, regla=float(costo_diario(reserva(3))[0]), regla_sim=float(simular(reserva(3), 3650, 99).mean()), busqueda=R, resumen=resumen(R), final=final)))
    for k, r in final.items():
        print(k, r["ajustes"], "simulado", simulado(r).mean().round(3), "exacto", np.mean(r["escogida"]).round(3), "s", round(time.time() - t0))
