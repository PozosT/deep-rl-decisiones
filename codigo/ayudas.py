"""Formato de cifras y figuras de las páginas del curso."""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LinearSegmentedColormap

AZUL, ROJO, VERDE, OCRE = "#1f4e79", "#c0392b", "#2f855a", "#b7791f"
RAMPA = LinearSegmentedColormap.from_list("azul", ["#eef3f8", AZUL])
plt.rcParams.update({"figure.dpi": 110, "axes.spines.top": False, "axes.spines.right": False})


def es(x, d=1, signo=False, pct=False):
    """Número para el texto: coma decimal, punto de miles y signo menos tipográfico."""
    v = 100 * x if pct else x
    s = f"{v:+,.{d}f}" if signo else f"{v:,.{d}f}"
    if float(s.replace(",", "")) == 0:
        s = f"{0:.{d}f}"
    return s.replace("-", "−").translate(str.maketrans(",.", ".,")) + (" %" if pct else "")


def coma(ax):
    """Coma decimal en el eje horizontal."""
    ax.xaxis.set_major_formatter(lambda v, _: es(v, 1))


def mapa(ax, datos, titulo="", marca=None, fmt="{:.0f}", vmax=None, size=9):
    """Mapa de estados: camas ocupadas (filas) por pacientes en espera (columnas)."""
    vmax = vmax or max(datos.max(), 1)
    ax.imshow(datos, origin="lower", cmap=RAMPA, vmin=0, vmax=vmax)
    for (o, w), v in np.ndenumerate(datos):
        ax.text(w, o, fmt.format(v), ha="center", va="center", fontsize=size,
                color="white" if v > 0.45 * vmax else "#1f2933")
        if marca is not None and marca[o, w]:
            ax.add_patch(plt.Rectangle((w - .46, o - .46), .92, .92, fill=False, ec=ROJO, lw=1.8))
    ax.set_xticks(range(datos.shape[1]))
    ax.set_yticks(range(datos.shape[0]))
    ax.tick_params(length=0)
    ax.set_xlabel("Pacientes en espera")
    ax.set_ylabel("Camas ocupadas")
    ax.set_title(titulo, fontsize=11)
    for borde in ax.spines.values():
        borde.set_visible(False)
