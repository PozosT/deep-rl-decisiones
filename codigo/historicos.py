"""Aprendizaje con registros de operación, sin simulador (semana 8). DQN y CQL sobre un conjunto fijo de transiciones."""
from dataclasses import replace
import numpy as np
import torch
from q_red import Redes
from unidad20 import ENTRADAS, FACTIBLE, GAMMA, NA, NE, O, W, U20, _C, _L, _R, _T, frecuencia, reserva, un_dia

X, PENA = torch.tensor(ENTRADAS), torch.tensor(np.where(FACTIBLE, 0, 1e9), dtype=torch.float32)
TURNOS = {2: .2, 3: .5, 4: .3}                       # camas que deja libres la persona de turno, y con qué frecuencia


def registros(dias, R, semilla=0, turnos=TURNOS):
    """Transiciones de R unidades operadas por personas. Devuelve estado, decisión, costo y estado siguiente, con forma (dias, R)."""
    rng = np.random.default_rng(semilla); s = np.full(R, 10 * 31 + 6); S, A, C, S2 = np.zeros((dias, R), int), np.zeros((dias, R), int), np.zeros((dias, R)), np.zeros((dias, R), int)
    P = np.array([reserva(r) for r in turnos]); p = np.array(list(turnos.values()))
    for t in range(-60, dias):
        a = P[rng.choice(len(p), R, p=p), s]; c, s2 = un_dia(s, a, rng)
        if t >= 0:
            S[t], A[t], C[t], S2[t] = s, a, c, s2
        s = s2
    return S, A, C, S2


def aprender(datos, cautela=0.0, pasos=20_000, semilla=0, grupo=128, copia=500, tasa=1e-3, ancho=64, escala=100.0, marcas=(), imitar=False):
    """DQN doble con un conjunto fijo de transiciones. `cautela` es el peso de la penalización de CQL.

    imitar=True entrena en su lugar una red que predice la decisión registrada.
    Devuelve, en cada paso de `marcas`, las q (R, 651, 21) en unidades de costo, o los logaritmos si imita.
    """
    S, A, C, S2 = datos; n, R = S.shape; rng = np.random.default_rng(semilla); r, fotos = np.arange(R), {}
    red = Redes(R, 2, ancho, NA, semilla); opt, fija = torch.optim.Adam(red.entrenables, lr=tasa), red.copia()
    for k in range(1, pasos + 1):
        i = rng.integers(n, size=(grupo, R)); s, a, c, s2 = (torch.tensor(m[i, r].T) for m in (S, A, C, S2))
        z = red(X[s]) + (PENA[s] if not imitar else 0); elegida = z.gather(2, a[:, :, None])[:, :, 0]
        if imitar:
            perdida = (torch.logsumexp(z - PENA[s], 2) - elegida).mean(1)
        else:
            with torch.no_grad():
                mejor = (red(X[s2]) + PENA[s2]).argmin(2, keepdim=True)
                y = c.float() / escala + GAMMA * red(X[s2], fija).gather(2, mejor)[:, :, 0]
            perdida = torch.nn.functional.smooth_l1_loss(elegida, y, reduction="none").mean(1)
            if cautela:
                perdida = perdida + cautela * (torch.logsumexp(-z, 2) + elegida).mean(1)
        opt.zero_grad(); perdida.sum().backward(); opt.step()
        if k % copia == 0:
            fija = red.copia()
        if k in marcas:
            with torch.no_grad():
                q = red(X.expand(R, NE, 2)).numpy()
            fotos[k] = np.where(FACTIBLE, -q if imitar else q * escala, np.inf)
    return fotos


def costo_turnos(turnos=TURNOS, veces=400):
    """Costo descontado por día, con la medida J, si la persona de turno sigue decidiendo como hasta ahora."""
    P, p = np.array([reserva(r) for r in turnos]), np.array(list(turnos.values())); k = (O + P) * 31 + W - P
    v, hoy = np.zeros((21, 31)), _R[:, None] + _C[None, :]
    for _ in range(veces):
        v = (p[:, None] * (hoy + GAMMA * _T @ v @ _L.T).ravel()[k]).sum(0).reshape(21, 31)
    return float((1 - GAMMA) * frecuencia(reserva(3)) @ v.ravel())


def politica_estimada(dias, rng):
    """Política óptima del modelo con las tasas que se estiman contando llegadas y altas durante `dias` días."""
    camas = int(17 * dias)                                   # días de cama ocupada, cerca de 17 por día
    u = replace(U20, urg=rng.poisson(U20.urg * dias) / dias, prog=rng.poisson(U20.prog * dias) / dias, alta=rng.binomial(camas, U20.alta) / camas)
    return u.optimo()[1].ravel()
