"""Recolección de leche en fincas con cantidad incierta (semana 13).

Un camión sale de la planta y recoge la leche de n fincas. De cada finca se conoce la cantidad media, y la real se sabe al llegar.
Si no cabe toda, se carga lo que cabe y el resto espera. El camión puede volver a la planta a descargar cuando quiera.
Las distancias están en kilómetros, en una región de 40 por 40, y las cantidades en fracciones de la capacidad del camión.
"""
import numpy as np

LADO, N, VARIA = 40.0, 20, .35                            # kilómetros, fincas y coeficiente de variación de la cantidad
MEDIAS = (.06, .30)                                       # cantidad media de una finca, como fracción del camión


def regiones(B, semilla, n=N, medias=MEDIAS):
    """Posiciones (B, n + 1, 2), con la planta en la posición 0, y cantidades medias (B, n + 1)."""
    r = np.random.default_rng(semilla); xy = r.random((B, n + 1, 2)) * LADO; m = r.uniform(*medias, (B, n + 1)); m[:, 0] = 0; return xy, m


def cantidades(m, semilla, varia=VARIA):
    """Cantidad real de cada finca, con distribución gamma y sin pasar de un camión."""
    return np.random.default_rng(semilla).gamma(1 / varia**2, 1, m.shape) * m * varia**2 if varia else m.copy()


distancias = lambda xy: np.sqrt(((xy[:, :, None] - xy[:, None]) ** 2).sum(3))


class Recorrido:
    """Un camión por región. En cada paso va a la finca o a la planta que se le indique."""

    def __init__(self, D, m, q):
        self.D, self.m, self.falta = D, m, np.minimum(q, 1.0).copy(); self.falta[:, 0] = 0; self.B, self.n = m.shape; self.b = np.arange(self.B)
        self.donde, self.cabe, self.km = np.zeros(self.B, int), np.ones(self.B), np.zeros(self.B); self.vista = np.zeros(m.shape, bool); self.fallas = np.zeros(self.B, int); self.vueltas = np.zeros(self.B, int)

    def pendiente(self):
        return self.falta > 1e-9

    def puede(self):
        """Fincas con leche si queda espacio, y la planta si el camión no está en ella. Al terminar solo queda la planta."""
        x = self.pendiente() & (self.cabe > 1e-9)[:, None]; x[:, 0] = (self.donde > 0) | ~self.pendiente().any(1); return x

    def espera(self):
        """Lo que se espera recoger en cada finca. Si ya se visitó y quedó leche, se conoce la cantidad."""
        return np.where(self.vista, self.falta, self.m * self.pendiente())

    def ir(self, j):
        j = np.asarray(j); self.km += self.D[self.b, self.donde, j]; self.vueltas += (j == 0) & (self.donde > 0); self.donde = j; self.cabe = np.where(j == 0, 1.0, self.cabe); c = np.minimum(self.falta[self.b, j], self.cabe)
        self.falta[self.b, j] -= c; self.cabe = self.cabe - c; self.vista[self.b, j] |= j > 0; self.fallas += self.falta[self.b, j] > 1e-9

    def acabo(self):
        return ~self.pendiente().any(1) & (self.donde == 0)


def seguir(D, m, q, regla):
    """Kilómetros y número de veces que la leche no cupo si se sigue regla(r), que devuelve el próximo punto de cada camión."""
    r = Recorrido(D, m, q)
    while not r.acabo().all():
        r.ir(np.where(r.acabo(), 0, regla(r)))
    return r


def cercana(minimo):
    """Va a la finca más cercana y vuelve a la planta cuando queda menos espacio que `minimo`."""
    def regla(r):
        p = r.puede(); d = np.where(p[:, 1:], r.D[r.b, r.donde][:, 1:], np.inf); j = d.argmin(1) + 1; return np.where((r.cabe < minimo) & (r.donde > 0) | ~p[:, 1:].any(1), 0, j)
    return regla


