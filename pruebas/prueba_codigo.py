"""Los ejercicios de código aceptan la solución y reconocen cada error. Corre sin navegador."""
import json, subprocess, sys
from pathlib import Path
raiz = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(raiz / "app"))
from revisor import revisar

js = "const s=require('./app/semanas/%s');console.log(JSON.stringify(s.secciones.flatMap(x=>x.ejercicios).filter(e=>e.tipo==='codigo')))"
fallas = 0
for archivo in sorted((raiz / "app" / "semanas").glob("*.js")):
    ejs = json.loads(subprocess.run(["node", "-e", js % archivo.name], cwd=raiz, capture_output=True, text=True, check=True).stdout)
    for ej in ejs:
        esp = {}
        exec(ej["prueba"], esp)
        pedidos, dados = {e["id"] for e in ej["errores"]}, {n for n, _ in esp["errores"]}
        ok = pedidos == dados
        envoltura = lambda expr: f"_p = {{}}\nexec({ej['prueba']!r}, _p)\ndef {ej['funcion']}(*x): return {expr}(*x)\n"
        ok &= json.loads(revisar(envoltura("_p['correcta']"), ej["funcion"], ej["prueba"]))["ok"]
        for i, (nombre, _) in enumerate(esp["errores"]):
            r = json.loads(revisar(envoltura(f"_p['errores'][{i}][1]"), ej["funcion"], ej["prueba"]))
            if r["ok"] or r["error"] != nombre:
                print("  ", ej["id"], "esperaba", nombre, "y obtuvo", r); ok = False
        ini = json.loads(revisar(ej.get("ayuda", "") + ej["inicial"], ej["funcion"], ej["prueba"]))
        ok &= not ini["ok"]
        print("bien " if ok else "FALLA", archivo.stem, ej["id"], "| plantilla sin completar:", ini["error"])
        fallas += not ok
sys.exit(fallas)
