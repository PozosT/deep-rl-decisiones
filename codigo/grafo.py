"""Red de grafos y PPO para programar la planta (semana 12). Necesita PyTorch.

El grafo tiene un nodo por orden y uno por máquina. Una orden se une con la máquina que le toca ahora y con la que sigue.
"""
import numpy as np
import torch
from torch import nn
from planta import Ordenes, Planta, ordenes

RASGOS, RASGOS_M = 8, 2


def observar(p, J=40):
    """Rasgos de hasta J órdenes que están en la planta. Las que esperan la máquina libre van primero."""
    esp = p.esperan(); en = (p.o.llega <= p.t[:, None] + 1e-9) & (p.fin > 1e8); orden = np.argsort(np.where(esp, 0, np.where(en, 1, 2)) * 1e7 + p.o.vence, 1, kind="stable")[:, :J]; toma = lambda x: np.take_along_axis(x, orden, 1)
    t = p.t[:, None]; resta = p.resta(); hol = p.o.vence - t - resta; h0, h1 = p.horas(), p.horas(1)
    x = np.stack([toma(v) for v in (h0 / 3, h1 / 3, resta / 6, np.clip(hol / 10, -3, 3), np.exp(-np.maximum(hol, 0) / 5), p.o.peso / 2, np.log(np.maximum(h0, .1) / p.o.peso), np.clip(p.listo - t, 0, 10) / 3)], 2)
    y = np.stack([np.maximum(p.libre - t, 0) / 3, np.arange(p.o.M)[None] == p.m[:, None]], 2)
    return dict(x=x.astype("float32"), y=y.astype("float32"), ahora=toma(p.maquina()), sigue=toma(p.maquina(1)), hay=toma(en), puede=toma(esp), m=p.m.copy()), orden


class Red(nn.Module):
    """Puntaje de cada orden que espera y valor del estado. Con `vueltas=0` cada orden se evalúa sola, sin mensajes."""

    def __init__(self, ancho=48, vueltas=2):
        super().__init__(); capa = lambda e, s=ancho: nn.Sequential(nn.Linear(e, ancho), nn.ReLU(), nn.Linear(ancho, s)); self.vueltas = vueltas
        self.orden, self.maquina = capa(RASGOS), capa(RASGOS_M); self.a_maquina = nn.ModuleList(capa(3 * ancho) for _ in range(vueltas)); self.a_orden = nn.ModuleList(capa(3 * ancho) for _ in range(vueltas))
        self.puntaje, self.valor = capa(3 * ancho if vueltas else ancho, 1), capa(3 * ancho, 1)

    def forward(self, o):
        h, g, hay = self.orden(o["x"]), self.maquina(o["y"]), o["hay"].float()[:, :, None]; M = g.shape[1]
        une = lambda k: nn.functional.one_hot(o[k] + 1, M + 1)[:, :, 1:].float() * hay; A, S = une("ahora"), une("sigue")          # (plantas, órdenes, máquinas)
        for am, ao in zip(self.a_maquina, self.a_orden):
            g = g + am(torch.cat([g, A.transpose(1, 2) @ h / 4, S.transpose(1, 2) @ h / 4], 2)); h = h + ao(torch.cat([h, A @ g, S @ g], 2))
        todo = (h * hay).sum(1) / 8; mia = g[torch.arange(len(g)), o["m"]]; ancha = lambda v: v[:, None].expand(-1, h.shape[1], -1)
        z = self.puntaje(torch.cat([h, ancha(mia), ancha(todo)], 2) if self.vueltas else h)[:, :, 0]
        return z.masked_fill(~o["puede"], -1e9), self.valor(torch.cat([todo, mia, g.mean(1)], 1))[:, 0]


tensores = lambda o: {k: torch.as_tensor(v) for k, v in o.items()}


def simular_red(o, red, J=40):
    """Atraso ponderado de cada orden si siempre se escoge la de mayor puntaje."""
    p = Planta(o); b = np.arange(o.B)
    with torch.no_grad():
        while p.vivas.any():
            ob, orden = observar(p, J); p.decidir(orden[b, red(tensores(ob))[0].argmax(1).numpy()])
    return o.peso * np.maximum(p.fin - o.vence, 0)


