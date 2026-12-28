"""Aproximación del valor y PPO para distribuir ayuda (semana 14). Necesita PyTorch.

El valor se separa por municipio. La misma red estima el costo futuro de cada uno a partir de sus cargas, sus días sin ayuda, su vía y su gente.
"""
import copy
import numpy as np
import torch
from torch import nn
from ayuda import CABE, Emergencia, repartir

GAMMA, ESCALA = .95, 100.0


def rasgos(e, x):
    """Datos de cada municipio después de entregarle x cargas, con forma (emergencias, municipios, 8)."""
    h = e.hay + x; dias = h * 10 / e.gente; f = lambda v: np.broadcast_to(v, h.shape)
    return np.stack([h / 2, np.minimum(dias, 10) / 5, np.maximum(1 - dias, 0), e.sin / 5, e.via, f(e.gente / 10), f(e.cierra * 3), f(e.abre)], 2).astype("float32")


class Valor(nn.Module):
    """Costo futuro de un municipio, dividido por 100."""

    def __init__(self, ancho=64):
        super().__init__(); self.r = nn.Sequential(nn.Linear(8, ancho), nn.ReLU(), nn.Linear(ancho, ancho), nn.ReLU(), nn.Linear(ancho, 1))

    def forward(self, x):
        return self.r(x)[..., 0]


def segun_valor(red, precio=0.0):
    """Da cada carga al municipio donde más reduce el costo futuro, si la reducción pasa de `precio`."""
    def politica(e):
        # Costo futuro de cada municipio con 0, 1, ..., CABE cargas adicionales
        K = int(CABE) + 2
        with torch.no_grad():
            V = red(torch.as_tensor(np.stack([rasgos(e, np.full((e.B, e.n), k)) for k in range(K)]))).numpy() * ESCALA
        b, i = np.indices((e.B, e.n)); return repartir(e, lambda e, x: V[np.minimum(x, K - 2), b, i] - V[np.minimum(x, K - 2) + 1, b, i] - precio)
    return politica


def entrenar_valor(rondas=150, B=64, semilla=0, epocas=4, grupo=1024, lam=.9, tasa=1e-3, prueba=.1, marcas=(), inicial=None, **otros):
    """Simula con la política que da la red, ajusta la red a los costos observados y repite. Una fracción de los repartos es al azar."""
    torch.manual_seed(semilla); rng = np.random.default_rng(semilla); red = Valor(); opt = torch.optim.Adam(red.parameters(), lr=tasa); fotos = {}; meta_red = copy.deepcopy(red)
    for ronda in range(1, rondas + 1):
        e = Emergencia(B, 10**6 * (semilla + 1) + ronda, **otros); X, C = [], []; pol = segun_valor(red) if ronda > 5 or inicial is None else inicial
        while e.t < e.dias:
            x = pol(e); azar = rng.random(B) < prueba; y = repartir(e, lambda e, x: rng.random((e.B, e.n))); x = np.where(azar[:, None], y, x); X.append(rasgos(e, x)); C.append(e.dia(x) / ESCALA)
        X, C = np.array(X), np.array(C)
        with torch.no_grad():
            V = meta_red(torch.as_tensor(X)).numpy()
        # Costo observado hasta el día siguiente, combinado con el valor de la red después de la próxima entrega. El último día se deja por fuera
        G = np.zeros_like(C); s = V[-1]
        for t in reversed(range(e.dias - 1)):
            s = C[t] + GAMMA * ((1 - lam) * V[t + 1] + lam * s); G[t] = s
        A, Y = torch.as_tensor(X[:-1].reshape(-1, 8)), torch.as_tensor(G[:-1].reshape(-1).astype("float32"))
        opt.param_groups[0]["lr"] = tasa * (1 - .9 * (ronda - 1) / rondas)
        for _ in range(epocas):
            for i in torch.as_tensor(rng.permutation(len(Y))).split(grupo):
                perdida = ((red(A[i]) - Y[i]) ** 2).mean(); opt.zero_grad(); perdida.backward(); nn.utils.clip_grad_norm_(red.parameters(), 1.0); opt.step()
        meta_red.load_state_dict(red.state_dict())
        if ronda in marcas:
            fotos[ronda] = {k: v.clone() for k, v in red.state_dict().items()}
    return red, fotos


class Actor(nn.Module):
    """Puntaje de darle la siguiente carga a cada municipio y de guardar lo que queda, y valor del estado."""

    def __init__(self, ancho=64):
        super().__init__(); capa = lambda e, s: nn.Sequential(nn.Linear(e, ancho), nn.ReLU(), nn.Linear(ancho, s)); self.uno, self.puntaje, self.guardar, self.valor = capa(10, ancho), capa(2 * ancho + 3, 1), capa(ancho + 3, 1), capa(ancho + 3, 1)

    def forward(self, x, g, puede):
        h = self.uno(x); m = torch.cat([h.mean(1), g], 1); z = torch.cat([self.puntaje(torch.cat([h, m[:, None].expand(-1, h.shape[1], -1)], 2))[..., 0], self.guardar(m)], 1)
        return z.masked_fill(~puede, -1e9), self.valor(m)[:, 0]


