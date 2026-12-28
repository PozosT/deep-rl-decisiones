"""Entrena los modelos de atención de la semana 13 y escribe cifras_s13.json y red13.js, que leen las páginas y el panel. Necesita PyTorch y OR-Tools.

    python cifras_s13.py entrenar      una media hora con cuatro procesadores, escribe redes_s13.pt
    python cifras_s13.py               unos minutos, evalúa las redes
"""
import json
import multiprocessing as mp
import sys
from pathlib import Path
import numpy as np
import rutas as ru

AQUI, RONDAS = Path(__file__).parent, 3000
MARCAS, CASOS = [100, 250, 500, 750, *range(1000, RONDAS + 1, 500)], [("fijo", s) for s in range(8)] + [("varios", s) for s in range(4)]


def datos(B, semilla, n=ru.N, medias=ru.MEDIAS, varia=ru.VARIA, veces=1):
    xy, m = ru.regiones(B, semilla, n, medias); return xy, m, ru.distancias(xy), [ru.cantidades(m, 1000 * semilla + k, varia) for k in range(veces)]


def cargar(estado):
    import torch
    from atencion import Atencion
    torch.set_num_threads(1); r = Atencion(); r.load_state_dict({k: v.float() for k, v in estado.items()}); return r


def kilometros(red, xy, m, Q):
    from atencion import decidir
    return np.mean([decidir(red, xy, m, q).km for q in Q], 0)


def entrenar(caso):
    import torch
    from atencion import entrenar
    torch.set_num_threads(1); red, F = entrenar(RONDAS, 48, caso[1] + (0 if caso[0] == "fijo" else 50), n=20 if caso[0] == "fijo" else (6, 24), marcas=MARCAS); xy, m, _, Q = datos(200, 777)
    return caso, [float(kilometros(cargar(F[k]), xy, m, Q).mean()) for k in MARCAS], F[RONDAS]


if __name__ == "__main__" and sys.argv[1:] == ["entrenar"]:
    import torch
    with mp.get_context("spawn").Pool(4) as P:
        R = []
        for r in P.imap(entrenar, CASOS, chunksize=1):
            R.append(r); print(r[0], np.round(r[1], 1), flush=True)
    torch.save({c: dict(curva=u, red={k: x.half() for k, x in f.items()}) for c, u, f in R}, AQUI / "redes_s13.pt")

# ---------- Evaluación ----------
CASOS_PRUEBA = dict(base=dict(B=200, semilla=1, veces=5), menos=dict(B=200, semilla=2, veces=5, varia=.15), mas=dict(B=200, semilla=3, veces=5, varia=.6), ocho=dict(B=100, semilla=4, veces=20, n=8), cuarenta=dict(B=100, semilla=5, veces=3, n=40), pequenas=dict(B=200, semilla=6, veces=5, medias=(.03, .15)))


def tour(x):
    return ru.retorno(*x)


def _or(x):
    return ru.optimizar(*x)


def seguir(D, m, Q, crear):
    """Promedio de cada región sobre las cantidades, y totales de los recorridos."""
    R = [ru.seguir(D, m, q, crear()) for q in Q]; return np.mean([r.km for r in R], 0), dict(fallas=float(np.mean([r.fallas for r in R])), vueltas=float(np.mean([r.vueltas for r in R])))


def espacio_al_volver(D, m, Q, crear):
    """Espacio con que se vuelve a la planta cuando quedan fincas pendientes, y si la última visita quedó completa."""
    E = []
    for q in Q:
        r = ru.Recorrido(D, m, q); f = crear()
        while not r.acabo().all():
            j = np.where(r.acabo(), 0, f(r)); v = (j == 0) & (r.donde > 0) & (r.pendiente().any(1)); E += list(np.where(r.pendiente()[r.b, r.donde], -1, r.cabe)[v]); r.ir(j)
    E = np.array(E); return dict(por_falta=float((E < 0).mean()), espacio=float(E[E >= 0].mean()), cuantiles=np.percentile(E[E >= 0], [10, 50, 90]).tolist())


