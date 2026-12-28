// Recolección en fincas de la semana 13, con rutas fijas, la cuenta en cada parada y el modelo de atención ya entrenado. Necesita unidad.js y red13.js.
// Funciona en el navegador (window.Aplicaciones13) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const nodo = typeof module !== "undefined" && module.exports, U = nodo ? require("./unidad.js") : raiz.Unidad, W = nodo ? require("./red13.js") : raiz.Red13, LADO = 40;

  // n fincas con su posición, su cantidad media y la cantidad de hoy. La planta es el punto 0
  function region({ n = 20, semilla = 1, varia = .35 } = {}) {
    const g = U.azar(semilla * 7919 + 5), normal = () => Math.sqrt(-2 * Math.log(1 - g())) * Math.cos(2 * Math.PI * g()), xy = Array.from({ length: n + 1 }, () => [g() * LADO, g() * LADO]), m = xy.map((_, i) => i ? .06 + .24 * g() : 0);
    // Gamma de media 1 con el método de Marsaglia y Tsang
    const k = 1 / varia ** 2, d = k - 1 / 3, c = 1 / Math.sqrt(9 * d), gamma = () => { for (;;) { const z = normal(), v = (1 + c * z) ** 3; if (v > 0 && Math.log(1 - g()) < z * z / 2 + d - d * v + d * Math.log(v)) return d * v / k; } };
    return { xy, m, q: m.map(x => Math.min(x * gamma(), 1)) };
  }
  const distancias = xy => xy.map(a => xy.map(b => Math.hypot(a[0] - b[0], a[1] - b[1])));

  // ---------- Rutas de Clarke y Wright mejoradas con intercambios ----------
  const largo = (D, r) => [...r, 0].reduce((s, j, i) => s + D[i ? r[i - 1] : 0][j], 0);
  function dosOpt(D, r) { for (let otra = true; otra;) { otra = false; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const s = [...r.slice(0, i), ...r.slice(i, j + 1).reverse(), ...r.slice(j + 1)]; if (largo(D, s) < largo(D, r) - 1e-9) { r = s; otra = true; } } } return r; }
  function ahorros(D, m, cap = 1) {
    const n = m.length, R = new Map(), de = [], carga = []; for (let i = 1; i < n; i++) { R.set(i, [i]); de[i] = i; carga[i] = m[i]; }
    const S = []; for (let i = 1; i < n; i++) for (let j = i + 1; j < n; j++) S.push([D[i][0] + D[0][j] - D[i][j], i, j]); S.sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]);
    for (const [s, i, j] of S) { const a = de[i], b = de[j]; if (s <= 0 || a === b || carga[a] + carga[b] > cap + 1e-9) continue; let A = R.get(a), Z = R.get(b); if ((A[0] !== i && A[A.length - 1] !== i) || (Z[0] !== j && Z[Z.length - 1] !== j)) continue; if (A[A.length - 1] !== i) A = A.slice().reverse(); if (Z[0] !== j) Z = Z.slice().reverse(); R.set(a, [...A, ...Z]); carga[a] += carga[b]; R.delete(b); Z.forEach(k => { de[k] = a; }); }
    return [...R.values()].map(r => dosOpt(D, r));
  }

  // ---------- Recorrido. `regla(e)` devuelve el próximo punto ----------
  function seguir(D, m, q, regla) {
    const e = { D, m, falta: q.map((x, i) => i ? Math.min(x, 1) : 0), donde: 0, cabe: 1, km: 0, vista: q.map(() => false), pasos: [] }, queda = () => e.falta.some(x => x > 1e-9);
    e.puede = () => { const x = e.falta.map((f, i) => i > 0 && f > 1e-9 && e.cabe > 1e-9); x[0] = e.donde > 0 || !queda(); return x; }; e.queda = queda;
    while (queda() || e.donde) { const r = regla(e), j = typeof r === "object" ? r.a : r, km = D[e.donde][j]; e.km += km; if (!j) e.cabe = 1; const c = Math.min(e.falta[j], e.cabe); e.pasos.push({ de: e.donde, a: j, p: r.p, carga: c, espacio: e.cabe - c, falla: e.falta[j] - c > 1e-9, km: e.km }); e.falta[j] -= c; e.cabe -= c; e.donde = j; if (j) e.vista[j] = true; }
    return { km: e.km, pasos: e.pasos, vueltas: e.pasos.filter(p => !p.a).length, fallas: e.pasos.filter(p => p.falla).length };
  }
  function fija(rutas) { const plan = rutas.flatMap(r => [...r, 0]); let i = 0; return e => { if (e.donde && e.falta[e.donde] > 1e-9) return 0; if (!e.donde && i && e.falta[plan[i - 1]] > 1e-9) return plan[i - 1]; let j = plan[Math.min(i, plan.length - 1)]; i++; if (!j && !e.donde) j = plan[i++]; return j; }; }
  function cuenta(orden, u = W.cuantiles) { let i = -1; const n = orden.length; return e => { const D = e.D, d = e.donde; if (d && e.falta[d] > 1e-9) return 0; if (!d && i >= 0 && e.falta[orden[i]] > 1e-9) return orden[i]; if (!e.queda()) return 0; const s = orden[Math.min(i + 1, n - 1)], p = u.filter(x => Math.min(e.m[s] * x, 1) > e.cabe + 1e-9).length / u.length; if (d && p * 2 * D[s][0] > D[d][0] + D[0][s] - D[d][s]) return 0; i = Math.min(i + 1, n - 1); return s; }; }

  // ---------- Modelo de atención ----------
  const lin = (k, x) => { const w = W[k + ".weight"], b = W[k + ".bias"], [s, e] = w.forma, r = new Array(s); for (let i = 0; i < s; i++) { let y = b ? b.datos[i] : 0; for (let j = 0; j < e; j++) y += w.datos[i * e + j] * x[j]; r[i] = y; } return r; };
  const norma = (k, x) => { const n = x.length, a = x.reduce((s, v) => s + v, 0) / n, v = Math.sqrt(x.reduce((s, z) => s + (z - a) ** 2, 0) / n + 1e-5); return x.map((z, i) => (z - a) / v * W[k + ".weight"].datos[i] + W[k + ".bias"].datos[i]); };
  const reparto = z => { const t = Math.max(...z), e = z.map(x => Math.exp(x - t)), s = e.reduce((a, b) => a + b, 0); return e.map(x => x / s); }, mas = (a, b) => a.map((x, i) => x + b[i]), C = 4;
  function propia(k, X) {
    const d = X[0].length, h = d / C, w = W[k + ".in_proj_weight"].datos, b = W[k + ".in_proj_bias"].datos, pr = (x, t) => { const r = new Array(d); for (let i = 0; i < d; i++) { let y = b[t * d + i]; for (let j = 0; j < d; j++) y += w[(t * d + i) * d + j] * x[j]; r[i] = y; } return r; }, Q = X.map(x => pr(x, 0)), K = X.map(x => pr(x, 1)), V = X.map(x => pr(x, 2));
    return Q.map(q => { const o = []; for (let c = 0; c < C; c++) { const a = reparto(K.map(z => { let s = 0; for (let i = c * h; i < (c + 1) * h; i++) s += q[i] * z[i]; return s / Math.sqrt(h); })); for (let i = c * h; i < (c + 1) * h; i++) o.push(V.reduce((s, v, j) => s + a[j] * v[i], 0)); } return lin(k + ".out_proj", o); });
  }
  function red(xy, m) {
    const z = xy.map(p => [(p[0] - xy[0][0]) / LADO, (p[1] - xy[0][1]) / LADO]); let H = z.map((p, i) => i ? lin("punto", [p[0], p[1], Math.hypot(...p), 4 * m[i]]) : lin("planta", [1, m.reduce((a, b) => a + b, 0) / 4]));
    for (let c = 0; W[`capas.${c}.n1.weight`]; c++) { const A = propia(`capas.${c}.a`, H.map(x => norma(`capas.${c}.n1`, x))); H = H.map((x, i) => mas(x, A[i])); H = H.map(x => mas(x, lin(`capas.${c}.f.2`, lin(`capas.${c}.f.0`, norma(`capas.${c}.n2`, x)).map(v => Math.max(v, 0))))); }
    const d = H[0].length, h = d / C, K = H.map(x => lin("k", x)), V = H.map(x => lin("v", x)), L = H.map(x => lin("llave", x)), M = H[0].map((_, i) => H.reduce((s, x) => s + x[i], 0) / H.length);
    return e => {
      const puede = e.puede(), esp = e.falta.map((f, i) => f > 1e-9 ? (e.vista[i] ? f : m[i]) : 0), tot = esp.reduce((a, b) => a + b, 0), q = lin("q", [...H[e.donde], ...M, e.cabe, tot / 4]), din = esp.map((x, i) => lin("dinamica", [e.D[e.donde][i] / LADO, 4 * x, x > e.cabe ? 1 : 0])[0]), o = [];
      for (let c = 0; c < C; c++) { const a = reparto(K.map((k, j) => { if (!puede[j]) return -1e9; let s = 0; for (let i = c * h; i < (c + 1) * h; i++) s += q[i] * k[i]; return s / Math.sqrt(h) + din[j]; })); for (let i = c * h; i < (c + 1) * h; i++) o.push(V.reduce((s, v, j) => s + a[j] * v[i], 0)); }
      const g = lin("sale", o), p = reparto(L.map((l, j) => puede[j] ? 10 * Math.tanh(g.reduce((s, x, i) => s + x * l[i], 0) / Math.sqrt(d) + din[j]) : -1e9)); return { a: p.indexOf(Math.max(...p)), p };
    };
  }

  const api = { region, distancias, ahorros, largo, seguir, fija, cuenta, red, LADO };
  if (nodo) module.exports = api; else raiz.Aplicaciones13 = api;
})(typeof window !== "undefined" ? window : globalThis);
