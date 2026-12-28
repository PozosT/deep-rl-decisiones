// Planta de empaques de la semana 12, con las reglas y la red de grafos ya entrenada. Necesita unidad.js y red12.js.
// Funciona en el navegador (window.Aplicaciones12) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const nodo = typeof module !== "undefined" && module.exports, U = nodo ? require("./unidad.js") : raiz.Unidad, PESOS = nodo ? require("./red12.js") : raiz.Red12;
  const MAQUINAS = ["Impresión", "Barnizado", "Laminado", "Troquelado", "Pegado"], HORAS = [1.9, 3.9, 4.5, 1.7, 1.9], J = 40;
  const TIPOS = [["Caja sencilla", [0, 3, 4], .35], ["Caja barnizada", [0, 1, 3, 4], .25], ["Estuche laminado", [0, 2, 3, 4], .2], ["Etiqueta", [0, 1, 3], .1], ["Exhibidor", [2, 3, 4], .1]];

  // N órdenes con su hora de llegada, su ruta, las horas en cada máquina, el plazo y el peso
  function ordenes(N, { semilla = 1, llegadas = .52, holgura = [1.5, 4] } = {}) {
    const g = U.azar(semilla * 6007 + 11), entre = (a, b) => a + (b - a) * g(), cual = p => { let u = g(), i = 0; while (i < p.length - 1 && u > p[i]) u -= p[i++]; return i; }; let t = 0;
    return Array.from({ length: N }, () => { t -= Math.log(1 - g()) / llegadas; const k = cual(TIPOS.map(x => x[2])), tam = entre(.4, 1.6), hor = TIPOS[k][1].map(m => Math.round(10 * tam * HORAS[m] * entre(.7, 1.3)) / 10), h = hor.reduce((a, b) => a + b); return { llega: t, tipo: k, maq: TIPOS[k][1], hor, vence: t + entre(...holgura) * h, peso: [1, 2, 4][cual([.5, .3, .2])] }; });
  }

  // ---------- Simulación de una planta. `regla(p, orden)` da un puntaje y sigue la orden de menor puntaje ----------
  function simular(O, regla, M = 5) {
    const p = { t: 0, m: 0, M, O: O.map(o => ({ ...o, paso: 0, listo: o.llega, fin: Infinity })), libre: Array(M).fill(0), plan: [] }, e = 1e-9;
    for (;;) {
      const espera = p.O.filter(o => o.paso < o.maq.length && o.listo <= p.t + e); let m = -1; for (let i = 0; i < M && m < 0; i++) if (p.libre[i] <= p.t + e && espera.some(o => o.maq[o.paso] === i)) m = i;
      if (m < 0) { const s = Math.min(...p.O.filter(o => o.paso < o.maq.length && o.listo > p.t + e).map(o => o.listo), ...p.libre.filter(x => x > p.t + e)); if (!isFinite(s)) break; p.t = s; continue; }
      p.m = m; const cola = espera.filter(o => o.maq[o.paso] === m), z = regla.elegir ? regla.elegir(p, cola) : cola.map(o => regla(p, o)), o = cola[z.indexOf(Math.min(...z))];
      const f = p.t + o.hor[o.paso]; p.plan.push({ m, orden: p.O.indexOf(o), desde: p.t, hasta: f }); p.libre[m] = o.listo = f; if (++o.paso === o.maq.length) o.fin = f;
    }
    const a = p.O.map(o => o.peso * Math.max(o.fin - o.vence, 0)); return { plan: p.plan, O: p.O, atrasos: a, costo: a.reduce((x, y) => x + y, 0) / a.length, tarde: a.filter(x => x > 1e-9).length / a.length };
  }
  const resta = o => { let s = 0; for (let k = o.paso; k < o.hor.length; k++) s += o.hor[k]; return s; };
  const cola = (p, m) => p.O.reduce((s, o) => s + (o.paso < o.maq.length && o.listo <= p.t + 1e-9 && o.maq[o.paso] === m ? o.hor[o.paso] : 0), 0) + Math.max(p.libre[m] - p.t, 0);
  const urgencia = (k, c = 0) => (p, o) => -o.peso / Math.max(o.hor[o.paso], .1) * Math.exp(-Math.max(o.vence - p.t - resta(o), 0) / (k * 2.4)) * (c && o.paso + 1 < o.maq.length ? Math.exp(-c * cola(p, o.maq[o.paso + 1]) / 10) : 1);
  const reglas = { llegada: (p, o) => o.listo, corta: (p, o) => o.hor[o.paso], vence: (p, o) => o.vence, urgencia };

  // ---------- Red de grafos ----------
  const capa = (nombre, x) => { const f = (k, v, relu) => { const W = PESOS[`${nombre}.${k}.weight`], b = PESOS[`${nombre}.${k}.bias`], [s, e] = W.forma, r = new Float64Array(s); for (let i = 0; i < s; i++) { let y = b.datos[i]; for (let j = 0; j < e; j++) y += W.datos[i * e + j] * v[j]; r[i] = relu ? Math.max(y, 0) : y; } return r; }; return f(2, f(0, x, true), false); };
  const junta = (...v) => { const r = []; v.forEach(x => r.push(...x)); return r; }, nada = n => new Float64Array(n), mas = (a, b, k = 1) => { for (let i = 0; i < a.length; i++) a[i] += k * b[i]; return a; };
  const red = { elegir(p, espera) {
    const t = p.t, en = p.O.filter(o => o.llega <= t + 1e-9 && o.paso < o.maq.length + 1 && o.fin > 1e8), S = new Set(espera), L = en.slice().sort((a, b) => (S.has(b) - S.has(a)) || a.vence - b.vence).slice(0, J);
    const rasgos = o => { const h0 = o.hor[o.paso], h1 = o.hor[o.paso + 1] || 0, r = resta(o), l = o.vence - t - r; return [h0 / 3, h1 / 3, r / 6, Math.max(-3, Math.min(3, l / 10)), Math.exp(-Math.max(l, 0) / 5), o.peso / 2, Math.log(Math.max(h0, .1) / o.peso), Math.max(0, Math.min(10, o.listo - t)) / 3]; };
    let h = L.map(o => capa("orden", rasgos(o))), g = p.libre.map((l, m) => capa("maquina", [Math.max(l - t, 0) / 3, m === p.m ? 1 : 0])); const n = g[0].length;
    for (let v = 0; PESOS[`a_maquina.${v}.0.weight`]; v++) {
      const A = g.map(() => nada(n)), B = g.map(() => nada(n)); L.forEach((o, i) => { mas(A[o.maq[o.paso]], h[i], .25); if (o.paso + 1 < o.maq.length) mas(B[o.maq[o.paso + 1]], h[i], .25); });
      g = g.map((x, m) => mas(capa(`a_maquina.${v}`, junta(x, A[m], B[m])), x)); h = h.map((x, i) => { const o = L[i]; return mas(capa(`a_orden.${v}`, junta(x, g[o.maq[o.paso]], o.paso + 1 < o.maq.length ? g[o.maq[o.paso + 1]] : nada(n))), x); });
    }
    const todo = nada(n); h.forEach(x => mas(todo, x, 1 / 8)); return espera.map(o => { const i = L.indexOf(o); return i < 0 ? Infinity : -capa("puntaje", junta(h[i], g[p.m], todo))[0]; });
  } };

  const api = { MAQUINAS, TIPOS, ordenes, simular, reglas, red };
  if (nodo) module.exports = api; else raiz.Aplicaciones12 = api;
})(typeof window !== "undefined" ? window : globalThis);
