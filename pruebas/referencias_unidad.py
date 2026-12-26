"""Escribe en JSON los valores del modelo en Python, para comparar la versión en JavaScript."""
import json, sys
from dataclasses import replace
from pathlib import Path
raiz = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(raiz / "codigo"))
from unidad_camas import Unidad

salida = []
for cambio in [{}, {"c_remision": 40.0}, {"urg": 2.0}, {"c_remision": 3.0, "gamma": 0.8}]:
    u = replace(Unidad(), **cambio)
    V, pi, _ = u.optimo()
    salida.append(dict(cambio=cambio, V=V.tolist(), pi=pi.tolist(), miope=u.miope().tolist(),
                       costo=float(u.evaluar(pi)[1]["costo"]),
                       reserva=[float(u.evaluar(u.reserva(r))[1]["costo"]) for r in range(4)]))
(raiz / "pruebas" / "referencias_unidad.json").write_text(json.dumps(salida))
