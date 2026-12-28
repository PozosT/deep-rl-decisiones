"""Distribución de ayuda a ocho municipios después de un desastre (semana 14).

Cada mañana se sabe cuántas cargas hay en la bodega y qué vías están abiertas, y se decide cuántas cargas se envían a cada municipio.
Una carga alcanza para 10.000 personas durante un día. Un municipio que no recibe acumula días sin ayuda, y el costo de cada día adicional
es mayor que el del anterior. Todo se simula para muchas emergencias a la vez.
"""
import numpy as np

MUNICIPIOS = ("La Ribera", "Puerto Nuevo", "San Roque", "El Carmen", "Monteverde", "Santa Rita", "Las Palmas", "El Alto")
GENTE = np.array([14, 10, 8, 6, 4, 4, 3, 3.0])            # miles de personas que dependen de la ayuda
CIERRA = np.array([.03, .10, .05, .20, .25, .10, .30, .35])       # probabilidad de que una vía abierta se cierre de un día al otro
ABRE = np.array([.80, .50, .60, .40, .30, .50, .30, .25])         # probabilidad de que una vía cerrada se abra
CAMIONES, BODEGA, CABE, DIAS = 8, 20, 4.0, 30              # cargas por día, capacidad de la bodega, capacidad de un municipio en cargas, y duración
LLEGA = (np.array([0, 3, 6, 9, 14]), np.array([.25, .25, .30, .15, .05]))         # cargas que llegan a la bodega en un día
VARIA = .25                                              # variación del consumo de un día a otro
costo_dias = lambda k: k * (k + 1) / 2                   # costo por cada mil personas en un día, con k días sin ayuda


class Emergencia:
    """B emergencias. `hay` son las cargas en cada municipio, `sin` los días sin ayuda, `via` si se puede llegar y `bodega` lo disponible."""

    def __init__(self, B, semilla, gente=GENTE, cierra=CIERRA, abre=ABRE, llega=LLEGA, camiones=CAMIONES, dias=DIAS):
        self.gente, self.cierra, self.abre, self.camiones, self.dias, self.B, self.n = np.asarray(gente, float), np.asarray(cierra), np.asarray(abre), camiones, dias, B, len(gente); r = np.random.default_rng(semilla)
        # Todo el azar se sortea al comienzo, para que dos políticas enfrenten la misma emergencia
        self.cargas = np.append(r.choice(llega[0], (B, dias), p=llega[1]), np.zeros((B, 1), int), 1); self.uv = r.random((B, dias, self.n)); self.uso = np.clip(1 + VARIA * r.standard_normal((B, dias, self.n)), .4, 1.6) * self.gente / 10
        self.t = 0; self.hay = np.zeros((B, self.n)); self.sin = np.zeros((B, self.n)); self.via = r.random((B, self.n)) < .5; self.bodega = np.minimum(6 + self.cargas[:, 0], BODEGA); self.costo = np.zeros((B, self.n)); self.llego = self.cargas[:, 0]

    def cupo(self):
        """Cargas enteras que caben en cada municipio con la vía abierta."""
        return np.where(self.via, np.floor(CABE - self.hay + 1e-9), 0).astype(int)

    def limite(self):
        return np.minimum(self.bodega, self.camiones)

    def dia(self, x):
        """Entrega x cargas y simula el día. Devuelve el costo de cada municipio."""
        x = np.asarray(x); t = self.t; self.bodega = self.bodega - x.sum(1); h = self.hay + x; u = self.uso[:, t]; falta = np.clip(1 - h / u, 0, 1); self.hay = np.maximum(h - u, 0); self.sin = (self.sin + 1) * falta
        c = self.gente * costo_dias(self.sin); self.costo += c; self.via = np.where(self.via, self.uv[:, t] >= self.cierra, self.uv[:, t] < self.abre); self.t += 1; self.llego = self.cargas[:, self.t]; self.bodega = np.minimum(self.bodega + self.llego, BODEGA); return c


def repartir(e, puntaje):
    """Reparte carga por carga. puntaje(e, x) devuelve la prioridad de darle otra carga a cada municipio, con x ya asignadas. No reparte si es 0 o menos."""
    x, cupo, queda, b = np.zeros((e.B, e.n), int), e.cupo(), e.limite().copy(), np.arange(e.B)
    for _ in range(e.camiones):
        p = np.where((x < cupo) & (queda > 0)[:, None], puntaje(e, x), -np.inf); j = p.argmax(1); si = p[b, j] > 0; x[b[si], j[si]] += 1; queda[si] -= 1
        if not si.any():
            break
    return x


# ---------- Reglas ----------
proporcional = lambda e: repartir(e, lambda e, x: e.gente / (x + 1))                                   # según la población
peor = lambda e: repartir(e, lambda e, x: np.where(e.hay + x < e.gente / 10, 1 + e.sin * 100 + e.gente / 10, 1e-6 + 1e-3 / (e.hay + x + .1)))          # primero el que lleva más días sin ayuda
cobertura = lambda dias: lambda e: repartir(e, lambda e, x: np.maximum(dias - (e.hay + x) * 10 / e.gente, 0))         # el de menos días de reserva, hasta `dias`


def reserva(b, c):
    """Reserva de b días, y de c días adicionales según la duración esperada de un cierre. La prioridad es la necesidad por persona."""
    def regla(e):
        meta = b + c * e.cierra / e.abre; return repartir(e, lambda e, x: np.maximum(meta - (e.hay + x) * 10 / e.gente, 0) * e.gente**.5 * (1 + e.sin))
    return regla


def fondo(b, c, g):
    """Como `reserva`, pero las últimas g cargas de la bodega se guardan para los municipios que no tienen ni para medio día."""
    def regla(e):
        meta = b + c * e.cierra / e.abre
        def puntaje(e, x):
            d = (e.hay + x) * 10 / e.gente; return np.where((e.bodega - x.sum(1) > g)[:, None] | (d < .5), np.maximum(meta - d, 0) * e.gente**.5 * (1 + e.sin), 0)
        return repartir(e, puntaje)
    return regla


def simular(politica, B, semilla, **otros):
    e = Emergencia(B, semilla, **otros)
    while e.t < e.dias:
        e.dia(politica(e))
    return e
