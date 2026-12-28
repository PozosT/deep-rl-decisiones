"""PPO y SAC en la unidad de 20 camas (semana 7). Necesita PyTorch.

Las dos funciones entrenan R políticas al mismo tiempo, cada una con sus propias unidades simuladas. Se minimizan costos,
así que la ventaja negativa es la buena y el máximo de los artículos aparece aquí como un mínimo, o al contrario.
"""
import math
import numpy as np
import torch
from q_red import Redes
from unidad20 import CAMAS, ENTRADAS, FACTIBLE, GAMMA, NE, O, W, un_dia

X, PENA = torch.tensor(ENTRADAS), torch.tensor(np.where(FACTIBLE, 0, -1e9), dtype=torch.float32)
INICIO = 6 * 31 + 2


def log_probabilidades(actor, s):
    """Logaritmo de la probabilidad de cada decisión factible, con forma (R, n, decisiones)."""
    z = actor(X[s])
    return torch.log_softmax(z + PENA[s] if z.shape[2] == 21 else z, 2)


def ventajas(costo, v, gamma, lam):
    """Ventaja con decaimiento lam. `costo` tiene T días y `v` tiene T + 1, con el tiempo en el primer eje."""
    A, suma = np.zeros_like(costo), 0.0
    for t in reversed(range(len(costo))):
        suma = costo[t] + gamma * v[t + 1] - v[t] + gamma * lam * suma
        A[t] = suma
    return A


def ppo(rondas, R=12, semilla=0, unidades=16, dias=64, epocas=8, grupo=128, corte=.2, lam=.9, entropia=.003, tasa=1e-3, ancho=64, escala=100.0, marcas=(), base=True, reservar=False):
    """PPO. Cada ronda opera `unidades` unidades durante `dias` días y corrige la política con esos datos `epocas` veces.

    base=False      quita el valor del estado y deja como ventaja el costo observado hasta el final de la ronda.
    reservar=True   la decisión es cuántas camas dejar libres, de 0 a 10, en lugar de cuántos pacientes admitir.
    Devuelve, en cada ronda de `marcas`, las probabilidades (R, 651, decisiones) y los valores (R, 651).
    """
    rng = np.random.default_rng(semilla); torch.manual_seed(semilla)
    actor, critico = Redes(R, 2, ancho, 11 if reservar else 21, semilla), Redes(R, 2, ancho, 1, semilla + 1000)
    opt = torch.optim.Adam(actor.entrenables + critico.entrenables, lr=tasa)
    s, fotos, M, f = np.full((R, unidades), INICIO), {}, dias * unidades, torch.arange(R)[:, None]
    for ronda in range(1, rondas + 1):
        S, A, C = np.zeros((dias + 1, R, unidades), int), np.zeros((dias, R, unidades), int), np.zeros((dias, R, unidades), "float32")
        with torch.no_grad():
            for t in range(dias):
                acum = log_probabilidades(actor, torch.tensor(s)).exp().numpy().cumsum(2)
                a = np.minimum((rng.random((R, unidades, 1)) * acum[:, :, -1:] >= acum).sum(2), acum.shape[2] - 1)
                S[t], A[t] = s, a
                C[t], s = un_dia(s, admitir(a, s) if reservar else a, rng)
            S[dias] = s
            v = critico(X[torch.tensor(S).permute(1, 0, 2).reshape(R, -1)]).reshape(R, dias + 1, unidades).permute(1, 0, 2).numpy()
        ven = ventajas(C / escala, v, GAMMA, lam)
        plano = lambda m: torch.tensor(np.moveaxis(m, 1, 0).reshape(R, -1).copy())
        hoy, dec, ven_, meta = plano(S[:-1]), plano(A), plano(ven.astype("float32")), plano((ven + v[:-1]).astype("float32"))
        if not base:
            ven_ = plano(ventajas(C / escala, 0 * v, GAMMA, 1.0).astype("float32"))
        else:
            ven_ = (ven_ - ven_.mean(1, keepdim=True)) / (ven_.std(1, keepdim=True) + 1e-8)
        with torch.no_grad():
            antes = log_probabilidades(actor, hoy).gather(2, dec[:, :, None])[:, :, 0]
        opt.param_groups[0]["lr"] = tasa * (1 - (ronda - 1) / rondas)
        for _ in range(epocas):
            orden = torch.tensor(rng.permuted(np.tile(np.arange(M), (R, 1)), axis=1))
            for j in range(0, M, grupo):
                i = orden[:, j:j + grupo]; h, d, g = hoy[f, i], dec[f, i], ven_[f, i]
                lp = log_probabilidades(actor, h)
                razon = (lp.gather(2, d[:, :, None])[:, :, 0] - antes[f, i]).exp()
                p_actor = torch.maximum(razon * g, razon.clamp(1 - corte, 1 + corte) * g).mean(1)
                ent = -(lp.exp() * lp.clamp(min=-30)).sum(2).mean(1)
                p_critico = ((critico(X[h])[:, :, 0] - meta[f, i])**2).mean(1)
                opt.zero_grad(); (p_actor - entropia * ent + p_critico).sum().backward(); opt.step()
        if ronda in marcas:
            with torch.no_grad():
                todos = torch.arange(NE).expand(R, NE)
                fotos[ronda] = log_probabilidades(actor, todos).exp().numpy(), critico(X[todos])[:, :, 0].numpy() * escala
    return fotos


