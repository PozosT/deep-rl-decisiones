"""Cifras de la semana 5. Lee las redes de la semana 4 en cifras_s04.json y escribe cifras_s05.json.

    python cifras_s05.py        cerca de dos minutos
"""
import json
from dataclasses import replace
from pathlib import Path
import numpy as np
from comparar import cvar, intervalo, media_intercuartilica, remuestreo, simular
from unidad_camas import Unidad

aqui = Path(__file__).parent
S4 = json.loads((aqui / "cifras_s04.json").read_text())["corridas"]
u = Unidad()
REGLA, OPT = u.reserva(1), u.optimo()[1]
redes = {k: [np.array(p).reshape(11, 11) for p in S4[k]["politicas"]] for k in ("memoria", "posdecision")}
RED, ONCE = redes["posdecision"][0], redes["memoria"][0]        # la red f(y, z) y la de once salidas, semilla 1
costo = lambda unidad, p: float(unidad.evaluar(p)[1]["costo"])
NOMBRES = ["regla", "red", "once", "optima", "sin_reserva", "dos_camas"]
POL = [REGLA, RED, ONCE, OPT, u.reserva(0), u.reserva(2)]


def meses(costos):
    """Costo de cada mes de 30 días, con forma (políticas, meses)."""
    m, anos, _ = costos.shape
    return costos[:, :, :360].reshape(m, anos, 12, 30).sum(3).reshape(m, -1)


def transitorio():
    """Costo esperado de cada día con la regla, si la unidad empieza vacía."""
    R, T, _, L, C = u.modelo()
    o, w = (x.ravel() for x in np.indices((11, 11)))
    y, z = o + REGLA.ravel(), w - REGLA.ravel()
    P, c, d, sale = np.array([np.outer(T[a], L[b]).ravel() for a, b in zip(y, z)]), R[y] + C[z], np.eye(121)[0], []
    for _ in range(60):
        sale.append(float(d @ c)); d = d @ P
    return sale


def comparacion():
    com, ind = simular(POL, 4000, 1), simular(POL[:2], 4000, 2, comunes=False)
    Y, I = com.mean(2), ind.mean(2)
    dia = com[0]
    auto = [float(np.corrcoef(dia[:, :-k].ravel(), dia[:, k:].ravel())[0, 1]) for k in range(1, 11)]
    D = Y[0] - Y                                                   # mejora de cada política frente a la regla
    return dict(sd_anual=Y.std(1, ddof=1).tolist(), sd_dia=float(dia.std()), auto=auto,
                sd_comunes=D.std(1, ddof=1).tolist(), sd_distintas=float((I[0] - I[1]).std(ddof=1)), corr=float(np.corrcoef(Y[0], Y[1])[0, 1]),
                peor_comunes=(D < 0).mean(1).tolist(), peor_distintas=float((I[0] < I[1]).mean()),
                anos=[Y[k][:400].round(4).tolist() for k in range(2)], anos_distintas=[I[k][:400].round(4).tolist() for k in range(2)])


def cien_anos():
    """El experimento del capítulo, con 100 años y la semilla 5."""
    A = simular(POL[:3], 100, 5); Y, M = A.mean(2), meses(A)
    return dict(anos=Y.round(4).tolist(), red=intervalo(Y[0] - Y[1]), once=intervalo(Y[0] - Y[2]), cvar=[float(cvar(m)) for m in M], media_mes=M.mean(1).tolist())


