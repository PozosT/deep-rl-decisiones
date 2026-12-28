"""Entrena las redes de la semana 14 y escribe cifras_s14.json y red14.js, que leen las páginas y el panel. Necesita PyTorch y OR-Tools.

    python cifras_s14.py entrenar      unos veinte minutos con cuatro procesadores, escribe redes_s14.pt
    python cifras_s14.py               unos quince minutos, evalúa las redes
"""
import json
import multiprocessing as mp
import sys
from pathlib import Path
import numpy as np
import ayuda as ay

AQUI = Path(__file__).parent
RONDAS = dict(valor=150, ppo=300); MARCAS = dict(valor=[5, 10, 20, 30, 50, 75, 100, 125, 150], ppo=[10, 25, 50, 100, 150, 200, 250, 300]); CASOS = [(a, s) for a in ("ppo", "valor") for s in range(8)]
LLEGAN = float((ay.LLEGA[0] * ay.LLEGA[1]).sum())


def cargar(caso, estado):
    import torch
    import valor as va
    torch.set_num_threads(1); r = (va.Actor if caso[0] == "ppo" else va.Valor)(); r.load_state_dict({k: v.float() for k, v in estado.items()}); return (va.segun_actor if caso[0] == "ppo" else va.segun_valor)(r)


def entrenar(caso):
    import torch
    import valor as va
    torch.set_num_threads(1); a, s = caso; red, F = (va.entrenar_ppo if a == "ppo" else va.entrenar_valor)(RONDAS[a], semilla=s, marcas=MARCAS[a])
    # Se conserva la mejor de las tres últimas marcas, con emergencias que no se usan para informar
    u = [float(ay.simular(cargar(caso, F[k]), 500, 777).costo.sum(1).mean()) for k in MARCAS[a]]; return caso, u, F[MARCAS[a][-3:][int(np.argmin(u[-3:]))]]


if __name__ == "__main__" and sys.argv[1:] == ["entrenar"]:
    import torch
    with mp.get_context("spawn").Pool(4) as P:
        R = []
        for r in P.imap(entrenar, CASOS, chunksize=1):
            R.append(r); print(r[0], np.round(r[1]), flush=True)
    torch.save({c: dict(curva=u, red={k: x.half() for k, x in f.items()}) for c, u, f in R}, AQUI / "redes_s14.pt")

# ---------- Evaluación ----------
PRUEBA = dict(B=1000, semilla=1)
llega = lambda p: (ay.LLEGA[0], np.array(p))
OTRAS = dict(base={}, menos_ayuda=dict(llega=llega([.35, .30, .25, .08, .02])), mas_ayuda=dict(llega=llega([.15, .25, .30, .20, .10])), mas_cierres=dict(cierra=np.minimum(1.5 * ay.CIERRA, .6)), menos_cierres=dict(cierra=.5 * ay.CIERRA), menos_camiones=dict(camiones=5),
             otra_region=dict(gente=np.array([12, 9, 7, 7, 5, 5, 4, 3, 3, 2, 2.0]), cierra=np.array([.05, .05, .20, .10, .30, .05, .15, .35, .10, .30, .20]), abre=np.array([.7, .6, .4, .5, .3, .6, .5, .25, .5, .3, .4]), llega=(ay.LLEGA[0], np.array([.20, .22, .28, .20, .10])), camiones=9))


