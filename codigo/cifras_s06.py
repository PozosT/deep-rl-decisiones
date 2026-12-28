"""Cifras de la semana 6. Escribe cifras_s06.json, que leen las páginas. Necesita PyTorch.

    python cifras_s06.py        cerca de una hora con cuatro procesadores

Si el archivo ya existe, solo entrena las variantes que faltan. Para repetir todo hay que borrarlo primero.
"""
import json
import multiprocessing as mp
from concurrent.futures import ProcessPoolExecutor
from dataclasses import replace
from pathlib import Path
import numpy as np
import torch
from comparar import cvar, intervalo, media_intercuartilica, remuestreo
from dqn import dqn
from unidad20 import NE, U20, W, costo, costo_diario, frecuencia, optimo, reserva, simular, valor

torch.set_num_threads(1)
S, DIAS, CADA = 12, 60_000, 2_000                    # semillas, días de entrenamiento y días entre revisiones
VARIANTES = dict(posdecision=dict(posdecision=True), posdecision_doble=dict(posdecision=True, doble=True), dqn=dict(), doble=dict(doble=True), duelo=dict(duelo=True), pasos=dict(pasos=3),
                 doble_duelo=dict(doble=True, duelo=True), tasa_baja=dict(doble=True, tasa=3e-4), tasa_alta=dict(doble=True, tasa=3e-3),
                 copia_corta=dict(doble=True, copia=50), copia_larga=dict(doble=True, copia=3000), memoria_corta=dict(doble=True, memoria=2000),
                 prioridad=dict(doble=True, prioridad=True), combinada=dict(doble=True, duelo=True, pasos=3, prioridad=True))
v, OPT, _ = optimo()
REGLA = reserva(3)
D = frecuencia(REGLA)


def corrida(nombre):
    marcas = range(CADA, DIAS + 1, CADA)
    fotos = dqn(DIAS, R=S, marcas=marcas, **VARIANTES[nombre])
    q = np.array([fotos[t] for t in marcas]); pi = q.argmin(3)                         # (revisiones, semillas, 651)
    propio = valor(pi).reshape(len(marcas), S, NE)
    sim = simular(pi[-10:], 3650, 99).mean(1).reshape(10, S); cual = sim.argmin(0), np.arange(S)
    J = costo(pi).reshape(len(marcas), S)
    return nombre, dict(costo=J.round(4).tolist(), predicho=(.05 * q.min(3) @ D).round(4).tolist(), propio=(.05 * propio @ D).round(4).tolist(),
                        escogida=J[-10:][cual].round(4).tolist(), promedio=costo_diario(pi[-10:][cual]).round(4).tolist(), politicas=pi[-10:][cual].tolist())


def ficha(red, anos=1000):
    """Comparación de la red f(y, z) de la primera semilla con la regla de tres camas."""
    x = simular([REGLA, red], 365 * anos, 2026); anual = x.reshape(2, anos, 365).mean(2); mes = x[:, :365 * anos // 30 * 30].reshape(2, -1, 30).sum(2)
    casos = dict(base={}, prog_alta=dict(prog=5.0), prog_baja=dict(prog=4.0), alta_lenta=dict(alta=.37), alta_rapida=dict(alta=.43), urg_alta=dict(urg=3.0), urg_baja=dict(urg=2.0))
    dif = red - REGLA
    return dict(mejora=[float(z) for z in intervalo(anual[0] - anual[1])], cien=[float(z) for z in intervalo((anual[0] - anual[1])[:100])], cvar=[float(cvar(m, .95)) for m in mes], promedio=costo_diario([REGLA, red]).tolist(), J=costo([REGLA, red]).tolist(),
                tasas={k: [float(replace(U20, **c).evaluar(p.reshape(21, 31))[1]["costo"]) for p in (REGLA, red)] for k, c in casos.items()},
                mas=float(D[dif > 0].sum()), menos=float(D[dif < 0].sum()), lista_larga=[float(frecuencia(p)[W >= 20].sum()) for p in (REGLA, red)])


if __name__ == "__main__":
    reglas = [reserva(r) for r in range(6)]
    sal = dict(marcas=list(range(CADA, DIAS + 1, CADA)), optimo=float(costo(OPT)[0]), optimo_promedio=float(costo_diario(OPT)[0]), reglas=costo(reglas).tolist(), reglas_promedio=costo_diario(reglas).tolist(),
               politica_optima=OPT.tolist(), frecuencia=D.round(6).tolist())
    archivo = Path(__file__).with_suffix(".json"); hechas = json.loads(archivo.read_text())["corridas"] if archivo.exists() else {}
    with ProcessPoolExecutor(4, mp_context=mp.get_context("spawn")) as ex:
        nuevas = dict(ex.map(corrida, [v for v in VARIANTES if v not in hechas]))
    sal["corridas"] = {k: (hechas | nuevas)[k] for k in VARIANTES}
    for c in sal["corridas"].values():
        c["iqm"] = float(media_intercuartilica(c["escogida"])); c["intervalo"] = remuestreo(c["escogida"], media_intercuartilica)
    sal["ficha"] = ficha(np.array(sal["corridas"]["posdecision"]["politicas"][0]))
    archivo.write_text(json.dumps(sal))
