"""Cifras de la semana 8. Escribe cifras_s08.json, que leen las páginas. Necesita PyTorch.

    python cifras_s08.py        cerca de quince minutos con un procesador
"""
import json
from pathlib import Path
import numpy as np
import torch
from comparar import media_intercuartilica, remuestreo
from historicos import aprender, costo_turnos, politica_estimada, registros
from planeacion import dcl, escenarios, mejor_decision, simular_decision, visitar
from unidad20 import FACTIBLE, MAXIMO, costo, costo_diario, frecuencia, optimo, reserva, valor

torch.set_num_threads(2)
S, VARIADA, FIJA = 12, {1: .3, 2: .4, 3: .2, 4: .1}, {3: 1.0}
v, OPT, Q = optimo(); REGLA = reserva(3); D = frecuencia(REGLA); red = lambda x, d=4: np.round(x, d).tolist()


def resumen(x):
    return dict(costo=red(x), iqm=float(media_intercuartilica(x)), intervalo=[float(z) for z in remuestreo(x, media_intercuartilica)])


# 1. Un estado con cada decisión simulada, siguiendo después la regla de tres camas
s0, n = 12 * 31 + 6, 4000; a = np.arange(MAXIMO[s0] + 1); fila = np.full((len(a), 1), s0)
com = simular_decision(fila, a[:, None], REGLA, escenarios((1, n), 60, np.random.default_rng(1))); dis = simular_decision(fila, a[:, None], REGLA, escenarios((len(a), n), 60, np.random.default_rng(2)))
estado = dict(costo=red(com.mean(1), 2), sd=float(com[3].std(ddof=1)), sd_dif_comunes=red((com - com[4]).std(1, ddof=1), 2), sd_dif_distintos=red((dis - dis[4]).std(1, ddof=1), 2), optimo=red(Q[s0][:len(a)], 2),
              veinte=red(com[:, :20].mean(1), 1), acierta={str(m): [float(np.mean([x[:, i:i + m].mean(1).argmin() == com.mean(1).argmin() for i in range(0, n - m + 1, m)])) for x in (com, dis)] for m in (10, 40, 160)})
una = visitar(REGLA, 2000, np.random.default_rng(3)); un_paso = [mejor_decision(una, REGLA, 256, semilla=4, comunes=c, mitades=m) for c in (True, False) for m in (True, False)]
vr = valor(REGLA)[0]                                    # costo exacto de cada decisión si después se sigue la regla
from unidad20 import DESPUES, GAMMA, _C, _L, _R, _T
G = (_R[:, None] + _C[None, :] + GAMMA * _T @ vr.reshape(21, 31) @ _L.T).ravel(); QR = np.where(FACTIBLE, G[DESPUES], np.inf); MEJORADA = QR.argmin(1)
perdida = [float((QR[una, x[0]] - QR[una].min(1)).mean()) for x in un_paso]
busqueda = dict(zip(("comunes_mitades", "comunes", "distintos_mitades", "distintos"), [dict(perdida=p, dias=int(x[1] * 60)) for p, x in zip(perdida, un_paso)]))

# 2. DCL desde dos políticas
D_ = {}
for nombre, ini, op in (("regla", REGLA, {}), ("sin_reserva", reserva(0), {}), ("pocos", REGLA, dict(M=32)), ("pocos_distintos", REGLA, dict(M=32, comunes=False))):
    P = [dcl(ini, rondas=3, n=4000, semilla=k, **op) for k in range(S)]; J = np.array([costo(p) for p, _ in P])
    D_[nombre] = dict(rondas=red(J), dias=P[0][1], final=resumen(J[:, 3]), promedio=red(costo_diario([p[3] for p, _ in P])), politica=P[0][0][3].tolist())
    print(nombre, np.median(J, 0).round(4), P[0][1], flush=True)

# 3. Aprendizaje con registros
H = dict(turnos=costo_turnos(VARIADA), fija=costo_turnos(FIJA)); PASOS = (500, 1000, 2000, 4000, 6000, 8000, 10_000)
for anos in (1, 3, 10):
    datos = registros(365 * anos, S, 10 + anos, VARIADA)
    for nombre, op in (("0", {}), ("0.01", dict(cautela=.01)), ("0.1", dict(cautela=.1)), ("1", dict(cautela=1.0)), ("imitar", dict(imitar=True))):
        f = aprender(datos, marcas=PASOS, pasos=PASOS[-1], semilla=anos, **op); J = np.array([costo(q.argmin(2)) for q in f.values()])
        H[f"{anos}_{nombre}"] = dict(resumen(J[-1]), curva=red(np.median(J, 1)), predicho=None if nombre == "imitar" else red([float(np.median(.05 * q.min(2) @ D)) for q in f.values()], 3), politica=f[PASOS[-1]][0].argmin(1).tolist())
        print(anos, nombre, H[f"{anos}_{nombre}"]["iqm"], H[f"{anos}_{nombre}"]["predicho"], flush=True)
    rng = np.random.default_rng(anos); H[f"{anos}_modelo"] = resumen(costo([politica_estimada(365 * anos, rng) for _ in range(S)]))
    if anos == 3:
        s, a_ = datos[0].ravel(), datos[1].ravel(); H["cobertura"] = red(np.histogram2d(s, a_, bins=(range(652), range(22)))[0].sum(1), 0); H["en_12_6"] = np.bincount(a_[s == s0], minlength=7).tolist()
f = aprender(registros(1095, S, 7, FIJA), 1.0, pasos=PASOS[-1], marcas=PASOS); H["fija_1"] = resumen(costo(f[PASOS[-1]].argmin(2)))
rng = np.random.default_rng(90); H["90_dias_modelo"] = resumen(costo([politica_estimada(90, rng) for _ in range(S)]))
Path(__file__).with_suffix(".json").write_text(json.dumps(dict(estado=estado, busqueda=busqueda, mejorada=float(costo(MEJORADA)[0]), dcl=D_, historicos=H, pasos=PASOS)))
