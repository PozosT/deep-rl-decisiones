"""Distribución del costo futuro por cuantiles, exacta y con una red (semana 11). La red necesita PyTorch."""
import numpy as np

cola = lambda Q, alfa: Q[..., round(alfa * Q.shape[-1]):].mean(-1)          # CVaR a partir de cuantiles ordenados


def cuantiles_exactos(p, politica=None, criterio=None, N=100, gamma=.95, veces=120):
    """Cuantiles del costo descontado de cada decisión, si después se sigue `politica`.

    Sin política se escoge en cada paso la decisión con menor criterio(cuantiles). Devuelve la tabla (estados, decisiones, N) y la política.
    """
    Z, niveles = np.zeros((p.NE, N)), (np.arange(N) + .5) / N; peso = np.repeat(p.prob / N, N); s = np.arange(p.NE); Q = np.full((p.NE, p.NA, N), 1e9); pi = politica
    for _ in range(veces):
        for i, a in zip(*np.nonzero(p.factible)):
            x = (p.costo[i, a][:, None] + gamma * Z[p.sigue[i, a]]).ravel(); o = x.argsort(); Q[i, a] = x[o][np.minimum(np.searchsorted(peso[o].cumsum(), niveles), len(x) - 1)]
        if politica is None:
            pi = criterio(Q).argmin(1)
        Z = Q[s, pi]
    return Q, pi


def perdida_cuantil(pred, meta, niveles, k=0.0):
    """Pérdida de cuantiles. pred tiene forma (..., N) y meta, (..., M). Con k > 0 se redondea cerca de cero, como en el artículo original."""
    d = meta[..., None, :] - pred[..., :, None]; peso = (niveles[:, None] - (d.detach() < 0).float()).abs(); h = d.abs()
    if k:
        h = (h - .5 * k).where(h > k, .5 * d**2 / k)
    return (peso * h).mean(-1).sum(-1)


def dqn_cuantiles(p, periodos, R=6, N=32, semilla=0, gamma=.95, criterio=None, grupo=64, copia=250, tasa=1e-3, epsilon=.1, ancho=64, escala=20.0, k=0.0, marcas=()):
    """DQN distribucional con N cuantiles por decisión. Con `criterio` se escoge por riesgo en lugar de por el promedio.

    Devuelve, en cada marca, los cuantiles (R, estados, decisiones, N) en unidades de costo.
    """
    import torch
    from q_red import Redes
    rng, r = np.random.default_rng(semilla), np.arange(R); X = torch.tensor(p.entradas, dtype=torch.float32); niveles = (torch.arange(N) + .5) / N
    pena = torch.tensor(np.where(p.factible, 0, 1e9), dtype=torch.float32)[:, :, None]; red = Redes(R, X.shape[1], ancho, p.NA * N, semilla)
    opt, fija = torch.optim.Adam(red.entrenables, lr=tasa), red.copia(); crit = criterio or (lambda Q: Q.mean(-1))
    z = lambda s, w=None: red(X[s], w).reshape(R, -1, p.NA, N) + pena[s]; ordenar = lambda Q: crit(Q.sort(-1).values)
    S, A, C, L = (np.zeros((periodos, R), t) for t in (int, int, float, int)); s = np.full(R, p.inicio); marcas, fotos = set(marcas), {}
    todos = torch.arange(p.NE).expand(R, p.NE); acum = (p.factible / p.factible.sum(1, keepdims=True)).cumsum(1)
    for t in range(periodos):
        with torch.no_grad():
            a = ordenar(z(torch.tensor(s)[:, None]))[:, 0].argmin(1).numpy()
        a = np.where(rng.random(R) < epsilon, (rng.random(R)[:, None] * (1 - 1e-9) > acum[s]).sum(1), a)
        e = p.suceso(R, rng); S[t], A[t], C[t], L[t] = s, a, p.costo[s, a, e], p.sigue[s, a, e]; s = L[t]
        if t >= 500:
            i = rng.integers(0, t + 1, (grupo, R)); hoy, dec, luego = (torch.tensor(m[i, r].T) for m in (S, A, L)); toma = lambda Q, a: Q.gather(2, a[:, :, None, None].expand(-1, -1, 1, N))[:, :, 0]
            with torch.no_grad():
                y = torch.tensor(C[i, r].T / escala, dtype=torch.float32)[:, :, None] + gamma * toma(z(luego, fija), ordenar(z(luego)).argmin(2))
            opt.zero_grad(); perdida_cuantil(toma(z(hoy), dec), y, niveles, k).mean(1).sum().backward(); opt.step()
        if (t + 1) % copia == 0:
            fija = red.copia()
        if t + 1 in marcas:
            with torch.no_grad():
                fotos[t + 1] = z(todos).sort(-1).values.numpy() * escala
    return fotos
