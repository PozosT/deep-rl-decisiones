"""Cifras de la semana 11. Escribe cifras_s11.json, que leen las páginas. Solo los entrenamientos necesitan PyTorch.

    python cifras_s11.py        unos veinte minutos con cuatro procesadores
"""
import json
import multiprocessing as mp
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
import ambulancias as am
import cartera as ca
from comparar import intervalo, media_intercuartilica, remuestreo
from distribucion import cola, cuantiles_exactos, dqn_cuantiles
from problema import dqn, frecuencia, optima, ppo, promedio, simular, valores

RONDAS, MESES, RIESGO = 200, 60_000, .9
MARCAS = dict(ppo=list(range(10, RONDAS + 1, 10)), dqn=list(range(2500, MESES + 1, 2500)))
r4 = lambda x: np.round(x, 4).tolist(); CENTRO, RECARGO = (10, 0, 0, 0, 0, 0), (11, 4, 2, 0, 0, 0); MIXTA = (14, 7, 0, 0, 0, 0)
cvar95 = lambda C: np.sort(C, -1)[..., -(C.shape[-1] // 20):].mean(-1)          # C tiene un año por columna


def ciudad_exacta():
    p = am.ciudad(); g, pi, _ = optima(p); q = valores(p, pi); R = dict(cercana=am.cercana(p), centro=am.con_recargo(p, CENTRO), recargo=am.con_recargo(p, RECARGO), optima=pi)
    R["mixta"] = np.where(p.urgente, R["cercana"], am.con_recargo(p, MIXTA))         # la más cercana en toda urgencia y recargo en las demás
    sal = dict(optima=pi.tolist(), frecuencia=r4(frecuencia(p, pi)), costo={k: am.costo(p, x) for k, x in R.items()}, medidas={k: am.medidas(p, x) for k, x in R.items()})
    v = q[np.arange(p.NE), pi]; sin = lambda b: v[b * 13 + 12]; sal["ocupar"] = [float(sin(1 << i) - sin(0)) for i in range(5)]
    sal["q"] = r4(np.where(p.factible, q, 1e6)[np.arange(12)])                      # todas libres, las doce llamadas
    una = lambda x: 1 - frecuencia(p, x) @ (p.libre.sum(1) == 5); sal["igual"] = float(frecuencia(p, pi)[(pi == R["cercana"]) & (p.q < 12)].sum() / p.por_llamada)
    sal["tarde"] = []
    for c in (0, 25, 50, 100, 200, 400, 1000):
        r = am.ciudad(tarde=c); o = optima(r)[1]; sal["tarde"].append([c, am.costo(r, o), *(am.costo(r, R[k]) for k in ("cercana", "centro", "recargo")), *am.medidas(r, o)])
    sal["llamadas"] = [[l, *(lambda r: [am.costo(r, x) for x in (optima(r)[1], R["cercana"], R["centro"], R["recargo"], pi)])(am.ciudad(llamadas=l))] for l in (1, 1.5, 2, 2.5, 3, 4)]
    sal["sexta"] = [[z, *(lambda r: (am.costo(r, optima(r)[1]), am.costo(r, am.cercana(r)), am.costo(r, am.con_recargo(r, RECARGO))))(am.ciudad(bases=(0, 1, 2, 3, 4, z)))] for z in range(6)]
    # Un mes tiene 1.440 llamadas en promedio, que son 5.040 sucesos
    C = np.concatenate([simular(p, [R["cercana"], R["recargo"], pi], 5040, 100, s).mean(2) for s in range(5)], 1) / p.por_llamada; h = C[1] - C[0]
    sal["mes"] = dict(dif=[float(x) for x in intervalo(h)], sd=float(h.std(ddof=1)), gana=float((h < 0).mean()), alcance=np.percentile(C[1], [2.5, 97.5]).tolist()); return sal


def fondo_exacto():
    p = ca.cartera(); g, pi, _ = optima(p); criterio = lambda Q: cola(Q, RIESGO); QR, rr = cuantiles_exactos(p, criterio=criterio); QM, _ = cuantiles_exactos(p, pi)
    N = ["banda5", "banda4", "optima", "riesgo"]; P = [ca.banda(5), ca.banda(4), pi, rr]
    # Todas las reglas de banda con un valor para cada mercado
    G = [(b, a, c, e) for b in range(2, 8) for a in range(min(b, 3)) for c in range(1, 8) for e in range(min(c, 3))]; RG = [ca.banda(*x) for x in G]
    C = np.concatenate([np.concatenate([simular(p, (P + RG)[i:i + 40], 12, 5000, s).sum(2) for i in range(0, len(P + RG), 40)]) for s in range(8)], 1); cv = cvar95(C); med = [promedio(p, x) for x in P + RG]; fuera = (C >= 100).mean(1)
    f = [frecuencia(p, x) for x in P]; sal = dict(NE=p.NE, NK=p.NK, optima=pi.tolist(), optima_riesgo=rr.tolist(), frecuencia=r4(f[2]), q=r4(np.where(p.factible, valores(p, pi), 1e6)), volatil=float(f[2][ca.V == 1].sum()))
    sal["politicas"] = {n: dict(mes=med[i], cvar=float(cv[i]), media=float(C[i].mean()), opera=float(f[i][P[i] > 0].sum()), multa=float(fuera[i]), cuantiles=np.quantile(C[i], [.05, .25, .5, .75, .95, .99]).tolist(), histograma=np.histogram(C[i], np.arange(0, 205, 5))[0].tolist()) for i, n in enumerate(N)}
    k = len(P); sal["reglas"] = [[*x, med[k + i], float(cv[k + i]), float(fuera[k + i])] for i, x in enumerate(G)]
    # La regla prudente es la de menor CVaR entre las que cuestan hasta 2 % más que la actual
    barata = min(sal["reglas"], key=lambda x: x[4]); ok = [x for x in sal["reglas"] if x[4] <= 1.02 * med[0]]; prudente = min(ok, key=lambda x: x[5]); sal["barata"], sal["prudente"] = barata, prudente
    i = k + G.index(tuple(prudente[:4])); h = C[i] - C[0]; sal["dif"] = dict(media=[float(x) for x in intervalo(h)], cvar=float(cv[i] - cv[0]), remuestreo=np.percentile([np.diff(cvar95(C[[0, i]][:, np.random.default_rng(b).integers(0, C.shape[1], C.shape[1])]))[0] for b in range(300)], [2.5, 97.5]).tolist())
    # Distribución del costo descontado desde la meta, con cada mercado: simulada y con 32 y 100 cuantiles
    Q32, _ = cuantiles_exactos(p, pi, N=32); rng = np.random.default_rng(5); sal["futuro"] = {}
    for n, s0 in (("calma", ca.TOPE), ("volatil", 25 + ca.TOPE)):
        s, T = np.full(200_000, s0), np.zeros(200_000)
        for t in range(150):
            e = p.suceso(s.shape, rng); T += .95**t * p.costo[s, pi[s], e]; s = p.sigue[s, pi[s], e]
        sal["futuro"][n] = dict(simulada=np.quantile(T, (np.arange(32) + .5) / 32).tolist(), media=float(T.mean()), cola=float(np.sort(T)[-20_000:].mean()), q32=Q32[s0, 0].tolist(), cola32=float(cola(Q32[s0, 0], RIESGO)), q100=QM[s0, 0].tolist(), cola100=float(cola(QM[s0, 0], RIESGO)))
    sal["decision"] = dict(estado=25 + ca.TOPE + 3, media=[float(x) for x in QM[25 + ca.TOPE + 3, :4].mean(1)], cola=[float(x) for x in cola(QM[25 + ca.TOPE + 3, :4], RIESGO)])
    PR = ca.banda(*prudente[:4]); sal["sensibilidad"] = []
    for n, kw in (("base", {}), ("volatil_3", dict(salto=(.9, 3.0))), ("volatil_2", dict(salto=(.9, 1.8))), ("mas_volatil", dict(cambio=(.16, .30))), ("menos_volatil", dict(cambio=(.04, .30))), ("comision", dict(punto=2.0, fijo=6.0)), ("multa_50", dict(multa=50.0)), ("multa_200", dict(multa=200.0))):
        r = ca.cartera(**kw); o = optima(r)[1]; c = cvar95(np.concatenate([simular(r, [P[0], PR, o], 12, 5000, s).sum(2) for s in range(4)], 1)); sal["sensibilidad"].append([n, *(promedio(r, x) for x in (P[0], PR, o)), *c.tolist()])
    return sal


def entrenar(caso):
    import torch
    torch.set_num_threads(1); metodo, s = caso
    if metodo == "ppo":
        p = am.ciudad(); F = ppo(p, RONDAS, R=3, semilla=s, marcas=MARCAS["ppo"]); return caso, dict(costo=[[am.costo(p, x) for x in F[k].argmax(2)] for k in MARCAS["ppo"]], politicas=F[RONDAS].argmax(2).tolist())
    p = ca.cartera(); m = MARCAS["dqn"]
    if metodo in ("dqn", "huber"):
        f = dqn(p, MESES, R=3, semilla=s, escala=20.0, copia=250, cuadrado=metodo == "dqn", marcas=m); P = np.array([f[k] for k in m]); Q = None
    else:
        cr = (lambda Q: Q[..., round(RIESGO * Q.shape[-1]):].mean(-1)) if metodo == "riesgo" else None
        F = dqn_cuantiles(p, MESES, R=3, semilla=s, criterio=cr, marcas=m); crit = (lambda Q: cola(Q, RIESGO)) if cr else (lambda Q: Q.mean(-1))
        P = np.array([np.where(p.factible, crit(F[k]), 1e9).argmin(2) for k in m]); Q = F[MESES]
    # La red de cada semilla se escoge entre las diez últimas con años simulados aparte, por el promedio o por el CVaR anual
    C = np.stack([simular(p, x, 12, 4000, 99).sum(2) for x in P[-10:]]); nota = cvar95(C) if metodo == "riesgo" else C.mean(2); sel = P[-10:][nota.argmin(0), np.arange(3)]
    E = np.concatenate([simular(p, sel, 12, 5000, 200 + j).sum(2) for j in range(8)], 1)
    return caso, dict(costo=[[promedio(p, x) for x in y] for y in P], escogida=[promedio(p, x) for x in sel], cvar=cvar95(E).tolist(), politicas=sel.tolist(), futuro=None if Q is None else np.round(Q[:, [ca.TOPE, 25 + ca.TOPE], 0], 2).tolist())


if __name__ == "__main__":
    casos = [(m, s) for m in ("cuantiles", "riesgo", "dqn", "huber", "ppo") for s in range(4)]
    with ProcessPoolExecutor(4, mp_context=mp.get_context("spawn")) as ex:
        hechos = list(ex.map(entrenar, casos))
    sal = dict(ciudad=ciudad_exacta(), fondo=fondo_exacto(), marcas=MARCAS); junta = lambda m, k: sum((r[k] for (a, _), r in hechos if a == m), [])
    iq = lambda x: dict(iqm=float(media_intercuartilica(x)), intervalo=remuestreo(x, media_intercuartilica))
    for m in ("ppo", "dqn", "huber", "cuantiles", "riesgo"):
        R = [r for (a, _), r in hechos if a == m]; curva = np.concatenate([x["costo"] for x in R], 1); d = dict(costo=r4(curva), politicas=junta(m, "politicas"), **iq(curva[-1] if m == "ppo" else junta(m, "escogida")))
        if m != "ppo":
            d.update(escogida=junta(m, "escogida"), cvar=junta(m, "cvar"), cvar_iqm=iq(junta(m, "cvar")))
        if m in ("cuantiles", "riesgo"):
            d["futuro"] = junta(m, "futuro")
        sal["ciudad" if m == "ppo" else "fondo"][m] = d
    Path(__file__).with_suffix(".json").write_text(json.dumps(sal))
