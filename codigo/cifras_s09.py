"""Cifras de la semana 9. Escribe cifras_s09.json, que leen las páginas. Necesita cifras_s06.json.

    python cifras_s09.py        menos de un minuto

Todos los costos son promedios de largo plazo y se calculan de forma exacta, salvo el CVaR, que se simula.
"""
import json
from dataclasses import replace
from pathlib import Path
import numpy as np
from comparar import cvar
from unidad20 import CAMAS, NE, O, U20, W, costo_diario, frecuencia, optimo, reserva, simular
from unidad_camas import poisson

DATOS = json.loads(Path(__file__).with_name("cifras_s06.json").read_text()); REDES = np.array(DATOS["corridas"]["posdecision"]["politicas"]); RED, REGLA = REDES[0], reserva(3)
red = lambda x, d=4: np.round(x, d).tolist()


def niveles(u, r1, k, r2):
    """Dejar r1 camas libres si hay k pacientes o menos en espera, y r2 si hay más."""
    o, w = np.indices((u.camas + 1, u.lista + 1))
    return np.minimum(w, np.maximum(u.camas - o - np.where(w <= k, r1, r2), 0))


def promedio(u, pi, dias=4000):
    """Costo exacto por día en el largo plazo de una política en la unidad `u`."""
    R, T, _, L, C = u.modelo(); B, V = u.camas + 1, u.lista + 1; o, w = np.indices((B, V)); y, z = o + pi, w - pi; k = (y * V + z).ravel(); hoy = (R[y] + C[z]).ravel()
    d, antes = np.zeros(B * V), np.inf; d[6 * V + 2] = 1
    for t in range(dias):
        d = (T.T @ np.bincount(k, d, minlength=B * V).reshape(B, V) @ L).ravel()
        if t % 50 == 49:
            c = d @ hoy
            if abs(c - antes) < 1e-7:
                break
            antes = c
    return float(d @ hoy)


def optimo_promedio(u, tol=1e-6):
    M = u.modelo(); q, v = replace(u, gamma=1.0), np.zeros((u.camas + 1, u.lista + 1))
    while True:
        n = q._q(v, M).min(2); g = n[10, 6]; n = n - g
        if np.abs(n - v).max() < tol:
            return float(g), q._q(v, M).argmin(2)
        v = n


def adicional(u, pi, s, veces=3000):
    """Costo adicional de cada decisión de hoy en `s` si desde mañana se sigue `pi`, y probabilidad de remitir una urgencia hoy."""
    R, T, _, L, C = u.modelo(); B, V = u.camas + 1, u.lista + 1; o, w = np.indices((B, V)); y, z = o + pi, w - pi; v = np.zeros((B, V))
    for _ in range(veces):
        G = R[:, None] + C[None, :] + T @ v @ L.T; n = G[y, z]; v = n - n[10, 6]
    a = np.arange(min(s[1], u.camas - s[0]) + 1); q = G[s[0] + a, s[1] - a]; p = poisson(u.urg, u.tope)
    return red(q - q.min(), 2), red([p[u.camas - s[0] - x + 1:].sum() for x in a])