def observar(e, x, quedan):
    r = np.concatenate([rasgos(e, x), np.stack([x / 2, e.cupo() - x > 0], 2)], 2).astype("float32"); g = np.stack([quedan / 5, (e.bodega - x.sum(1)) / 10, np.full(e.B, e.t / 30)], 1).astype("float32")
    p = np.concatenate([(x < e.cupo()) & (quedan > 0)[:, None], np.ones((e.B, 1), bool)], 1); return r, g, p


def segun_actor(red, rng=None, guarda=None):
    """Reparto del día, carga por carga. Con rng se sortea y en `guarda` queda lo necesario para entrenar."""
    def politica(e):
        x, quedan, sigue, b = np.zeros((e.B, e.n), int), e.limite().copy(), np.ones(e.B, bool), np.arange(e.B)
        while sigue.any():
            o = observar(e, x, quedan)
            with torch.no_grad():
                z, v = red(*map(torch.as_tensor, o)); lp = torch.log_softmax(z, 1).numpy()
            a = lp.argmax(1) if rng is None else np.minimum((rng.random((e.B, 1)) >= np.exp(lp).cumsum(1)).sum(1), e.n); a = np.where(o[2][b, a], a, z.argmax(1).numpy())
            if guarda is not None:
                guarda.append((*o, a, lp[b, a], v.numpy(), sigue.copy()))
            da = sigue & (a < e.n); x[b[da], a[da]] += 1; quedan[da] -= 1; sigue = da & (quedan > 0)
        return x
    return politica


def entrenar_ppo(rondas=300, B=64, semilla=0, epocas=4, grupo=2048, corte=.2, lam=.95, entropia=.003, tasa=1e-3, marcas=(), **otros):
    torch.manual_seed(semilla); rng = np.random.default_rng(semilla); red = Actor(); opt = torch.optim.Adam(red.parameters(), lr=tasa); fotos = {}
    for ronda in range(1, rondas + 1):
        e = Emergencia(B, 10**6 * (semilla + 1) + ronda, **otros); G, C, ult = [], [], []; pol = segun_actor(red, rng, G)
        while e.t < e.dias:
            n = len(G); x = pol(e); C += [np.zeros(B)] * (len(G) - n - 1) + [e.dia(x).sum(1) / (5 * ESCALA)]; ult += [False] * (len(G) - n - 1) + [True]
        with torch.no_grad():
            fin = red(*map(torch.as_tensor, observar(e, np.zeros((B, e.n), int), e.limite())))[1].numpy()
        # Hacia atrás. Las cargas de un mismo día no se descuentan, y el costo del día se le asigna a la última decisión de cada emergencia
        ven, suma, vs, pend, desc = np.zeros((len(G), B)), np.zeros(B), fin, np.zeros(B), np.ones(B)
        for t in reversed(range(len(G))):
            if ult[t]:
                pend, desc = C[t], np.full(B, GAMMA)
            v, act = G[t][5], G[t][6]; d = pend + desc * vs - v; s = d + desc * lam * suma; ven[t] = np.where(act, s, 0); suma = np.where(act, s, suma); vs = np.where(act, v, vs); pend = np.where(act, 0, pend); desc = np.where(act, 1, desc)
        act = np.array([g[6] for g in G]).reshape(-1); pl = lambda k: torch.as_tensor(np.concatenate([g[k] for g in G])[act]); X, H, P, a, antes, v0 = (pl(k) for k in range(6)); g = torch.as_tensor(ven.reshape(-1)[act].astype("float32")); meta = v0 + g; g = (g - g.mean()) / (g.std() + 1e-8)
        opt.param_groups[0]["lr"] = tasa * (1 - .95 * (ronda - 1) / rondas)
        for _ in range(epocas):
            for i in torch.as_tensor(rng.permutation(len(a))).split(grupo):
                z, v = red(X[i], H[i], P[i]); lp = torch.log_softmax(z, 1); q = (lp.gather(1, a[i][:, None])[:, 0] - antes[i]).exp(); ent = -(lp.exp() * lp.clamp(min=-30)).sum(1).mean()
                perdida = torch.maximum(q * g[i], q.clamp(1 - corte, 1 + corte) * g[i]).mean() - entropia * ent + .5 * ((v - meta[i]) ** 2).mean(); opt.zero_grad(); perdida.backward(); nn.utils.clip_grad_norm_(red.parameters(), .5); opt.step()
        if ronda in marcas:
            fotos[ronda] = {k: v.clone() for k, v in red.state_dict().items()}
    return red, fotos
