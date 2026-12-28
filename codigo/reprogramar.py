"""Programación con optimización que se repite cada vez que llega una orden (semana 12). Necesita OR-Tools."""
import numpy as np
from ortools.sat.python import cp_model
from planta import Planta


def plan(ahora, libre, listo, rutas, vence, peso, segundos=.25, pista=None, flujo=0):
    """Minimiza el atraso ponderado de las órdenes que están en la planta. Las horas se cuentan en décimas.

    Con `flujo` se suma una fracción del tiempo ponderado de terminación, que sirve para escoger entre planes con el mismo atraso.
    rutas[j] es la lista de pasos pendientes (máquina, horas) de la orden j. Devuelve la hora de comienzo de cada paso.
    """
    d = lambda x: int(round(10 * (x - ahora))); mod, fin = cp_model.CpModel(), sum(d(ahora + h) for r in rutas for _, h in r) + max(max(d(x), 0) for x in [*libre, *listo]) + 1; I, usa = {}, {}
    for j, r in enumerate(rutas):
        antes = max(d(listo[j]), 0)
        for k, (m, h) in enumerate(r):
            I[j, k] = s = mod.new_int_var(max(antes if k == 0 else 0, d(libre[m]), 0), fin, ""); n = d(ahora + h); usa.setdefault(m, []).append(mod.new_fixed_size_interval_var(s, n, ""))
            if k:
                mod.add(s >= I[j, k - 1] + d(ahora + r[k - 1][1]))
            if pista and (j, k) in pista:
                mod.add_hint(s, max(d(pista[j, k]), 0))
    for v in usa.values():
        mod.add_no_overlap(v)
    T = []
    for j, r in enumerate(rutas):
        t = mod.new_int_var(0, 10 * fin, ""); mod.add(t >= I[j, len(r) - 1] + d(ahora + r[-1][1]) - d(vence[j])); T.append(100 * int(peso[j]) * t + int(100 * flujo * peso[j]) * I[j, len(r) - 1])
    mod.minimize(sum(T)); s = cp_model.CpSolver(); s.parameters.max_time_in_seconds, s.parameters.num_workers = segundos, 1; e = s.solve(mod)
    return ({k: ahora + s.value(v) / 10 for k, v in I.items()} if e in (cp_model.OPTIMAL, cp_model.FEASIBLE) else None), e == cp_model.OPTIMAL


def plan_regla(ahora, libre, listo, rutas, vence, peso, k=2.0):
    """Plan que resulta de aplicar la regla de urgencia a las órdenes que ya están en la planta."""
    libre, listo, paso, s = np.maximum(libre, ahora), np.maximum(listo, ahora), [0] * len(rutas), {}
    while any(q < len(r) for q, r in zip(paso, rutas)):
        # La próxima máquina que puede comenzar algo, y las órdenes que la esperan en ese momento
        t, m = min((max(libre[r[q][0]], listo[j]), r[q][0]) for j, (q, r) in enumerate(zip(paso, rutas)) if q < len(r)); E = [j for j, (q, r) in enumerate(zip(paso, rutas)) if q < len(r) and r[q][0] == m and listo[j] <= t + 1e-9]
        def puntaje(j):
            resto = sum(h for _, h in rutas[j][paso[j]:]); return peso[j] / max(rutas[j][paso[j]][1], .1) * np.exp(-max(vence[j] - t - resto, 0) / (k * 2.4))
        j = max(E, key=puntaje); s[j, paso[j]] = t; libre[m] = listo[j] = t + rutas[j][paso[j]][1]; paso[j] += 1
    return s


atraso = lambda s, rutas, vence, peso: sum(peso[j] * max(s[j, len(r) - 1] + r[-1][1] - vence[j], 0) for j, r in enumerate(rutas))


def simular_plan(o, segundos=.25, flujo=0):
    """Atraso ponderado de cada orden en una planta (o.B = 1). Entre una llegada y la siguiente se sigue el último plan."""
    p, hasta, inicio, listas = Planta(o), -1, {}, []
    while p.vivas[0]:
        n = int((o.llega[0] <= p.t[0] + 1e-9).sum())
        if n > hasta:
            hasta = n; J = [j for j in range(n) if p.paso[0, j] < o.pasos[0, j]]; rutas = [[(int(o.maq[0, j, k]), o.hor[0, j, k]) for k in range(p.paso[0, j], o.pasos[0, j])] for j in J]
            dat = (p.t[0], p.libre[0], p.listo[0, J], rutas, o.vence[0, J], o.peso[0, J]); pista = plan_regla(*dat)
            s, opt = plan(*dat, segundos, pista, flujo); listas.append((len(J), opt, atraso(pista, *dat[3:]), atraso(s, *dat[3:]) if s else np.nan))
            if s:
                inicio.update({(J[i], p.paso[0, J[i]] + k): v for (i, k), v in s.items()})
        e = np.nonzero(p.esperan()[0])[0]; p.decidir(np.array([min(e, key=lambda j: inicio.get((j, p.paso[0, j]), p.t[0] + o.vence[0, j]))]))
    return (o.peso * np.maximum(p.fin - o.vence, 0))[0], np.array(listas)