def ahorros(D, m, capacidad=1.0):
    """Rutas de Clarke y Wright con las cantidades medias, mejoradas con intercambios dentro de cada ruta. Una región."""
    n = len(m); R = {i: [i] for i in range(1, n)}; de = {i: i for i in range(1, n)}; carga = {i: m[i] for i in range(1, n)}
    for s, i, j in sorted(((D[i, 0] + D[0, j] - D[i, j], i, j) for i in range(1, n) for j in range(i + 1, n)), reverse=True):
        a, b = de[i], de[j]
        if s <= 0 or a == b or carga[a] + carga[b] > capacidad + 1e-9 or i not in (R[a][0], R[a][-1]) or j not in (R[b][0], R[b][-1]):
            continue
        A = R[a] if R[a][-1] == i else R[a][::-1]; Z = R[b] if R[b][0] == j else R[b][::-1]; R[a] = A + Z; carga[a] += carga.pop(b); del R[b]
        for k in Z:
            de[k] = a
    return [dos_opt(D, r) for r in R.values()]


largo = lambda D, r: sum(D[a, b] for a, b in zip([0, *r], [*r, 0]))


def dos_opt(D, r):
    mejora = True
    while mejora:
        mejora = False
        for i in range(len(r)):
            for j in range(i + 1, len(r)):
                s = r[:i] + r[i:j + 1][::-1] + r[j + 1:]
                if largo(D, s) < largo(D, r) - 1e-9:
                    r, mejora = s, True
    return r


def optimizar(D, m, capacidad=1.0, segundos=.3):
    """Rutas con las cantidades m y capacidad reducida, con el programa de rutas de OR-Tools."""
    from ortools.constraint_solver import pywrapcp, routing_enums_pb2 as e
    n = len(m); k = min(n - 1, int(np.ceil(m.sum() / capacidad)) + 3); g = pywrapcp.RoutingIndexManager(n, k, 0); M = pywrapcp.RoutingModel(g); E = np.round(D * 100).astype(int).tolist(); w = np.ceil(m * 1000).astype(int).tolist()
    a = M.RegisterTransitCallback(lambda i, j: E[g.IndexToNode(i)][g.IndexToNode(j)]); M.SetArcCostEvaluatorOfAllVehicles(a); c = M.RegisterUnaryTransitCallback(lambda i: w[g.IndexToNode(i)]); M.AddDimension(c, 0, int(1000 * capacidad) + 2, True, "carga")
    p = pywrapcp.DefaultRoutingSearchParameters(); p.first_solution_strategy = e.FirstSolutionStrategy.SAVINGS; p.local_search_metaheuristic = e.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH; p.time_limit.FromMilliseconds(int(1000 * segundos)); s = M.SolveWithParameters(p)
    if not s:
        return ahorros(D, m, capacidad)
    R = []
    for v in range(k):
        i, r = s.Value(M.NextVar(M.Start(v))), []
        while not M.IsEnd(i):
            r.append(g.IndexToNode(i)); i = s.Value(M.NextVar(i))
        if r:
            R.append(r)
    return R


def fijas(rutas):
    """Sigue rutas calculadas antes de salir. Si la leche no cabe, va a la planta, vuelve a la misma finca y continúa."""
    L = max(sum(len(r) + 1 for r in R) for R in rutas); plan = np.array([(x := [j for r in R for j in (*r, 0)]) + [0] * (L + 1 - len(x)) for R in rutas]); i = np.zeros(len(rutas), int)
    def regla(r):
        b = r.b; falla = (r.donde > 0) & r.pendiente()[b, r.donde]; regresa = (r.donde == 0) & (i > 0) & r.pendiente()[b, plan[b, np.maximum(i - 1, 0)]]
        j = np.where(falla, 0, np.where(regresa, plan[b, np.maximum(i - 1, 0)], plan[b, np.minimum(i, L)])); avanza = ~falla & ~regresa; i[:] = np.minimum(i + avanza, L)
        # Si al terminar una ruta el camión ya está en la planta, pasa a la siguiente
        otra = avanza & (j == 0) & (r.donde == 0); i[otra] = np.minimum(i[otra] + 1, L); return np.where(otra, plan[b, np.minimum(i - 1, L)], j)
    return regla