def evaluar():
    import torch
    from atencion import decidir
    from comparar import intervalo, media_intercuartilica, remuestreo
    T = torch.load(AQUI / "redes_s13.pt", weights_only=False); redes = {c: cargar(T[c]["red"]) for c in CASOS}; fijas = [c for c in CASOS if c[0] == "fijo"]; mejor = min(fijas, key=lambda c: T[c]["curva"][-1]); sal, K = dict(marcas=MARCAS, elegida=mejor[1]), {}
    with mp.get_context("spawn").Pool(4) as P:
        # Los márgenes se escogen con regiones que no se usan en la comparación
        xy, m, D, Q = datos(200, 555, veces=3); sal["margen_cercana"] = [[c, float(seguir(D, m, Q, lambda: ru.cercana(c))[0].mean())] for c in (0, .05, .1, .15, .2, .25)]
        planes = {a: P.map(_or, [(D[i], m[i], a, .2) for i in range(len(D))]) for a in (1, .95, .9, .85, .8, .75)}; sal["margen_ruta"] = [[a, float(seguir(D, m, Q, lambda: ru.fijas(R))[0].mean())] for a, R in planes.items()]
        c0, a0 = (min(sal[k], key=lambda x: x[1])[0] for k in ("margen_cercana", "margen_ruta"))
        for caso, op in CASOS_PRUEBA.items():
            xy, m, D, Q = datos(**op); B = len(D); v = op.get("varia", ru.VARIA); s, X = {}, {}; vuelta = P.map(tour, [(D[i], m[i], v) for i in range(B)], chunksize=5); orden = [p[1] for p in vuelta]
            pol = dict(cercana=lambda: ru.cercana(c0), retorno=lambda: ru.con_retorno(vuelta), cuenta=lambda: ru.con_cuenta(orden, D, m, v))
            for n, a in (("ruta", 1), ("margen", a0)):
                R = P.map(_or, [(D[i], m[i], a, .3) for i in range(B)], chunksize=2); pol[n] = lambda R=R: ru.fijas(R)
                if n == "ruta":
                    s["prometidos"] = float(np.mean([sum(ru.largo(D[i], x) for x in R[i]) for i in range(B)]))
            if v != ru.VARIA:
                otra = P.map(tour, [(D[i], m[i]) for i in range(B)], chunksize=5); pol["retorno_sin_actualizar"] = lambda: ru.con_retorno(otra)
            if op.get("n") == 8:
                F = P.starmap(ru.exacta, [(D[i], m[i]) for i in range(B)]); pol["exacta"] = lambda: ru.con_tabla(F, D, m)
            for n, f in pol.items():
                X[n], s[n] = seguir(D, m, Q, f); s[n]["km"] = float(X[n].mean())
            s["sabiendo"] = float(np.mean([sum(ru.largo(d, x) for x in R) for q in Q[:2] for d, R in zip(D, P.map(_or, [(D[i], np.minimum(q[i], 1), 1, .3) for i in range(B)], chunksize=2))]))
            for g in ("fijo", "varios"):
                C = [c for c in CASOS if c[0] == g]; Y = np.array([kilometros(redes[c], xy, m, Q) for c in C]); s[g] = dict(semillas=Y.mean(1).tolist(), iqm=float(media_intercuartilica(Y.mean(1))))
                if caso == "base" and g == "fijo":
                    s[g]["intervalo"] = [float(z) for z in remuestreo(Y.mean(1), media_intercuartilica)]; s[g]["dif"] = {n: [float(z) for z in intervalo(Y.mean(0) - X[n])] for n in X}; X["red"] = Y[C.index(mejor)]
                    s["elegida"] = dict(km=float(X["red"].mean()), dif={n: [float(z) for z in intervalo(X["red"] - X[n])] for n in X if n != "red"}, gana=float((X["red"] < X["margen"]).mean()))
            if caso == "base":
                def con_red():
                    # La red como regla, un paso a la vez
                    f = lambda x: torch.as_tensor(np.asarray(x, "float32")); e = redes[mejor].codificar(f(xy), f(m))
                    def regla(r):
                        with torch.no_grad():
                            return redes[mejor].puntajes(e, torch.as_tensor(r.donde)[:, None], f(r.cabe)[:, None], f(r.espera())[:, None], f(r.D[r.b, r.donde])[:, None], torch.as_tensor(r.puede())[:, None])[:, 0].argmax(1).numpy()
                    return regla
                s["volver"] = {n: espacio_al_volver(D, m, Q, f) for n, f in dict(red=con_red, retorno=pol["retorno"], cuenta=pol["cuenta"], margen=pol["margen"]).items()}; r = [decidir(redes[mejor], xy, m, q) for q in Q]; s["elegida"].update(fallas=float(np.mean([x.fallas for x in r])), vueltas=float(np.mean([x.vueltas for x in r]))); K = {n: np.round(x, 2).tolist() for n, x in X.items()}
                # Primera finca de cada recorrido, en kilómetros desde la planta
                prim = [f(ru.Recorrido(D, m, Q[0])) for f in (con_red(), pol["retorno"](), pol["cercana"]())]; s["primera"] = [float(D[np.arange(B), 0, p].mean()) for p in prim] + [float(D[:, 0, 1:].mean())]
            sal[caso] = s
    sal["regiones"] = K; sal["curvas"] = {f"{g}_{i}": T[g, i]["curva"] for g, i in CASOS}
    # Tres regiones con sus recorridos, para comprobar el panel
    xy, m, D, Q = datos(3, 9); r = decidir(redes[mejor], xy, m, Q[0]); sal["muestra"] = dict(xy=np.round(xy, 4).tolist(), m=np.round(m, 6).tolist(), q=np.round(Q[0], 6).tolist(), red=decidir(redes[mejor], np.round(xy, 4), np.round(m, 6), np.round(Q[0], 6)).km.tolist())
    X, M, C = np.round(xy, 4), np.round(m, 6), np.round(Q[0], 6); E = ru.distancias(X); R = [ru.ahorros(E[i], M[i]) for i in range(3)]; sal["muestra"].update(rutas=R, ruta=ru.seguir(E, M, C, ru.fijas(R)).km.tolist(), cuenta=ru.seguir(E, M, C, ru.con_cuenta([ru.ahorros(E[i], M[i], 1e9)[0] for i in range(3)], E, M)).km.tolist())
    (AQUI / "cifras_s13.json").write_text(json.dumps(sal)); red = {k: dict(forma=list(v.shape), datos=np.round(v.float().numpy().ravel(), 3).tolist()) for k, v in T[mejor]["red"].items()}
    red["cuantiles"] = np.round(np.quantile(np.random.default_rng(0).gamma(1 / ru.VARIA**2, ru.VARIA**2, 20000), (np.arange(200) + .5) / 200), 6).tolist()
    (AQUI / "../interactivos/red13.js").write_text("// Modelo de atención de la semana 13, ya entrenado. Lo escribe codigo/cifras_s13.py.\n(function (r) { const d = " + json.dumps(red, separators=(",", ":")) + "; if (typeof module !== \"undefined\" && module.exports) module.exports = d; else r.Red13 = d; })(typeof window !== \"undefined\" ? window : globalThis);\n")


if __name__ == "__main__" and not sys.argv[1:]:
    evaluar()
