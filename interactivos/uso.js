// Opciones de hoy en la unidad de 20 camas con otros supuestos, para el panel de la semana 9. Necesita unidad.js.
// Funciona en el navegador (window.Uso) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const nodo = typeof module !== "undefined" && module.exports;
  const U = nodo ? require("./unidad.js") : raiz.Unidad;
  const BASE = { camas: 20, lista: 30, urg: 2.5, prog: 4.5, gamma: 1, tope: 18 };

  // Política que minimiza el costo promedio de largo plazo, por iteración de valor relativa al estado (10, 6).
  function resolver(par, tol = 1e-3) {
    const m = U.modelo(Object.assign({}, BASE, par)); let V = Array.from({ length: m.p.camas + 1 }, () => new Array(m.p.lista + 1).fill(0)), r, costo, cambio;
    do {
      r = U.barrido(m, V); costo = r.V[10][6]; cambio = 0;
      const N = r.V.map(f => f.map(v => v - costo)); N.forEach((f, o) => f.forEach((v, w) => { cambio = Math.max(cambio, Math.abs(v - V[o][w])); })); V = N;
    } while (cambio > tol);
    return { m, costo, pi: r.pi, F: U.futuro(m, V) };
  }
  // Para cada decisión posible, cuánto más cuesta que la mejor y con qué probabilidad se remite hoy al menos una urgencia.
  function opciones(sol, o, w) {
    const { m, F } = sol, r = [];
    for (let a = 0; a <= Math.min(w, m.p.camas - o); a++) r.push({ a, q: m.R[o + a] + m.C[w - a] + F[o + a][w - a], remitir: m.prem[o + a] });
    const menor = Math.min(...r.map(x => x.q)); return r.map(x => ({ a: x.a, extra: x.q - menor, remitir: x.remitir }));
  }

  const api = { resolver, opciones };
  if (nodo) module.exports = api; else raiz.Uso = api;
})(typeof window !== "undefined" ? window : globalThis);