if __name__ == "__main__":
    F = frecuencia(RED); dif = REDES.max(0) - REDES.min(0); pol2 = niveles(U20, 3, 11, 2).ravel(); _, OPT, _ = optimo(gamma=1); sal = {}
    # 1. Operar: en cuántos días discrepan las doce redes, y dónde
    sal["operar"] = dict(dias={k: float(F[dif == k].sum()) for k in range(4)}, desacuerdo=dif.tolist(), frecuencia=red(F, 7), costos=red(costo_diario(REDES)), raros=float(F[W > 25].sum()))
    sal["operar"]["respaldo"] = red(costo_diario([np.where(dif >= 2, p, RED) for p in (REGLA, pol2)]))        # con la regla de tres camas y con la de dos niveles
    # 2. Recomendar: el estado de hoy
    HOY = (13, 14); sal["hoy"] = dict(estado=HOY, red=int(RED[HOY[0] * 31 + HOY[1]]), regla=int(REGLA[HOY[0] * 31 + HOY[1]]), redes=REDES[:, HOY[0] * 31 + HOY[1]].tolist(), **dict(zip(("adicional", "remitir"), adicional(U20, RED.reshape(21, 31), HOY))))
    rng, tasas = np.random.default_rng(9), []
    for _ in range(200):                                # tasas compatibles con 90 días de registros
        u = replace(U20, urg=rng.gamma(2.5 * 90, 1 / 90), prog=rng.gamma(4.5 * 90, 1 / 90), alta=rng.beta(.4 * 1530, .6 * 1530)); tasas.append(int(np.argmin(adicional(u, RED.reshape(21, 31), HOY, 1200)[0])))
    sal["hoy"]["tasas"] = np.bincount(tasas, minlength=8).tolist()
    # 3. Regla corta: dejar r1 camas hasta k pacientes en espera, y r2 desde ahí
    casos = [(a, k, b) for a in range(2, 6) for b in range(a) for k in range(3, 30)]; P = np.array([niveles(U20, *c).ravel() for c in casos]); J = costo_diario(P); orden = J.argsort()
    igual = np.array([(F * (p == RED)).sum() for p in P]); sal["regla"] = dict(mejores=[[*casos[i], float(J[i]), float(igual[i])] for i in orden[:6]], imita=[*casos[igual.argmax()], float(J[igual.argmax()]), float(igual.max())], curva=[[k, *[float(J[casos.index((3, k, b))]) for b in (1, 2)]] for k in range(3, 30)],
                                             costo=dict(zip(("regla", "red", "niveles", "optima"), red(costo_diario([REGLA, RED, pol2, OPT])))), igual_regla=float((F * (REGLA == RED)).sum()))
    c = simular([REGLA, RED, pol2, OPT], 365 * 1000, 9).reshape(4, -1)[:, :365 * 1000 // 30 * 30].reshape(4, -1, 30).sum(2); sal["regla"]["cvar"] = [float(cvar(x)) for x in c]
    # 4. Dimensionar: número de camas, con la regla actual, la mejor regla de un parámetro y la óptima
    sal["camas"] = []
    for b in range(17, 25):
        u = replace(U20, camas=b); r = [promedio(u, niveles(u, x, 99, 0)) for x in range(6)]; sal["camas"].append([b, r[3], int(np.argmin(r)), min(r), optimo_promedio(u)[0]])
    # 5. Supuestos: costo de remitir, demanda y altas
    sal["remitir"] = []
    for c in (5, 8, 10, 12, 14, 15, 16, 18, 20, 25, 30, 40):
        u = replace(U20, c_remision=float(c)); r = [promedio(u, niveles(u, x, 99, 0)) for x in range(6)]; g, p = optimo_promedio(u); sal["remitir"].append([c, int(np.argmin(r)), *red(r), promedio(u, pol2.reshape(21, 31)), g, int(p[HOY])])
    sal["tasas"] = {n: [promedio(replace(U20, **k), p.reshape(21, 31)) for p in (REGLA, RED, pol2)] + [optimo_promedio(replace(U20, **k))[0]] for n, k in (("base", {}), ("prog_alta", dict(prog=5.0)), ("prog_baja", dict(prog=4.0)), ("alta_lenta", dict(alta=.37)), ("alta_rapida", dict(alta=.43)), ("urg_alta", dict(urg=3.0)), ("urg_baja", dict(urg=2.0)))}
    # 6. Personas: en una fracción de los días la persona cambia la propuesta en uno o en dos pacientes, al azar
    from unidad20 import _C, _L, _R, _T
    def ajustes(p, m):
        d = np.zeros(NE); d[6 * 31 + 2] = 1; alt = [np.clip(pol2 + e, 0, np.minimum(W, CAMAS - O)) for e in range(-m, m + 1) if e]
        for _ in range(2500):
            post = (1 - p) * np.bincount((O + pol2) * 31 + W - pol2, d, minlength=NE)
            for a in alt:
                post = post + p / len(alt) * np.bincount((O + a) * 31 + W - a, d, minlength=NE)
            post = post.reshape(21, 31); d = (_T.T @ post @ _L).ravel()
        return float((post * (_R[:, None] + _C[None, :])).sum())
    sal["ajustes"] = [[p, ajustes(p, 1), ajustes(p, 2)] for p in (0, .1, .2, .3, .5)]
    # 7. Vigilancia: llegadas de programados en 30 días, con límites de tres desviaciones
    r = np.random.default_rng(5); lim = 4.5 + 3 * (4.5 / 30) ** .5; x = r.poisson(4.5 * 30, 200_000) / 30; sal["vigilar"] = dict(limite=float(lim), falsa=float((x > lim).mean()), **{str(t): float((r.poisson(t * 30, 200_000) / 30 > lim).mean()) for t in (5.0, 5.5, 6.0)})
    Path(__file__).with_suffix(".json").write_text(json.dumps(sal)); print({k: v for k, v in sal.items() if k != "operar"})
