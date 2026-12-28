// Bodega de transformadores y línea de envasado, para los paneles de la semana 10. Necesita unidad.js.
// Funciona en el navegador (window.Aplicaciones10) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const nodo = typeof module !== "undefined" && module.exports, U = nodo ? require("./unidad.js") : raiz.Unidad;

  // ---------- Bodega: entrega en dos semanas, x en la bodega e y en camino ----------
  const HAY = 22, PEDIDO = 12, NY = PEDIDO + 1;
  const poisson = (m, tope = 18) => { const p = [Math.exp(-m)]; for (let k = 1; k < tope; k++) p.push(p[k - 1] * m / k); p.push(1 - p.reduce((a, b) => a + b, 0)); return p; };
  const pedir = (x, y, S, tope) => Math.max(0, Math.min(tope, PEDIDO, S - x - y));

  // Costo exacto por semana, en el largo plazo, de pedir hasta S sin pasar de `tope`.
  function costoRegla({ S, tope, media = 5, alquilar = 9 }, veces = 600) {
    const D = poisson(media), hoy = Array.from({ length: HAY + 1 }, (_, x) => D.reduce((a, p, d) => a + p * (x > d ? x - d : alquilar * (d - x)), 0));
    let f = new Float64Array((HAY + 1) * NY), antes = 0; f[5 * NY + 5] = 1; let c = 0;
    for (let t = 0; t < veces; t++) {
      const n = new Float64Array(f.length); c = 0;
      for (let x = 0; x <= HAY; x++) for (let y = 0; y < NY; y++) { const q = f[x * NY + y]; if (q < 1e-14) continue; c += q * hoy[x]; const z = pedir(x, y, S, tope); for (let d = 0; d < D.length; d++) n[Math.min(Math.max(x - d, 0) + y, HAY) * NY + z] += q * D[d]; }
      for (let i = 0; i < f.length; i++) f[i] = (f[i] + n[i]) / 2;
      if (t % 20 === 19) { if (Math.abs(c - antes) < 1e-6) break; antes = c; }
    }
    return c;
  }
  function mejorRegla(op) {
    let m = { costo: Infinity };
    for (let S = Math.round(3 * op.media); S <= Math.round(3 * op.media) + 7; S++) for (let tope = 4; tope <= 9; tope++) { const costo = costoRegla(Object.assign({}, op, { S, tope }), 160); if (costo < m.costo) m = { S, tope, costo }; }
    return m;
  }
  // Recorrido semana a semana. Con `camino` en false, la regla solo mira lo que hay en la bodega.
  function recorrido({ S, tope, media = 5, semanas = 40, semilla = 1, camino = true }) {
    const g = U.azar(semilla * 7919 + 13), D = poisson(media), r = []; let x = 5, y = 5;
    for (let t = 0; t < semanas; t++) {
      let u = g(), d = 0; while (d < D.length - 1 && u > D[d]) u -= D[d++];
      const z = camino ? pedir(x, y, S, tope) : pedir(x, 0, S, tope), quedan = Math.max(x - d, 0); r.push({ x, y, z, d, quedan, alquilados: Math.max(d - x, 0) }); x = quedan + y; y = z;
    }
    return r;
  }

  // ---------- Línea: desgaste 0 a 4, 5 significa dañada, y de 0 a 8 lotes ----------
  const FALLA = [0, .05, .12, .25, .45], DEMANDA = [.2, .35, .3, .15], ALMACEN = 8, N = ALMACEN + 1;
  const LINEA = { preventivo: 5, reparar: 60, faltante: 20, desgaste: .3, factor: 1 };
  function dia(hay, faltante) { return DEMANDA.map((p, d) => [p, Math.max(hay - d, 0), Math.max(hay - d, 0) + faltante * Math.max(d - hay, 0)]); }

  // Costo de cada decisión con los valores V. Decisiones: 0 parar, 1 producir, 2 mantener.
  function decisiones(p, V, w, i) {
    const sumar = (hay, w2) => dia(Math.min(hay, ALMACEN), p.faltante).reduce((a, [q, j, c]) => a + q * (c + V[w2 * N + j]), 0);
    if (w === 5) return [Infinity, Infinity, p.reparar + sumar(i, 0)];
    const f = Math.min(1, FALLA[w] * p.factor), mas = Math.min(w + 1, 4);
    return [sumar(i, w), (1 - f) * ((1 - p.desgaste) * sumar(i + 2, w) + p.desgaste * sumar(i + 2, mas)) + f * sumar(i, 5), p.preventivo + sumar(i, 0)];
  }
  // Con `regla(w, i)` se evalúa esa regla. Sin ella se busca la óptima.
  function resolverLinea(par, regla) {
    const p = Object.assign({}, LINEA, par); let V = new Float64Array(54), pi = new Array(54), costo, ancho;
    do {
      const n = new Float64Array(54); let lo = Infinity, hi = -Infinity;
      for (let w = 0; w < 6; w++) for (let i = 0; i < N; i++) { const q = decisiones(p, V, w, i), k = w * N + i, a = regla ? regla(w, i) : q.indexOf(Math.min(...q)); pi[k] = a; n[k] = q[a]; const d = n[k] - V[k]; lo = Math.min(lo, d); hi = Math.max(hi, d); }
      costo = (lo + hi) / 2; ancho = hi - lo; const b = n[3]; V = n.map(v => v - b);
    } while (ancho > 1e-6);
    return { costo, pi, V, p };
  }
  const porSuma = (k, m) => (w, i) => w === 5 || (w >= 1 && w + i >= k) ? 2 : i <= m ? 1 : 0;
  const porDesgaste = (k, m) => (w, i) => w >= k ? 2 : i <= m ? 1 : 0;

  const api = { costoRegla, mejorRegla, recorrido, resolverLinea, porSuma, porDesgaste };
  if (nodo) module.exports = api; else raiz.Aplicaciones10 = api;
})(typeof window !== "undefined" ? window : globalThis);
