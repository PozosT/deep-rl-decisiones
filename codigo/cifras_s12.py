"""Entrena las redes de la semana 12 y escribe cifras_s12.json y red_s12.json, que leen las páginas y el panel. Necesita PyTorch y OR-Tools.

    python cifras_s12.py entrenar      una hora con cuatro procesadores, escribe redes_s12.pt
    python cifras_s12.py               unos veinte minutos, evalúa las redes
"""
import json
import multiprocessing as mp
import sys
from pathlib import Path
import numpy as np
import planta as pl

AQUI, RONDAS = Path(__file__).parent, 300
MARCAS, CASOS = list(range(25, RONDAS + 1, 25)), [(v, s) for v in (2, 0) for s in range(8)]


def entrenar(caso):
    import torch
    from grafo import Red, entrenar, simular_red
    torch.set_num_threads(1); v, s = caso; red, F = entrenar(rondas=RONDAS, semilla=s, vueltas=v, marcas=MARCAS)
    # Se conserva la mejor de las cuatro últimas marcas, con órdenes que no se usan ni para entrenar ni para informar
    o, curva = pl.ordenes(60, 220, 777), []
    for k in MARCAS:
        red.load_state_dict(F[k]); curva.append(float(simular_red(o, red).mean()))
    return caso, curva, F[MARCAS[-4:][int(np.argmin(curva[-4:]))]]


if __name__ == "__main__" and sys.argv[1:] == ["entrenar"]:
    import torch
    with mp.get_context("spawn").Pool(4) as P:
        R = []
        for r in P.imap(entrenar, CASOS, chunksize=1):
            R.append(r); print(r[0], np.round(r[1], 2), flush=True)
    torch.save({c: dict(curva=u, red={k: x.half() for k, x in f.items()}) for c, u, f in R}, AQUI / "redes_s12.pt")

# ---------- Evaluación ----------
PRUEBA, AJUSTE = dict(B=200, N=220, semilla=1), dict(B=200, N=220, semilla=555)
TIPOS8 = (("Caja sencilla", (0, 5, 6), .20), ("Caja barnizada", (0, 1, 5, 6), .20), ("Estuche laminado", (0, 2, 5, 7, 6), .20), ("Caja con ventana", (0, 3, 5, 6), .15), ("Exhibidor", (2, 4, 5, 7), .15), ("Etiqueta", (0, 1, 4), .10))
HORAS8 = np.array([2.0, 4.2, 4.6, 9.0, 6.0, 1.8, 2.1, 4.3])        # impresión, barnizado, laminado, ventana, estampado, troquelado, pegado y armado
OTRAS = dict(base={}, llegadas_45=dict(llegadas=.45), llegadas_54=dict(llegadas=.54), llegadas_56=dict(llegadas=.56), plazo_corto=dict(holgura=(1.2, 2.5)), plazo_largo=dict(holgura=(2.5, 6.0)), planta_8=dict(tipos=TIPOS8, horas=HORAS8))


def cargar(caso):
    import torch
    from grafo import Red
    torch.set_num_threads(1); r = Red(vueltas=caso[0]); r.load_state_dict({k: v.float() for k, v in torch.load(AQUI / "redes_s12.pt", weights_only=False)[caso]["red"].items()}); return r


def con_red(caso):
    from grafo import simular_red
    r = cargar(caso); return caso, {k: simular_red(pl.ordenes(**(PRUEBA if k == "base" else dict(PRUEBA, B=100)), **v), r).mean(1).tolist() for k, v in OTRAS.items()}


def con_plan(b):
    from reprogramar import simular_plan
    c, L = simular_plan(pl.ordenes(**PRUEBA).una(b), .2, .05); return c.mean(), (c > 0).mean(), L.mean(0).tolist()


def con_regla(x):
    k, c, cual = x; o = pl.ordenes(**cual); a = pl.simular(o, pl.urgencia_cola(k, c)); return a.mean()


def comparar(caso):
    """Decisiones en que la red se aparta de la regla de urgencia, y qué tienen las órdenes que escoge cada una."""
    import torch
    from grafo import observar, tensores
    r, p = cargar(caso), pl.Planta(pl.ordenes(60, 220, 31)); b = np.arange(60); F = []; regla = pl.urgencia(2)
    while p.vivas.any():
        with torch.no_grad():
            ob, orden = observar(p); a = orden[b, r(tensores(ob))[0].argmax(1).numpy()]
        e = p.esperan(); u = np.where(e, regla(p), np.inf).argmin(1); v = p.vivas & (e.sum(1) > 1); h, q, g, w = p.horas(), pl.cola_siguiente(p), p.o.vence - p.t[:, None] - p.resta(), p.o.peso
        F += [[float(a[i] != u[i]), *(x[i, j] for x in (h, q, g, w) for j in (a[i], u[i])), p.m[i]] for i in b[v]]; p.decidir(a)
    F = np.array(F); D = F[F[:, 0] == 1]; return caso, dict(decisiones=len(F), distinta=F[:, 0].mean(), red=D[:, [1, 3, 5, 7]].mean(0).tolist(), regla=D[:, [2, 4, 6, 8]].mean(0).tolist(), por_maquina=[F[F[:, 9] == m, 0].mean() for m in range(5)])


