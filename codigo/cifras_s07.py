"""Cifras de la semana 7. Escribe cifras_s07.json, que leen las páginas. Necesita PyTorch y cifras_s06.json.

    python cifras_s07.py        cerca de una hora con cuatro procesadores

Si el archivo ya existe, solo entrena las variantes que faltan. Para repetir todo hay que borrarlo primero.
"""
import json
import multiprocessing as mp
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
import torch
from comparar import media_intercuartilica, remuestreo
from politica import admitir, ppo, sac
from unidad20 import NE, costo, costo_diario, simular

torch.set_num_threads(1)
S, RONDAS, POR_RONDA, DIAS = 12, 600, 16 * 64, 60_000
PPO = dict(ppo=dict(), ppo_reserva=dict(reservar=True), sin_base=dict(base=False), una_epoca=dict(epocas=1), sin_corte=dict(corte=1e6),
           lam_0=dict(lam=0.0), lam_1=dict(lam=1.0), entropia_0=dict(entropia=0.0), entropia_alta=dict(entropia=.03), tasa_alta=dict(tasa=3e-3), tasa_baja=dict(tasa=3e-4))
SAC = dict(sac=dict(), temperatura_alta=dict(temperatura=.03), temperatura_baja=dict(temperatura=1e-5), sac_tasa_alta=dict(tasa=3e-3), sac_tasa_baja=dict(tasa=3e-4))


def corrida(nombre):
    if nombre in PPO:
        marcas = list(range(20, RONDAS + 1, 20)); f = ppo(RONDAS, R=S, marcas=marcas, **PPO[nombre])
        P = np.array([f[k][0] for k in marcas]); pi = P.argmax(3)
        if PPO[nombre].get("reservar"):
            pi = admitir(pi, np.arange(NE))
        extra = dict(entropia=(-(P * np.log(np.maximum(P, 1e-12))).sum(3)).mean((1, 2)).round(4).tolist(), dias=[k * POR_RONDA for k in marcas])
    else:
        marcas = list(range(2000, DIAS + 1, 2000)); f = sac(DIAS, R=S, marcas=marcas, **SAC[nombre])
        libres = np.array([f[k][0] for k in marcas]); pi = admitir(libres, np.arange(NE))
        extra = dict(temperatura=np.array([f[k][2] for k in marcas]).mean(1).round(6).tolist(), dias=marcas, libres=libres[-1, 0].round(2).tolist())
    sim = simular(pi[-10:], 3650, 99).mean(1).reshape(10, S); cual = sim.argmin(0), np.arange(S)
    J = costo(pi).reshape(len(marcas), S)
    return nombre, dict(costo=J.round(4).tolist(), escogida=J[-10:][cual].round(4).tolist(), promedio=costo_diario(pi[-10:][cual]).round(4).tolist(), politicas=pi[-10:][cual].tolist(), **extra)


if __name__ == "__main__":
    archivo = Path(__file__).with_suffix(".json"); hechas = json.loads(archivo.read_text())["corridas"] if archivo.exists() else {}
    with ProcessPoolExecutor(4, mp_context=mp.get_context("spawn")) as ex:
        nuevas = dict(ex.map(corrida, [v for v in SAC | PPO if v not in hechas]))
    sal = {k: (hechas | nuevas)[k] for k in PPO | SAC}
    for c in sal.values():
        c["iqm"] = float(media_intercuartilica(c["escogida"])); c["intervalo"] = remuestreo(c["escogida"], media_intercuartilica)
    archivo.write_text(json.dumps(dict(corridas=sal)))
