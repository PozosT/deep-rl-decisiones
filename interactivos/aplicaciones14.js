// Distribución de ayuda de la semana 14, con reglas y con las dos redes ya entrenadas. Necesita unidad.js y red14.js.
// Funciona en el navegador (window.Aplicaciones14) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const nodo = typeof module !== "undefined" && module.exports, U = nodo ? require("./unidad.js") : raiz.Unidad, W = nodo ? require("./red14.js") : raiz.Red14;
  const MUNICIPIOS = ["La Ribera", "Puerto Nuevo", "San Roque", "El Carmen", "Monteverde", "Santa Rita", "Las Palmas", "El Alto"], GENTE = [14, 10, 8, 6, 4, 4, 3, 3], CIERRA = [.03, .10, .05, .20, .25, .10, .30, .35], ABRE = [.80, .50, .60, .40, .30, .50, .30, .25], CAMIONES = 8, BODEGA = 20, CABE = 4, DIAS = 30, LLEGA = [[0, .25], [3, .25], [6, .3], [9, .15], [14, .05]], n = 8;

  // Todo el azar de una emergencia. `factor` multiplica la probabilidad de cierre de las vías
  function emergencia(semilla, factor = 1) {
    const g = U.azar(semilla * 5003 + 7), normal = () => Math.sqrt(-2 * Math.log(1 - g())) * Math.cos(2 * Math.PI * g()), dias = f => Array.from({ length: DIAS }, f), carga = () => { let u = g(), i = 0; while (i < 4 && u > LLEGA[i][1]) u -= LLEGA[i++][1]; return LLEGA[i][0]; };
    const cargas = [...dias(carga), 0]; return { cargas, uv: dias(() => GENTE.map(() => g())), uso: dias(() => GENTE.map(p => Math.min(1.6, Math.max(.4, 1 + .25 * normal())) * p / 10)), via: GENTE.map(() => g() < .5), bodega: Math.min(6 + cargas[0], BODEGA), factor };
  }

  function simular(E, politica) {
    const e = { t: 0, hay: Array(n).fill(0), sin: Array(n).fill(0), via: E.via.map(Boolean), bodega: E.bodega, costo: Array(n).fill(0), dias: [] };
    e.cupo = () => e.hay.map((h, i) => e.via[i] ? Math.floor(CABE - h + 1e-9) : 0); e.limite = () => Math.min(e.bodega, CAMIONES);
    for (; e.t < DIAS; e.t++) {
      const x = politica(e), via = e.via, bodega = e.bodega; e.bodega -= x.reduce((a, b) => a + b, 0);
      e.sin = e.sin.map((s, i) => { const h = e.hay[i] + x[i], u = E.uso[e.t][i]; e.hay[i] = Math.max(h - u, 0); const k = (s + 1) * Math.min(1, Math.max(1 - h / u, 0)); e.costo[i] += GENTE[i] * k * (k + 1) / 2; return k; });
      e.via = via.map((v, i) => v ? E.uv[e.t][i] >= Math.min(1, CIERRA[i] * (E.factor || 1)) : E.uv[e.t][i] < ABRE[i]); e.bodega = Math.min(e.bodega + E.cargas[e.t + 1], BODEGA); e.dias.push({ x, via, sin: e.sin, hay: e.hay.slice(), bodega });
    }
    return { dias: e.dias, costo: e.costo, total: e.costo.reduce((a, b) => a + b, 0) };
  }
  function repartir(e, puntaje) {
    const x = Array(n).fill(0), cupo = e.cupo(); let queda = e.limite();
    for (let k = 0; k < CAMIONES && queda > 0; k++) { let j = -1, m = -Infinity; for (let i = 0; i < n; i++) if (x[i] < cupo[i]) { const p = puntaje(i, x[i], k); if (p > m) { m = p; j = i; } } if (j < 0 || m <= 0) break; x[j]++; queda--; }
    return x;
  }

  // ---------- Reglas ----------
  const proporcional = e => repartir(e, (i, x) => GENTE[i] / (x + 1)), peor = e => repartir(e, (i, x) => e.hay[i] + x < GENTE[i] / 10 ? 1 + e.sin[i] * 100 + GENTE[i] / 10 : 1e-6 + 1e-3 / (e.hay[i] + x + .1));
  // Las últimas g cargas de la bodega se guardan para quien no tiene ni para medio día
  const fondo = (b, c, g) => e => repartir(e, (i, x, dado) => { const d = (e.hay[i] + x) * 10 / GENTE[i]; return e.bodega - dado > g || d < .5 ? Math.max(b + c * CIERRA[i] / ABRE[i] - d, 0) * Math.sqrt(GENTE[i]) * (1 + e.sin[i]) : 0; });
  const reserva = (b, c) => e => repartir(e, (i, x) => Math.max(b + c * CIERRA[i] / ABRE[i] - (e.hay[i] + x) * 10 / GENTE[i], 0) * Math.sqrt(GENTE[i]) * (1 + e.sin[i]));

  // ---------- Redes ----------
  const lin = (d, k, x) => { const w = d[k + ".weight"], b = d[k + ".bias"].datos, [s, m] = w.forma, r = new Array(s); for (let i = 0; i < s; i++) { let y = b[i]; for (let j = 0; j < m; j++) y += w.datos[i * m + j] * x[j]; r[i] = y; } return r; }, rel = x => x.map(v => Math.max(v, 0));
  const rasgos = (e, i, x) => { const h = e.hay[i] + x, dias = h * 10 / GENTE[i]; return [h / 2, Math.min(dias, 10) / 5, Math.max(1 - dias, 0), e.sin[i] / 5, e.via[i] ? 1 : 0, GENTE[i] / 10, CIERRA[i] * 3, ABRE[i]]; };
  const futuro = (e, i, x) => 100 * lin(W.valor, "r.4", rel(lin(W.valor, "r.2", rel(lin(W.valor, "r.0", rasgos(e, i, x))))))[0];
  const valor = e => repartir(e, (i, x) => futuro(e, i, x) - futuro(e, i, x + 1));
  function ppo(e) {
    const d = W.ppo, x = Array(n).fill(0), cupo = e.cupo(); let queda = e.limite(); const capa = (k, v) => lin(d, k + ".2", rel(lin(d, k + ".0", v)));
    while (queda > 0) {
      const h = GENTE.map((_, i) => capa("uno", [...rasgos(e, i, x[i]), x[i] / 2, cupo[i] - x[i] > 0 ? 1 : 0])), m = [...h[0].map((_, k) => h.reduce((s, v) => s + v[k], 0) / n), queda / 5, (e.bodega - x.reduce((a, b) => a + b, 0)) / 10, e.t / 30]; let j = n, z = capa("guardar", m)[0]; const p = h.map((v, i) => x[i] < cupo[i] ? capa("puntaje", [...v, ...m])[0] : -Infinity);
      // El primer puntaje máximo, como en Python, con guardar en el último lugar
      const mx = Math.max(...p); if (mx >= z) j = p.indexOf(mx); if (j === n) break; x[j]++; queda--;
    }
    return x;
  }

  const api = { MUNICIPIOS, GENTE, CIERRA, ABRE, DIAS, emergencia, simular, futuro, reglas: { proporcional, peor, reserva, fondo }, valor, ppo };
  if (nodo) module.exports = api; else raiz.Aplicaciones14 = api;
})(typeof window !== "undefined" ? window : globalThis);