def retorno(D, m, varia=VARIA, puntos=101, cuantiles=20):
    """Un solo recorrido por todas las fincas, con la mejor decisión de volver o seguir después de cada una. Una región.

    El orden se fija antes de salir. V[j][c] es la distancia esperada que falta después de atender la finca j con espacio c. Devuelve el orden y,
    para cada posición, si conviene volver a la planta con cada nivel de espacio.
    """
    r0 = ahorros(D, m, 1e9)[0]; mejor = (np.inf, None, None); g = np.linspace(0, 1, puntos); u = np.quantile(np.random.default_rng(0).gamma(1 / varia**2, varia**2, 20000), (np.arange(cuantiles) + .5) / cuantiles) if varia else np.ones(1)
    for r in (r0, r0[::-1]):
        V = np.full(puntos, D[r[-1], 0]); vuelve = np.zeros((len(r), puntos), bool)
        for i in range(len(r) - 2, -2, -1):
            a, b = (r[i] if i >= 0 else 0), r[i + 1]; q = np.minimum(m[b] * u, 1); c = g[:, None]; cabe = c >= q
            # Si no cabe, va a la planta, regresa a la misma finca y carga el resto
            tras = np.where(cabe, np.interp(np.maximum(c - q, 0), g, V), 2 * D[b, 0] + np.interp(1 - (q - c), g, V)).mean(1); directo, por_planta = D[a, b] + tras, D[a, 0] + D[0, b] + tras[-1]
            if i < 0:
                total = D[0, b] + tras[-1]
            else:
                vuelve[i] = por_planta < directo; V = np.minimum(directo, por_planta)
        if total < mejor[0]:
            mejor = (total, r, vuelve)
    return mejor


def con_retorno(planes):
    """Sigue el orden de `retorno` y vuelve a la planta cuando su tabla lo dice."""
    orden = np.array([p[1] for p in planes]); tabla = np.array([p[2] for p in planes]); i = np.full(len(planes), -1); n = orden.shape[1]
    def regla(r):
        b = r.b; falla = (r.donde > 0) & r.pendiente()[b, r.donde]; k = np.maximum(i, 0); regresa = (r.donde == 0) & (i >= 0) & r.pendiente()[b, orden[b, k]]
        fin = ~r.pendiente().any(1); quiere = (r.donde > 0) & ~falla & ~fin & tabla[b, k, np.round(r.cabe * (tabla.shape[2] - 1)).astype(int)]; sigue = ~(falla | regresa | fin | quiere); i[sigue] = np.minimum(i[sigue] + 1, n - 1)
        return np.where(falla | fin | quiere, 0, orden[b, np.maximum(i, 0)])
    return regla


def exacta(D, m, varia=VARIA, puntos=51, cuantiles=20):
    """Mejor política para pocas fincas, con el orden y las vueltas según lo que se recoge. Si algo no cabe, se regresa enseguida por el resto.

    F[S][i][c] es la distancia esperada que falta desde el punto i con espacio c, si están pendientes las fincas del conjunto S.
    """
    n = len(m) - 1; g = np.linspace(0, 1, puntos); u = np.quantile(np.random.default_rng(0).gamma(1 / varia**2, varia**2, 20000), (np.arange(cuantiles) + .5) / cuantiles); F = np.zeros((2**n, n + 1, puntos)); F[0] = D[:, 0][:, None]
    Q = [None] + [np.minimum(m[j] * u, 1) for j in range(1, n + 1)]; c = g[:, None]
    for S in range(1, 2**n):
        J = [j for j in range(1, n + 1) if S >> (j - 1) & 1]; T = {j: np.where(c >= Q[j], np.interp(np.maximum(c - Q[j], 0), g, F[S ^ 1 << (j - 1), j]), 2 * D[j, 0] + np.interp(1 - np.maximum(Q[j] - c, 0), g, F[S ^ 1 << (j - 1), j])).mean(1) for j in J}
        lleno = min(D[0, j] + T[j][-1] for j in J); F[S] = np.minimum(np.min([D[:, j][:, None] + T[j] for j in J], 0), (D[:, 0] + lleno)[:, None])
    return F


