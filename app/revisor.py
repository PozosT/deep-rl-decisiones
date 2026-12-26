"""Revisa el código del estudiante. Lo ejecuta Python en el navegador (Pyodide).

Cada ejercicio define `correcta`, `errores` (versiones con un error conocido) y `casos`. Si la
función del estudiante coincide en todos los casos con una versión equivocada, ese es el error.
"""
import copy
import io
import json
import sys
import traceback


def _plano(x):
    """Lista de números y claves, en orden fijo, para comparar resultados anidados."""
    if isinstance(x, dict):
        return [v for k in sorted(x, key=str) for v in [str(k)] + _plano(x[k])]
    if isinstance(x, (list, tuple)):
        return [v for y in x for v in _plano(y)]
    return [x]


def _iguales(a, b, tol):
    pa, pb = _plano(a), _plano(b)
    if len(pa) != len(pb):
        return False
    for x, y in zip(pa, pb):
        num = isinstance(x, (int, float)) and isinstance(y, (int, float))
        if num and not abs(x - y) <= tol or not num and x != y:
            return False
    return True


def _texto(x):
    if isinstance(x, float):
        return f"{x:.4f}".rstrip("0").rstrip(".")
    if isinstance(x, dict):
        return "{" + ", ".join(f"{k!r}: {_texto(v)}" for k, v in x.items()) + "}"
    if isinstance(x, (list, tuple)):
        a, b = ("(", ")") if isinstance(x, tuple) else ("[", "]")
        return a + ", ".join(_texto(v) for v in x) + b
    return repr(x)


def revisar(codigo, funcion, prueba):
    salida, real = io.StringIO(), sys.stdout
    sys.stdout = salida
    try:
        r = _revisar(codigo, funcion, prueba)
    finally:
        sys.stdout = real
    r["impreso"] = salida.getvalue()[:4000]
    return json.dumps(r, ensure_ascii=False)


def _linea(e):
    marcos = [m for m in traceback.extract_tb(e.__traceback__) if m.filename == "<estudiante>"]
    return f" (línea {marcos[-1].lineno})" if marcos else ""


def _revisar(codigo, funcion, prueba):
    espacio = {"__name__": "estudiante"}
    try:
        exec(compile(codigo, "<estudiante>", "exec"), espacio)
    except SyntaxError as e:
        return dict(ok=False, error="sintaxis", detalle=f"Línea {e.lineno}: {e.msg}.")
    except Exception as e:
        return dict(ok=False, error="excepcion", detalle=f"{type(e).__name__}{_linea(e)}: {e}.")
    f = espacio.get(funcion)
    if not callable(f):
        return dict(ok=False, error="sin_funcion")

    p = {}
    exec(prueba, p)
    tol, dadas, buenas = p.get("tol", 1e-6), [], []
    for args in p["casos"]:
        buenas.append(p["correcta"](*copy.deepcopy(args)))
        try:
            dadas.append(f(*copy.deepcopy(args)))
        except Exception as e:
            return dict(ok=False, error="excepcion", detalle=f"{type(e).__name__}{_linea(e)}: {e}.")
    if all(_iguales(a, b, tol) for a, b in zip(dadas, buenas)):
        return dict(ok=True, casos=len(buenas))
    if all(d is None for d in dadas):
        return dict(ok=False, error="sin_return")
    k = next(i for i, (a, b) in enumerate(zip(dadas, buenas)) if not _iguales(a, b, tol))
    describir = p.get("describir", lambda *a: ", ".join(_texto(x) for x in a))
    r = dict(ok=False, caso=describir(*p["casos"][k]), obtenido=_texto(dadas[k]), esperado=_texto(buenas[k]))
    for nombre, mala in p["errores"]:
        if all(_iguales(a, mala(*copy.deepcopy(c)), tol) for a, c in zip(dadas, p["casos"])):
            return dict(r, error=nombre)
    forma = len(_plano(dadas[k])) != len(_plano(buenas[k]))
    return dict(r, error="forma" if forma else "otro")
