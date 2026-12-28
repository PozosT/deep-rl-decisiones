// Despacho de ambulancias y rebalanceo de un fondo, para los paneles de la semana 11. Necesita unidad.js.
// Funciona en el navegador (window.Aplicaciones11) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const nodo = typeof module !== "undefined" && module.exports, U = nodo ? require("./unidad.js") : raiz.Unidad;

  // ---------- Ciudad: cinco ambulancias, seis zonas y dos tipos de llamada ----------
  const ZONAS = ["Centro", "Norte", "Sur", "Oriente", "Occidente", "Aeropuerto"], PESO = [.28, .2, .2, .14, .12, .06], URGENTE = .4, LIMITE = 8, VECINO = 20;
  const MINUTOS = [[3, 7, 8, 6, 7, 12], [7, 4, 14, 11, 10, 8], [8, 14, 4, 10, 11, 18], [6, 11, 10, 4, 13, 15], [7, 10, 11, 13, 4, 9], [12, 8, 18, 15, 9, 4]];
  // La llamada q es 2·zona si es urgente y 2·zona + 1 si no lo es. El bit i de b dice si la ambulancia i está ocupada.
  const costoEnvio = (i, q, tarde) => { const m = i < 0 ? VECINO : MINUTOS[i][q >> 1]; return m + (q % 2 === 0 && m > LIMITE ? tarde : 0); };

  // Valor de cada conjunto de ambulancias ocupadas. Con `regla(b, q)` se evalúa esa regla y sin ella se busca la óptima.
  function resolverCiudad({ tarde = 200, llamadas = 2 } = {}, regla) {
    const n = 5, total = llamadas + n, pq = PESO.flatMap(p => [p * URGENTE * llamadas / total, p * (1 - URGENTE) * llamadas / total]); let h = new Float64Array(32), g = 0, ancho;
    const mejor = (b, q) => { if (b === 31) return [-1, costoEnvio(-1, q, tarde) + h[31]]; if (regla) { const i = regla(b, q); return [i, costoEnvio(i, q, tarde) + h[b | 1 << i]]; } let r = [-1, Infinity]; for (let i = 0; i < n; i++) if (!(b >> i & 1)) { const c = costoEnvio(i, q, tarde) + h[b | 1 << i]; if (c < r[1]) r = [i, c]; } return r; };
    do {
      const m = new Float64Array(32); let lo = Infinity, hi = -Infinity;
      for (let b = 0; b < 32; b++) { let v = 0; for (let q = 0; q < 12; q++) v += pq[q] * mejor(b, q)[1]; for (let i = 0; i < n; i++) v += h[b & ~(1 << i)] / total; m[b] = v; lo = Math.min(lo, v - h[b]); hi = Math.max(hi, v - h[b]); }
      g = (lo + hi) / 2; ancho = hi - lo; h = m.map(v => v - m[0]);
    } while (ancho > 1e-7);
    return { costo: g * total / llamadas, h, decidir: (b, q) => mejor(b, q)[0], adicional: (b, q) => { const c = [0, 1, 2, 3, 4].map(i => b >> i & 1 ? null : costoEnvio(i, q, tarde) + h[b | 1 << i]), m = Math.min(...c.filter(x => x !== null)); return c.map(x => x === null ? null : x - m); } };
  }
  const conRecargo = r => (b, q) => { let m = -1, c = Infinity; for (let i = 0; i < 5; i++) if (!(b >> i & 1)) { const t = MINUTOS[i][q >> 1], x = t + r[i] + (q % 2 === 0 && t > LIMITE ? 1e4 : 0); if (x < c - 1e-9) { c = x; m = i; } } return m; };

  // ---------- Fondo: desviación de la meta, de -12 a 12 puntos, con mercado calmado (0) o volátil (1) ----------
  const FONDO = { fijo: 3, punto: 1, seguir: .05, limite: 8, multa: 100, sd: [.9, 2.4], media: [.1, -.3], cambio: [.08, .3] }, T = 12;
  const erf = x => { const t = 1 / (1 + .5 * Math.abs(x)), y = 1 - t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); return x >= 0 ? y : -y; };
  function movimientos(sd, m) { const F = x => .5 * (1 + erf((x - m) / sd / Math.SQRT2)), p = []; for (let k = -9; k <= 9; k++) p.push(F(k + .5) - F(k - .5)); const s = p.reduce((a, b) => a + b); return p.map(x => x / s); }
  const corta = d => Math.max(-T, Math.min(T, d));
  // Una regla tiene, para cada mercado, la banda desde la que se opera y la desviación que se deja.
  const operar = (regla, d, v) => { const [b, a] = regla[v]; return Math.abs(d) >= b && Math.abs(d) > a ? Math.sign(d) * a : d; };
  function costoFondo(regla, par) {
    const p = Object.assign({}, FONDO, par), P = p.sd.map((s, v) => movimientos(s, p.media[v])); let f = [new Float64Array(25), new Float64Array(25)], c = 0, antes = 0; f[0][T] = 1;
    for (let t = 0; t < 4000; t++) {
      const n = [new Float64Array(25), new Float64Array(25)]; c = 0;
      for (let v = 0; v < 2; v++) for (let i = 0; i < 25; i++) { const q = f[v][i]; if (q < 1e-15) continue; const d = i - T, e = operar(regla, d, v), o = e === d ? 0 : p.fijo + p.punto * Math.abs(d - e); c += q * o; const vol = v ? 1 - p.cambio[1] : p.cambio[0]; for (let k = 0; k < 19; k++) { const x = e + k - 9, w = q * P[v][k], z = corta(x); c += w * (p.seguir * z * z + (Math.abs(x) > p.limite ? p.multa : 0)); n[1][z + T] += w * vol; n[0][z + T] += w * (1 - vol); } }
      f = n; if (t % 25 === 24) { if (Math.abs(c - antes) < 1e-7) break; antes = c; }
    }
    return c;
  }
  // Años simulados, uno detrás de otro. Devuelve el costo de cada año y el recorrido de los primeros meses.
  function anos(regla, { cuantos = 4000, semilla = 1, meses = 36 } = {}, par) {
    const p = Object.assign({}, FONDO, par), g = U.azar(semilla * 7919 + 17), A = p.sd.map((s, v) => { let a = 0; return movimientos(s, p.media[v]).map(x => a += x); }), C = [], R = []; let d = 0, v = 0;
    for (let y = -1; y < cuantos; y++) { let c = 0; for (let m = 0; m < 12; m++) { const e = operar(regla, d, v), u = g(); let k = 0; while (k < 18 && u > A[v][k]) k++; const x = e + k - 9, z = corta(x); if (y >= 0 && R.length < meses) R.push({ d, e, v }); c += (e === d ? 0 : p.fijo + p.punto * Math.abs(d - e)) + p.seguir * z * z + (Math.abs(x) > p.limite ? p.multa : 0); v = g() < (v ? 1 - p.cambio[1] : p.cambio[0]) ? 1 : 0; d = z; } if (y >= 0) C.push(c); }
    const o = Float64Array.from(C).sort(), n = Math.round(cuantos / 20); return { costos: C, recorrido: R, media: C.reduce((a, b) => a + b) / cuantos, cvar: o.slice(-n).reduce((a, b) => a + b) / n, multa: C.filter(x => x >= 100).length / cuantos };
  }

  const api = { ZONAS, MINUTOS, LIMITE, resolverCiudad, conRecargo, costoFondo, anos };
  if (nodo) module.exports = api; else raiz.Aplicaciones11 = api;
})(typeof window !== "undefined" ? window : globalThis);
