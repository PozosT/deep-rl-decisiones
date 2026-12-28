"""Problema de 10 trabajos y 10 máquinas de Fisher y Thompson, publicado en 1963 (semana 12). Necesita OR-Tools.

Cada línea es un trabajo, con diez pares de máquina y duración. El menor tiempo para terminar todos es 930.
"""
from ortools.sat.python import cp_model

DATOS = """0 29 1 78 2 9 3 36 4 49 5 11 6 62 7 56 8 44 9 21
0 43 2 90 4 75 9 11 3 69 1 28 6 46 5 46 7 72 8 30
1 91 0 85 3 39 2 74 8 90 5 10 7 12 6 89 9 45 4 33
1 81 2 95 0 71 4 99 6 9 8 52 7 85 3 98 9 22 5 43
2 14 0 6 1 22 5 61 3 26 4 69 8 21 7 49 9 72 6 53
2 84 1 2 5 52 3 95 8 48 9 72 0 47 6 65 4 6 7 25
1 46 0 37 3 61 2 13 6 32 5 21 9 32 8 89 7 30 4 55
2 31 0 86 1 46 5 74 4 32 6 88 8 19 9 48 7 36 3 79
0 76 1 69 3 76 5 51 2 85 9 11 6 40 7 89 4 26 8 74
1 85 0 13 2 61 6 7 8 64 9 76 5 47 3 52 4 90 7 45"""


def resolver(procesos=4):
    """Menor tiempo para terminar todos los trabajos, si se demostró que es óptimo, y segundos que tardó."""
    m, usa, fin = cp_model.CpModel(), {}, []
    for linea in DATOS.splitlines():
        v, antes = list(map(int, linea.split())), 0
        for maquina, dura in zip(v[::2], v[1::2]):
            s = m.new_int_var(0, 2000, ""); m.add(s >= antes); usa.setdefault(maquina, []).append(m.new_fixed_size_interval_var(s, dura, "")); antes = s + dura
        fin.append(antes)
    for x in usa.values():
        m.add_no_overlap(x)
    total = m.new_int_var(0, 2000, "")
    for f in fin:
        m.add(total >= f)
    m.minimize(total); s = cp_model.CpSolver(); s.parameters.num_workers = procesos; e = s.solve(m); return int(s.objective_value), e == cp_model.OPTIMAL, s.wall_time


if __name__ == "__main__":
    print(resolver())
