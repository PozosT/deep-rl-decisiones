"""Comprobaciones para el simulador del proyecto (semana 15). Solo necesita NumPy.

Su problema se escribe como una clase con dos métodos.

    reiniciar(semilla)   comienza un período nuevo y devuelve el estado
    paso(decision)       devuelve el estado siguiente, el costo y si el período terminó

y con la función opciones(estado), que devuelve la lista de decisiones posibles. Una política es una función que recibe el estado y
devuelve una decisión. Al final hay un ejemplo completo, la carga de un carro eléctrico durante la noche.

    python proyecto.py   corre el ejemplo
"""
import numpy as np


def periodo(problema, politica, semilla):
    """Costo de un período completo."""
    s, total, fin = problema.reiniciar(semilla), 0.0, False
    while not fin:
        s, c, fin = problema.paso(politica(s)); total += c
    return total


def comparar(problema, nueva, actual, semillas):
    """Costo promedio de las dos políticas y su diferencia con un intervalo del 95 %. Las dos enfrentan los mismos períodos."""
    a, b = (np.array([periodo(problema, p, k) for k in semillas]) for p in (nueva, actual)); d = a - b; e = 1.96 * d.std(ddof=1) / len(d)**.5
    return dict(nueva=a.mean(), actual=b.mean(), diferencia=d.mean(), intervalo=(d.mean() - e, d.mean() + e), gana=(d < 0).mean())


def revisar(problema, opciones, semillas=range(20), largo=10_000):
    """Busca errores frecuentes en un simulador. Devuelve la lista de problemas que encontró, que debería quedar vacía."""
    fallas, azar = [], lambda k: (lambda g: lambda s: (lambda o: o[g.integers(len(o))])(opciones(s)))(np.random.default_rng(k)); totales = []
    for k in semillas:
        s, fin, pasos, total = problema.reiniciar(k), False, 0, 0.0; elige = azar(k)
        while not fin and pasos < largo:
            if not opciones(s):
                fallas.append(f"En el estado {s} no hay ninguna decisión posible."); break
            s, c, fin = problema.paso(elige(s)); pasos += 1; total += c
            if not np.isfinite(c):
                fallas.append(f"El costo del paso {pasos} no es un número."); break
        if pasos == largo:
            fallas.append(f"Con la semilla {k} el período no termina después de {largo} pasos.")
        totales.append(total)
    if [periodo(problema, azar(k), k) for k in semillas] != totales:
        fallas.append("La misma semilla y las mismas decisiones dan costos distintos. Todo el azar debe depender de la semilla.")
    if len(set(totales)) == 1:
        fallas.append("Todas las semillas dan el mismo costo. Revise si la semilla se usa.")
    return list(dict.fromkeys(fallas))


# ---------- Ejemplo ----------
class Carga:
    """Un carro llega a las 8 de la noche con la batería baja y sale a las 6 de la mañana. Cada hora se decide si se carga, a un precio incierto."""

    HORAS, FALTA, KWH = 10, 4, 7.0                         # horas en la casa, horas de carga que necesita y energía de cada hora

    def reiniciar(self, semilla):
        g = np.random.default_rng(semilla); self.precios = np.round(600 + np.cumsum(g.normal(-15, 60, self.HORAS))).clip(200); self.t, self.falta = 0, self.FALTA; return self.estado()

    def estado(self):
        return self.HORAS - self.t, self.falta, float(self.precios[min(self.t, self.HORAS - 1)])

    def paso(self, carga):
        c = carga * self.KWH * self.precios[self.t]; self.falta -= carga; self.t += 1; fin = self.t == self.HORAS
        return self.estado(), c + fin * self.falta * 15_000, fin          # cada hora de carga que falta en la mañana cuesta 15.000 pesos en un cargador público


def opciones(s):
    return [0, 1] if s[1] > 0 else [0]


enseguida = lambda s: int(s[1] > 0)
barato = lambda s: int(s[1] > 0 and (s[2] < 520 or s[1] >= s[0]))         # espera un precio bajo, pero carga si ya no hay tiempo

if __name__ == "__main__":
    print("Problemas en el simulador:", revisar(Carga(), opciones) or "ninguno"); r = comparar(Carga(), barato, enseguida, range(1000, 2000))
    print(f"Cargar enseguida cuesta {r['actual']:,.0f} pesos por noche y esperar un precio bajo, {r['nueva']:,.0f}."); print("Diferencia, {:,.0f} pesos, con un intervalo de {:,.0f} a {:,.0f}.".format(r["diferencia"], *r["intervalo"]))