def entrenar(rondas=150, B=48, largo=64, N=90, semilla=0, vueltas=2, ancho=48, epocas=4, grupo=512, corte=.2, beta=.02, lam=.95, entropia=.005, tasa=7e-4, escala=30.0, J=40, crear=ordenes, marcas=()):
    """PPO con descuento por hora, exp(-beta). Cada planta recibe N órdenes y vuelve a comenzar con otras. Devuelve la red en cada marca."""
    torch.manual_seed(semilla); red = Red(ancho, vueltas); opt = torch.optim.Adam(red.parameters(), lr=tasa); fotos = {}
    p = Planta(crear(B, N, 10**6 * (semilla + 1))); rng = np.random.default_rng(semilla); b = np.arange(B); serie = 0
    for ronda in range(1, rondas + 1):
        Ob, A, L, V, C, G, F = [], [], [], [], [], [], []
        for t in range(largo):
            ob, orden = observar(p, J)
            with torch.no_grad():
                z, v = red(tensores(ob)); lp = torch.log_softmax(z, 1)
            a = np.minimum((rng.random((B, 1)) >= lp.exp().numpy().cumsum(1)).sum(1), J - 1); a = np.where(ob["puede"][b, a], a, z.argmax(1).numpy())
            Ob.append(ob); A.append(a); L.append(lp.numpy()[b, a]); V.append(v.numpy()); p.decidir(orden[b, a]); C.append(p.costo / escala); G.append(np.exp(-beta * p.dt)); F.append(~p.vivas)
            if not p.vivas.all():
                serie += 1; reponer(p, crear(B, N, 10**6 * (semilla + 1) + serie), ~p.vivas)
        with torch.no_grad():
            V.append(red(tensores(observar(p, J)[0]))[1].numpy())
        ven, suma = np.zeros((largo, B), "float32"), 0.0
        for t in reversed(range(largo)):
            sig = np.where(F[t], 0, 1); suma = C[t] + G[t] * V[t + 1] * sig - V[t] + G[t] * lam * suma * sig; ven[t] = suma
        plano = {k: torch.as_tensor(np.concatenate([o[k] for o in Ob])) for k in Ob[0]}; a, antes, g, meta = (torch.as_tensor(np.asarray(x).reshape(-1)) for x in (A, L, ven, ven + np.array(V[:-1]))); g = (g - g.mean()) / (g.std() + 1e-8); meta = meta.float()
        opt.param_groups[0]["lr"] = tasa * (1 - (ronda - 1) / rondas)
        for _ in range(epocas):
            for i in torch.as_tensor(rng.permutation(len(a))).split(grupo):
                z, v = red({k: x[i] for k, x in plano.items()}); lp = torch.log_softmax(z, 1); razon = (lp.gather(1, a[i][:, None])[:, 0] - antes[i]).exp(); ent = -(lp.exp() * lp.clamp(min=-30)).sum(1).mean()
                perdida = torch.maximum(razon * g[i], razon.clamp(1 - corte, 1 + corte) * g[i]).mean() - entropia * ent + .5 * ((v - meta[i])**2).mean(); opt.zero_grad(); perdida.backward(); nn.utils.clip_grad_norm_(red.parameters(), 1.0); opt.step()
        if ronda in marcas:
            fotos[ronda] = {k: v.clone() for k, v in red.state_dict().items()}
    return red, fotos


def reponer(p, nuevas, cuales):
    """Reemplaza las plantas terminadas por otras que comienzan vacías."""
    q = Planta(nuevas)
    for k in ("llega", "maq", "hor", "vence", "peso", "pasos", "resta"):
        getattr(p.o, k)[cuales] = getattr(nuevas, k)[cuales]
    for k in ("t", "paso", "listo", "libre", "fin", "m", "vivas"):
        getattr(p, k)[cuales] = getattr(q, k)[cuales]
