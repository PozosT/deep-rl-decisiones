"""Plan de reparto de varios días que se calcula de nuevo cada mañana (semana 14). Necesita OR-Tools.

El plan supone el consumo promedio, las cargas promedio que llegan a la bodega y que cada vía sigue como está hoy, salvo las cerradas, que se
abren después de su duración esperada.
"""
import numpy as np
from ortools.sat.python import cp_model
from ayuda import CABE


def plan(hay, sin, via, bodega, e, llegan, dias=6, segundos=.2):
    """Cargas de hoy para una emergencia. Las cantidades se cuentan en décimas de carga."""
    m, n, T = cp_model.CpModel(), e.n, range(dias); x = [[m.new_int_var(0, int(CABE), "") for _ in T] for _ in range(n)]; C = []; tope = int(max(sin)) + dias + 1
    for i in range(n):
        u, abre = int(round(e.gente[i])), 0 if via[i] else int(np.ceil(1 / e.abre[i])); h, s = int(round(10 * hay[i])), int(round(sin[i]))
        for t in T:
            if t < abre:
                m.add(x[i][t] == 0)
            b, h1, s1, c = m.new_bool_var(""), m.new_int_var(0, 200, ""), m.new_int_var(0, tope, ""), m.new_int_var(0, tope * tope, ""); llega = h + 10 * x[i][t]; m.add(llega <= int(10 * CABE)); m.add(llega >= u).only_enforce_if(b); m.add(h1 == llega - u).only_enforce_if(b); m.add(h1 == 0).only_enforce_if(b.Not()); m.add(s1 >= s + 1).only_enforce_if(b.Not())
            # k(k + 1)/2 es convexo y se representa con las rectas que lo tocan en cada entero
            for k in range(1, tope + 1):
                m.add(c >= k * s1 - k * (k - 1) // 2)
            C.append(u * c); h, s = h1, s1
    for t in T:
        m.add(sum(x[i][t] for i in range(n)) <= e.camiones); m.add(10 * sum(x[i][k] for i in range(n) for k in range(t + 1)) <= int(10 * (bodega + llegan * t)))
    m.minimize(100 * sum(C) + sum(x[i][t] for i in range(n) for t in T)); s = cp_model.CpSolver(); s.parameters.max_time_in_seconds, s.parameters.num_workers = segundos, 1; r = s.solve(m)
    return [s.value(x[i][0]) for i in range(n)] if r in (cp_model.OPTIMAL, cp_model.FEASIBLE) else [0] * n, r == cp_model.OPTIMAL


def replanear(llegan, dias=6, segundos=.2, cuenta=None):
    def politica(e):
        r = [plan(e.hay[b], e.sin[b], e.via[b], e.bodega[b], e, llegan, dias, segundos) for b in range(e.B)]
        if cuenta is not None:
            cuenta.extend(o for _, o in r)
        return np.array([x for x, _ in r])
    return politica