def con_tabla(tablas, D, m, varia=VARIA, cuantiles=20):
    """Sigue la política de `exacta` en varias regiones."""
    F = np.array(tablas); B, _, P, G = F.shape; n = P - 1; g = np.linspace(0, 1, G); u = np.quantile(np.random.default_rng(0).gamma(1 / varia**2, varia**2, 20000), (np.arange(cuantiles) + .5) / cuantiles); peso = 1 << np.arange(n); b0 = np.arange(B)
    def despues(b, S, j, c):
        """Distancia esperada después de llegar a la finca j con espacio c."""
        q = np.minimum(m[b, j][:, None] * u, 1); R = F[b, S ^ peso[j - 1], j]; v = lambda x: (lambda k, w: (1 - w) * np.take_along_axis(R, k, 1) + w * np.take_along_axis(R, k + 1, 1))(*(lambda y: (np.minimum(y.astype(int), G - 2), y - np.minimum(y.astype(int), G - 2)))(np.clip(x, 0, 1) * (G - 1)))
        return np.where(c[:, None] >= q, v(c[:, None] - q), 2 * D[b, j, 0][:, None] + v(1 - (q - c[:, None]))).mean(1)
    def regla(r):
        pen = r.pendiente()[:, 1:]; medio = r.vista[:, 1:] & pen; falla = (r.donde > 0) & r.pendiente()[b0, r.donde]; S = (pen * peso).sum(1); mejor, sale = np.full(B, np.inf), np.zeros(B, int)
        for j in range(1, P):
            b = np.nonzero(pen[:, j - 1])[0]; jj = np.full(len(b), j); a = D[b, r.donde[b], j] + despues(b, S[b], jj, r.cabe[b]); z = D[b, r.donde[b], 0] + D[b, 0, j] + despues(b, S[b], jj, np.ones(len(b)))
            for v, s in ((a, j), (np.where(r.donde[b] > 0, z, np.inf), 0)):
                k = v < mejor[b] - 1e-12; mejor[b[k]] = v[k]; sale[b[k]] = s
        return np.where(falla | ~pen.any(1), 0, np.where(medio.any(1), medio.argmax(1) + 1, sale))
    return regla


def con_cuenta(orden, D, m, varia=VARIA):
    """La cuenta de la lectura en cada parada. Vuelve si la probabilidad de que no quepa la siguiente, por los kilómetros de ese viaje, pasa del desvío."""
    u = np.quantile(np.random.default_rng(0).gamma(1 / varia**2, varia**2, 20000), (np.arange(200) + .5) / 200) if varia else np.ones(1); orden = np.array(orden); i = np.full(len(orden), -1); n = orden.shape[1]
    def regla(r):
        b = r.b; falla = (r.donde > 0) & r.pendiente()[b, r.donde]; regresa = (r.donde == 0) & (i >= 0) & r.pendiente()[b, orden[b, np.maximum(i, 0)]]; fin = ~r.pendiente().any(1); s = orden[b, np.minimum(i + 1, n - 1)]
        p = (np.minimum(m[b, s][:, None] * u, 1) > r.cabe[:, None] + 1e-9).mean(1); desvio = D[b, r.donde, 0] + D[b, 0, s] - D[b, r.donde, s]; quiere = (r.donde > 0) & ~falla & ~fin & (p * 2 * D[b, s, 0] > desvio)
        sigue = ~(falla | regresa | fin | quiere); i[sigue] = np.minimum(i[sigue] + 1, n - 1); return np.where(falla | fin | quiere, 0, orden[b, np.maximum(i, 0)])
    return regla