def evaluar():
    import torch
    from comparar import cvar, intervalo, media_intercuartilica, remuestreo
    o = pl.ordenes(**PRUEBA); R = dict(llegada=pl.llegada, corta=pl.corta, vence=pl.vence, corta_peso=pl.corta_peso, urgencia=pl.urgencia(2)); sal, S = {}, {}
    with mp.get_context("spawn").Pool(4) as P:
        # Los números de las dos reglas de urgencia se escogen con órdenes que no se usan en la comparación
        K = [(k, c, AJUSTE) for k in (1, 1.5, 2, 3, 4) for c in (0, .25, .5, 1, 1.5, 2)]; sal["ajuste"] = [[k, c, v] for (k, c, _), v in zip(K, P.map(con_regla, K))]
        k0 = min((x for x in sal["ajuste"] if x[1] == 0), key=lambda x: x[2])[0]; k1, c1 = min(sal["ajuste"], key=lambda x: x[2])[:2]; sal["ajustadas"] = [k0, k1, c1]; R.update(urgencia=pl.urgencia(k0), cola=pl.urgencia_cola(k1, c1))
        for n, r in R.items():
            S[n] = pl.simular(o, r)
        planes = P.map(con_plan, range(100), chunksize=1); redes = dict(P.map(con_red, CASOS, chunksize=1)); dif = dict(P.map(comparar, [c for c in CASOS if c[0]], chunksize=1))
    fila = lambda x, m: dict(costo=float(m.mean()), tarde=float((x > 0).mean()), cvar=float(cvar(m)), percentiles=np.percentile(m, [5, 50, 95]).tolist())
    sal["reglas"] = {n: fila(x, x.mean(1)) for n, x in S.items()}; sal["meses"] = {n: np.round(x.mean(1), 3).tolist() for n, x in S.items()}
    pc = np.array([x[0] for x in planes]); sal["plan"] = dict(costo=float(pc.mean()), tarde=float(np.mean([x[1] for x in planes])), meses=pc.round(3).tolist(), dif={n: [float(v) for v in intervalo(pc - S[n].mean(1)[:100])] for n in ("urgencia", "cola")}, ordenes=float(np.mean([x[2][0] for x in planes])), optimo=float(np.mean([x[2][1] for x in planes])))
    T = torch.load(AQUI / "redes_s12.pt", weights_only=False)
    for v, n in ((2, "grafo"), (0, "sola")):
        C = [c for c in CASOS if c[0] == v]; m = np.array([redes[c]["base"] for c in C]); x = m.mean(1); sal[n] = dict(curva=[T[c]["curva"] for c in C], semillas=x.tolist(), iqm=float(media_intercuartilica(x)), intervalo=[float(z) for z in remuestreo(x, media_intercuartilica)], cvar=[float(cvar(y)) for y in m])
        sal[n]["dif"] = {q: [float(z) for z in intervalo(m.mean(0) - S[q].mean(1))] for q in ("urgencia", "cola")}; sal[n]["otras"] = {k: [float(np.mean(redes[c][k])) for c in C] for k in OTRAS}
    mejor = [c for c in CASOS if c[0]][int(np.argmin([T[c]["curva"][-4:][int(np.argmin(T[c]["curva"][-4:]))] for c in CASOS if c[0]]))]; m = np.array(redes[mejor]["base"]); sal["elegida"] = dict(semilla=mejor[1], costo=float(m.mean()), cvar=float(cvar(m)), meses=m.round(3).tolist(), dif={q: [float(z) for z in intervalo(m - S[q].mean(1))] for q in S}, dif_plan=[float(z) for z in intervalo(m[:100] - pc)], gana=float((m < S["urgencia"].mean(1)).mean()))
    sal["otras"] = {k: {n: float(pl.simular(pl.ordenes(**(PRUEBA if k == "base" else dict(PRUEBA, B=100)), **v), r).mean()) for n, r in R.items() if n in ("vence", "urgencia", "cola")} for k, v in OTRAS.items()}
    sal["diferencias"] = {str(c[1]): v for c, v in dif.items()}; sal["marcas"] = MARCAS; sal["carga"] = [float((o.hor * (o.maq == m)).sum() / o.llega[:, -1].sum()) for m in range(o.M)]
    # Una planta con 60 órdenes, para comprobar que el panel hace las mismas cuentas
    q = pl.ordenes(1, 60, 9); from grafo import simular_red
    sal["muestra"] = dict(ordenes=[dict(llega=q.llega[0, j], maq=q.maq[0, j, :q.pasos[0, j]].tolist(), hor=q.hor[0, j, :q.pasos[0, j]].tolist(), vence=q.vence[0, j], peso=q.peso[0, j]) for j in range(60)], costo={n: float(pl.simular(q, r).mean()) for n, r in R.items()}, red=float(simular_red(q, cargar(mejor)).mean()))
    (AQUI / "cifras_s12.json").write_text(json.dumps(sal)); red = {k: dict(forma=list(v.shape), datos=np.round(v.float().numpy().ravel(), 3).tolist()) for k, v in T[mejor]["red"].items()}
    (AQUI / "../interactivos/red12.js").write_text("// Red de grafos de la semana 12, ya entrenada. La escribe codigo/cifras_s12.py.\n(function (r) { const d = " + json.dumps(red, separators=(",", ":")) + "; if (typeof module !== \"undefined\" && module.exports) module.exports = d; else r.Red12 = d; })(typeof window !== \"undefined\" ? window : globalThis);\n")


if __name__ == "__main__" and not sys.argv[1:]:
    evaluar()