def medir(e):
    """Costo total y por municipio, días por persona y peor municipio de cada emergencia."""
    c = e.costo.sum(1); r = dict(costo=float(c.mean()), cvar=float(np.sort(c)[-len(c) // 20:].mean()), municipio=e.costo.mean(0).tolist(), persona=(e.costo.mean(0) / e.gente).tolist(), peor=float((e.costo / e.gente).max(1).mean())); r["reparto"] = float(np.mean(e.bodega)); return r


def con_medidas(politica, B, semilla, **otros):
    """Simula y agrega los días sin ayuda y la fracción de cargas que se envían a cada municipio."""
    e = ay.Emergencia(B, semilla, **otros); X, S = [], []
    while e.t < e.dias:
        x = politica(e); X.append(x); e.dia(x); S.append(e.sin.copy())
    X, S = np.array(X), np.array(S); r = medir(e); r.update(cargas=X.sum(0).mean(0).tolist(), sin=(S > 0).mean((0, 1)).tolist(), maximo=S.max(0).mean(0).tolist()); return r, e.costo


def con_red(caso):
    import torch
    p = cargar(caso, torch.load(AQUI / "redes_s14.pt", weights_only=False)[caso]["red"]); s, base = {}, None
    for k, v in OTRAS.items():
        s[k], c = con_medidas(p, **PRUEBA, **v); base = c if k == "base" else base
    return caso, s, base


def con_plan(b):
    from planear import replanear
    c = []; e = ay.Emergencia(PRUEBA["B"], PRUEBA["semilla"]); u = ay.Emergencia(1, 0)
    for k in ("cargas", "uv", "uso", "hay", "sin", "via", "bodega", "costo"):
        setattr(u, k, getattr(e, k)[b:b + 1].copy())
    p = replanear(LLEGAN, 4, .3, c)
    while u.t < u.dias:
        u.dia(p(u))
    return u.costo[0].tolist(), float(np.mean(c))


def con_regla(x):
    return (*x, float(ay.simular(ay.reserva(*x), 1000, 555).costo.sum(1).mean()))


def con_fondo(x):
    return (*x, float(ay.simular(ay.fondo(*x), 1000, 555).costo.sum(1).mean()))


def comparar(caso):
    """En cada carga, a quién se la da la red y a quién se la daría la regla del que lleva más días sin ayuda."""
    import torch
    import valor as va
    p, R = cargar(caso, torch.load(AQUI / "redes_s14.pt", weights_only=False)[caso]["red"]), {}
    e = ay.Emergencia(500, 31); F = []
    while e.t < e.dias:
        x, y = p(e), ay.peor(e); d = e.hay * 10 / e.gente
        for i in range(e.n):
            v = e.via[:, i]; F.append([i, v.sum(), x[v, i].sum(), y[v, i].sum(), (x[v, i] > y[v, i]).sum(), (x[v, i] < y[v, i]).sum(), d[v, i].sum(), (e.sin[v, i] > 0).sum()])
        R.setdefault("sobra", []).append(float((e.limite() - x.sum(1))[(e.cupo() - x).sum(1) > 0].mean())); R.setdefault("sobra_peor", []).append(float((e.limite() - y.sum(1))[(e.cupo() - y).sum(1) > 0].mean())); e.dia(x)
    F = np.array(F); return dict(municipios=[F[F[:, 0] == i, 1:].sum(0).tolist() for i in range(e.n)], sobra=float(np.mean(R["sobra"])), sobra_peor=float(np.mean(R["sobra_peor"])))


def valores(caso):
    """Reducción del costo futuro con cada carga, según la red de valor, para estados fijos. Filas de municipio, días sin ayuda y cargas."""
    import torch
    import valor as va
    r = va.Valor(); r.load_state_dict({k: v.float() for k, v in torch.load(AQUI / "redes_s14.pt", weights_only=False)[caso]["red"].items()}); e = ay.Emergencia(1, 0); s = []
    for k in (0, 1, 2, 3):
        e.hay[:] = 0; e.sin[:] = k; e.via[:] = True
        with torch.no_grad():
            V = [r(torch.as_tensor(va.rasgos(e, np.full((1, e.n), x))))[0].numpy() * va.ESCALA for x in range(5)]
        s.append([[float(V[x][i] - V[x + 1][i]) for x in range(4)] for i in range(e.n)])
    return s


def evaluar():
    import torch
    from comparar import intervalo, media_intercuartilica, remuestreo
    T = torch.load(AQUI / "redes_s14.pt", weights_only=False); sal = dict(marcas=MARCAS, llegan=LLEGAN)
    with mp.get_context("spawn").Pool(4) as P:
        G = P.map(con_regla, [(b, c) for b in (0, .5, 1, 1.5, 2, 3) for c in (0, 1, 2, 3, 4, 5, 6, 8)]); sal["ajuste"] = [list(g) for g in G]; b0, c0 = min(G, key=lambda g: g[2])[:2]; sal["ajustada"] = [b0, c0]
        H = P.map(con_fondo, [(b, c, g) for b in (0, .5, 1, 1.5, 2, 3) for c in (4, 6, 8, 10, 12) for g in range(7)]); sal["ajuste_fondo"] = [list(h) for h in H]; f0 = min(H, key=lambda h: h[3])[:3]; sal["ajustado_fondo"] = list(f0)
        reglas = dict(proporcional=ay.proporcional, peor=ay.peor, reserva=ay.reserva(b0, c0), fondo=ay.fondo(*f0)); C = {}
        for n, r in reglas.items():
            sal[n] = {}
            for k, v in OTRAS.items():
                sal[n][k], c = con_medidas(r, **PRUEBA, **v)
                if k == "base":
                    C[n] = c
        redes = {c: (s, b) for c, s, b in P.map(con_red, CASOS, chunksize=1)}; planes = P.map(con_plan, range(100), chunksize=1)
    pc = np.array([p[0] for p in planes]); sal["plan"] = dict(costo=float(pc.sum(1).mean()), municipio=pc.mean(0).tolist(), optimo=float(np.mean([p[1] for p in planes])), mismas={n: float(C[n][:100].sum(1).mean()) for n in C}, dif={n: [float(z) for z in intervalo(pc.sum(1) - C[n][:100].sum(1))] for n in C})
    for a in ("ppo", "valor"):
        c = [x for x in CASOS if x[0] == a]; m = np.array([redes[x][1].sum(1) for x in c]); x = m.mean(1); mejor = min(c, key=lambda q: min(T[q]["curva"][-3:])); g = redes[mejor][1]
        sal[a] = dict(curva=[T[q]["curva"] for q in c], semillas=x.tolist(), iqm=float(media_intercuartilica(x)), intervalo=[float(z) for z in remuestreo(x, media_intercuartilica)], cvar=[redes[q][0]["base"]["cvar"] for q in c], dif={n: [float(z) for z in intervalo(m.mean(0) - C[n].sum(1))] for n in C}, otras={k: [redes[q][0][k]["costo"] for q in c] for k in OTRAS},
                      elegida=dict(semilla=mejor[1], **redes[mejor][0]["base"], dif={n: [float(z) for z in intervalo(g.sum(1) - C[n].sum(1))] for n in C}, plan=float(g[:100].sum(1).mean()), dif_plan=[float(z) for z in intervalo(g[:100].sum(1) - pc.sum(1))], dif_municipio={n: [[float(z) for z in intervalo(g[:, i] - C[n][:, i])] for i in range(ay.GENTE.size)] for n in C}, gana=float((g.sum(1) < C["reserva"].sum(1)).mean()), gana_peor=float((g.sum(1) < C["peor"].sum(1)).mean())), decisiones=comparar(mejor))
    v = ("valor", sal["valor"]["elegida"]["semilla"]); sal["marginal"] = valores(v); sal["dif_fondo"] = [float(z) for z in intervalo(C["fondo"].sum(1) - C["reserva"].sum(1))]
    # Una emergencia con todo su azar, para comprobar el panel
    e = ay.Emergencia(1, 9); q = {k: np.round(getattr(e, k)[0].astype(float), 6).tolist() for k in ("cargas", "uv", "uso")}; q["via"] = e.via[0].astype(int).tolist(); q["bodega"] = int(e.bodega[0]); q["costo"] = {}
    for n, r in dict(**reglas, ppo=cargar(("ppo", sal["ppo"]["elegida"]["semilla"]), T["ppo", sal["ppo"]["elegida"]["semilla"]]["red"]), valor=cargar(v, T[v]["red"])).items():
        q["costo"][n] = float(ay.simular(r, 1, 9).costo.sum())
    sal["muestra"] = q; (AQUI / "cifras_s14.json").write_text(json.dumps(sal)); d = {n: {k: dict(forma=list(x.shape), datos=np.round(x.float().numpy().ravel(), 3).tolist()) for k, x in T[n, sal[n]["elegida"]["semilla"]]["red"].items()} for n in ("ppo", "valor")}
    (AQUI / "../interactivos/red14.js").write_text("// Redes de la semana 14, ya entrenadas. Las escribe codigo/cifras_s14.py.\n(function (r) { const d = " + json.dumps(d, separators=(",", ":")) + "; if (typeof module !== \"undefined\" && module.exports) module.exports = d; else r.Red14 = d; })(typeof window !== \"undefined\" ? window : globalThis);\n")


if __name__ == "__main__" and not sys.argv[1:]:
    evaluar()