def admitir(camas_libres, s, u=None):
    """Admisiones que dejan `camas_libres` camas. Con `u` uniforme, 3,4 camas son 4 con probabilidad 0,4 y 3 con 0,6."""
    r = np.rint(camas_libres) if u is None else np.floor(camas_libres + u)
    return np.minimum(W[s], np.maximum(CAMAS - O[s] - r, 0)).astype(int)


def sac(dias, R=12, semilla=0, grupo=64, tasa=1e-3, mezcla=.005, ancho=64, escala=100.0, temperatura=None, memoria=60_000, tope=10.0, marcas=()):
    """SAC. La decisión es la fracción de `tope` camas que se deja libre para urgencias, un número entre 0 y 1.

    temperatura=None la ajusta para que la entropía de la política se mantenga cerca de -1.
    Devuelve, en cada día de `marcas`, las camas libres medias (R, 651), su dispersión y la temperatura de cada política.
    """
    rng = np.random.default_rng(semilla); torch.manual_seed(semilla)
    actor, q1, q2 = Redes(R, 2, ancho, 2, semilla), Redes(R, 3, ancho, 1, semilla + 1000), Redes(R, 3, ancho, 1, semilla + 2000)
    f1, f2 = q1.copia(), q2.copia()
    lt = torch.full((R, 1), math.log(temperatura or .1), requires_grad=temperatura is None)
    oa, oc = torch.optim.Adam(actor.entrenables, lr=tasa), torch.optim.Adam(q1.entrenables + q2.entrenables, lr=tasa)
    ot = torch.optim.Adam([lt], lr=tasa) if temperatura is None else None

    def muestra(x):
        m, l = actor(x).split(1, 2); l = l.clamp(-5, 1); z = m + l.exp() * torch.randn_like(m)
        a = torch.tanh(z)
        return a, (-.5 * ((z - m) / l.exp())**2 - l - .5 * math.log(2 * math.pi) - torch.log(1 - a**2 + 1e-6))[:, :, 0]

    S, A, C = np.zeros((dias + 1, R), int), np.zeros((dias, R), "float32"), np.zeros((dias, R), "float32")
    s, r, fotos = np.full(R, INICIO), np.arange(R), {}
    for t in range(dias):
        with torch.no_grad():
            a = muestra(X[torch.tensor(s)[:, None]])[0][:, 0, 0].numpy() if t >= 500 else rng.uniform(-1, 1, R).astype("float32")
        S[t], A[t] = s, a
        C[t], s = un_dia(s, admitir((a + 1) / 2 * tope, s, rng.random(R)), rng); S[t + 1] = s
        if t >= 500:
            i = rng.integers(max(0, t + 1 - memoria), t + 1, (grupo, R))
            hoy, luego, dec, cos = X[torch.tensor(S[i, r].T)], X[torch.tensor(S[i + 1, r].T)], torch.tensor(A[i, r].T)[:, :, None], torch.tensor(C[i, r].T) / escala
            temp = lt.exp().detach()
            with torch.no_grad():
                a2, l2 = muestra(luego); e2 = torch.cat([luego, a2], 2)
                y = cos + GAMMA * (torch.maximum(q1(e2, f1), q2(e2, f2))[:, :, 0] + temp * l2)
            e = torch.cat([hoy, dec], 2)
            oc.zero_grad(); sum(((q(e)[:, :, 0] - y)**2).mean(1).sum() for q in (q1, q2)).backward(); oc.step()
            an, ln = muestra(hoy); en = torch.cat([hoy, an], 2)
            oa.zero_grad(); (torch.maximum(q1(en), q2(en))[:, :, 0] + temp * ln).mean(1).sum().backward(); oa.step()
            if ot:
                ot.zero_grad(); (-(lt.exp() * (ln.detach() - 1))).mean(1).sum().backward(); ot.step()
            with torch.no_grad():
                for f, q in ((f1, q1), (f2, q2)):
                    for x, y_ in zip(f, q.p):
                        x.lerp_(y_, mezcla)
        if t + 1 in marcas:
            with torch.no_grad():
                m, l = actor(X.expand(R, NE, 2)).split(1, 2)
                fotos[t + 1] = ((torch.tanh(m[:, :, 0]) + 1) / 2 * tope).numpy(), l[:, :, 0].clamp(-5, 1).exp().numpy(), lt.exp().detach().numpy()[:, 0].copy()
    return fotos
