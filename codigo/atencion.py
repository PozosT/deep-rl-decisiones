"""Modelo de atención entrenado con REINFORCE para la recolección (semana 13). Necesita PyTorch.

La referencia de cada recorrido es el promedio de los otros recorridos de la misma región, que comienzan en fincas distintas y reciben
las mismas cantidades.
"""
import numpy as np
import torch
from torch import nn
from rutas import LADO, Recorrido, VARIA, cantidades, distancias, regiones


class Capa(nn.Module):
    def __init__(self, d, cabezas):
        super().__init__(); self.a = nn.MultiheadAttention(d, cabezas, batch_first=True); self.f = nn.Sequential(nn.Linear(d, 2 * d), nn.ReLU(), nn.Linear(2 * d, d)); self.n1, self.n2 = nn.LayerNorm(d), nn.LayerNorm(d)

    def forward(self, h):
        x = self.n1(h); h = h + self.a(x, x, x, need_weights=False)[0]; return h + self.f(self.n2(h))


class Atencion(nn.Module):
    """Representa cada punto con los demás una sola vez, y en cada paso compara el estado del camión con todos."""

    def __init__(self, d=64, cabezas=4, capas=2):
        super().__init__(); self.d, self.cab = d, cabezas; self.punto, self.planta = nn.Linear(4, d), nn.Linear(2, d); self.capas = nn.ModuleList(Capa(d, cabezas) for _ in range(capas))
        self.q, self.k, self.v, self.llave = nn.Linear(2 * d + 2, d), nn.Linear(d, d), nn.Linear(d, d), nn.Linear(d, d); self.sale, self.dinamica = nn.Linear(d, d), nn.Linear(3, 1)

    def codificar(self, xy, m):
        """xy y m de (regiones, puntos). Las posiciones se miden desde la planta."""
        z = (xy - xy[:, :1]) / LADO; r = z.norm(dim=2, keepdim=True); h = torch.cat([self.planta(torch.cat([z[:, :1, :1] * 0 + 1, m.sum(1)[:, None, None] / 4], 2)), self.punto(torch.cat([z, r, 4 * m[:, :, None]], 2)[:, 1:])], 1)
        for c in self.capas:
            h = c(h)
        return dict(h=h, k=self.k(h), v=self.v(h), llave=self.llave(h), media=h.mean(1))

    def puntajes(self, e, donde, cabe, espera, km, puede):
        """donde y cabe de (regiones, camiones). espera, km y puede tienen además un valor por punto."""
        B, P, n = puede.shape; d = self.d; c = self.cab; h = e["h"].gather(1, donde[:, :, None].expand(-1, -1, d)); q = self.q(torch.cat([h, e["media"][:, None].expand(-1, P, -1), cabe[:, :, None], (espera.sum(2) / 4)[:, :, None]], 2))
        parte = lambda x: x.reshape(B, -1, c, d // c).transpose(1, 2); din = self.dinamica(torch.stack([km / LADO, 4 * espera, (espera > cabe[:, :, None]).float()], 3))[:, :, :, 0]
        a = (parte(q) @ parte(e["k"]).transpose(2, 3) / (d // c)**.5 + din[:, None]).masked_fill(~puede[:, None], -1e9).softmax(3); g = self.sale((a @ parte(e["v"])).transpose(1, 2).reshape(B, P, d))
        return (10 * torch.tanh(g @ e["llave"].transpose(1, 2) / d**.5 + din)).masked_fill(~puede, -1e9)


def recorrer(red, xy, m, q, primeras=None, azar=None, grad=False):
    """Recorre cada región con uno o varios camiones a la vez. Devuelve los recorridos y la suma de los logaritmos de las probabilidades."""
    B, n = m.shape; P = 1 if primeras is None else primeras.shape[1]; rep = lambda x: np.repeat(x, P, 0); r = Recorrido(rep(distancias(xy)), rep(m), rep(q)); T = lambda x: torch.as_tensor(np.asarray(x, "float32")); suma, i = 0.0, np.arange(B * P)
    with torch.set_grad_enabled(grad):
        e = red.codificar(T(xy), T(m)); paso = 0
        while not r.acabo().all():
            fin = r.acabo(); pu = r.puede()
            z = red.puntajes(e, torch.as_tensor(r.donde).reshape(B, P), T(r.cabe).reshape(B, P), T(r.espera()).reshape(B, P, n), T(r.D[i, r.donde]).reshape(B, P, n), torch.as_tensor(pu).reshape(B, P, n)); lp = z.log_softmax(2).reshape(B * P, n)
            if paso == 0 and primeras is not None:
                a = primeras.reshape(-1)
            elif azar is None:
                a = lp.detach().argmax(1).numpy()
            else:
                a = torch.multinomial(lp.detach().exp(), 1, generator=azar)[:, 0].numpy()
            if grad and not (paso == 0 and primeras is not None):
                suma = suma + lp[i, a] * torch.as_tensor(~fin)
            r.ir(np.where(fin, 0, a)); paso += 1
    return r, suma


def entrenar(rondas=3000, B=48, semilla=0, tasa=5e-4, varia=VARIA, n=20, inicios=12, marcas=(), **red):
    """n es el número de fincas, o un par con el menor y el mayor si cambia de una ronda a otra. Devuelve la red en cada marca."""
    torch.manual_seed(semilla); g = torch.Generator().manual_seed(semilla); red = Atencion(**red); opt = torch.optim.Adam(red.parameters(), lr=tasa); fotos = {}
    for t in range(1, rondas + 1):
        opt.param_groups[0]["lr"] = tasa * min(1, 2 * (1 - (t - 1) / rondas)); s = 10**7 * (semilla + 1) + t; k = n if isinstance(n, int) else int(np.random.default_rng(s).integers(n[0], n[1] + 1)); xy, m = regiones(B, s, k); q = cantidades(m, s + 5 * 10**6, varia); ini = np.tile(np.arange(1, k + 1)[:inicios], (B, 1))
        r, lp = recorrer(red, xy, m, q, ini, g, True); c = torch.as_tensor(r.km.reshape(B, -1) / LADO, dtype=torch.float32); ven = c - c.mean(1, keepdim=True)
        opt.zero_grad(); (ven * lp.reshape(B, -1)).mean().backward(); nn.utils.clip_grad_norm_(red.parameters(), 1.0); opt.step()
        if t in marcas:
            fotos[t] = {k: v.clone() for k, v in red.state_dict().items()}
    return red, fotos


def decidir(red, xy, m, q):
    """Kilómetros con la decisión de mayor probabilidad en cada paso. La primera finca también la escoge la red."""
    return recorrer(red, xy, m, q)[0]