def seleccion():
    """Mejora simulada y mejora exacta de la mejor de 20 redes, según los años con que se escoge."""
    reg, exacto = costo(u, REGLA), np.array([costo(u, p) for p in redes["memoria"]])
    Y = simular([REGLA] + redes["memoria"], 4000, 3).mean(2)
    sal = {}
    for n in (1, 5, 20):
        B = Y[:, :4000 // n * n].reshape(21, -1, n).mean(2); mejora = B[0] - B[1:]; k = mejora.argmax(0)
        sal[n] = dict(simulada=float(mejora.max(0).mean()), exacta=float((reg - exacto[k]).mean()))
    return sal


def semillas():
    reg, rng, sal = costo(u, REGLA), np.random.default_rng(0), dict()
    for k, nombre in (("memoria", "once"), ("posdecision", "red")):
        x = np.array([costo(u, p) for p in redes[k]])
        g5 = np.array([x[rng.permutation(20)[:5]].mean() for _ in range(20_000)])
        sal[nombre] = dict(costo=x.tolist(), media=float(x.mean()), iqm=float(media_intercuartilica(x)), intervalo=remuestreo(x, media_intercuartilica),
                           grupo5=[float(g5.min()), float(np.quantile(g5, .05)), float(np.quantile(g5, .95)), float(g5.max())], grupo5_mejora=float((g5 < reg).mean()), mejoran=int((x < reg).sum()))
    return sal


def riesgo():
    A = simular(POL, 20_000, 4); M = meses(A); del A
    B = M.reshape(len(POL), 40, -1)
    P = meses(simular([REGLA, np.minimum(REGLA, RED), np.maximum(REGLA, RED)], 20_000, 4))      # solo admite menos, solo admite más
    c = np.array([[cvar(b) for b in f] for f in B])
    return dict(media=M.mean(1).tolist(), q95=np.quantile(M, .95, axis=1).tolist(), cvar=[float(cvar(m)) for m in M], error=(c.std(1, ddof=1) / 40**.5).tolist(),
                partes=[[float(p.mean()), float(cvar(p))] for p in P],
                dif_error=float((c[1] - c[0]).std(ddof=1) / 40**.5), histograma=[np.histogram(m, bins=np.arange(0, 421, 10))[0].tolist() for m in M[:2]])


def modelo(dias, veces, semilla):
    """Costo exacto con tasas sacadas de su distribución posterior, si se observaron `dias` días."""
    rng, h, sal = np.random.default_rng(semilla), 650 / 90 * dias, []
    for _ in range(veces):
        q = replace(u, urg=rng.gamma(dias, 1 / dias), prog=rng.gamma(2 * dias, 1 / dias), alta=rng.beta(.4 * h, .6 * h))
        sal.append([q.urg, q.prog, q.alta] + [costo(q, p) for p in POL[:3]])
    return np.array(sal)


def incertidumbre_del_modelo():
    sal = {}
    for dias, veces in ((90, 1000), (365, 1000), (1825, 1000)):
        r = modelo(dias, veces, dias); D = r[:, 3] - r[:, 4]
        sal[dias] = dict(mejora=D.round(4).tolist() if dias == 90 else None, prog=r[:, 1].round(3).tolist() if dias == 90 else None, alta=r[:, 2].round(4).tolist() if dias == 90 else None,
                         sd=float(D.std()), media=float(D.mean()), rango=np.quantile(D, [.025, .975]).tolist(), positiva=float((D > 0).mean()), minimo=float((D > .05).mean()),
                         costo_regla=np.quantile(r[:, 3], [.025, .5, .975]).tolist())
    casos = [("base", {}), ("urg_baja", dict(urg=.5)), ("urg_alta", dict(urg=1.5)), ("prog_baja", dict(prog=1.5)), ("prog_alta", dict(prog=2.5)), ("alta_lenta", dict(alta=.35)), ("alta_rapida", dict(alta=.45))]
    sal["estres"] = {k: [costo(replace(u, **c), p) for p in POL[:3]] for k, c in casos}
    sal["curva_prog"] = [[x, *[costo(replace(u, prog=x), p) for p in POL[:2]]] for x in np.arange(1, 3.01, .1).round(2).tolist()]
    sal["curva_alta"] = [[x, *[costo(replace(u, alta=x), p) for p in POL[:2]]] for x in np.arange(.3, .501, .01).round(3).tolist()]
    return sal


if __name__ == "__main__":
    sal = dict(exacto={n: costo(u, p) for n, p in zip(NOMBRES, POL)}, red=RED.tolist(), once=ONCE.tolist(), transitorio=transitorio(), comparacion=comparacion(), cien=cien_anos(),
               seleccion=seleccion(), semillas=semillas(), riesgo=riesgo(), modelo=incertidumbre_del_modelo(),
               s04={k: dict(comunes=S4[k]["escogida"], distintas=S4[k]["escogida_distintas"]) for k in redes})
    Path(__file__).with_suffix(".json").write_text(json.dumps(sal))
