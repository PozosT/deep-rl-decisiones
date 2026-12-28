// Q-learning con una red, y TD(0) con un solo parámetro, para los paneles de la semana 4. Mismo algoritmo que codigo/q_red.py.
// Necesita unidad.js, aprendizaje.js y red.js. Funciona en el navegador (window.QRed) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const nodo = typeof module !== "undefined" && module.exports;
  const U = nodo ? require("./unidad.js") : raiz.Unidad, A = nodo ? require("./aprendizaje.js") : raiz.Aprendizaje, R = nodo ? require("./red.js") : raiz.Red;
  const ESCALA = 50, X = R.ESTADOS.map(([o, w]) => [(o - 5) / 5, (w - 5) / 5]), cuantas = k => Math.min(R.ESTADOS[k][1], 10 - R.ESTADOS[k][0]) + 1;
  const salidas = (red, k) => R.adelante(red, X[k]).at(-1), menor = (f, n) => { let a = 0; for (let i = 1; i < n; i++) if (f[i] < f[a]) a = i; return a; };
  const copiar = red => ({ capas: red.capas.map(c => ({ e: c.e, s: c.s, p: Float64Array.from(c.p) })) });

  // op: semilla, memoria (transiciones guardadas; 0 usa solo la del día), copia (días entre copias de la red objetivo; 0 sin copia).
  function qRed(op) {
    const sim = A.simulador({}, op.semilla), g = U.azar(op.semilla + 5000), red = R.crear([2, op.ancho || 32, op.ancho || 32, 11], op.semilla), M = [], gamma = sim.p.gamma;
    let objetivo = copiar(red), o = 6, w = 2, dias = 0;
    return { red, avanzar(n) {
      for (let t = 0; t < n; t++) {
        const k = o * 11 + w, a = g() < .1 ? Math.floor(g() * cuantas(k)) : menor(salidas(red, k), cuantas(k)), r = sim.paso(o, w, a), d = { k, a, c: r.costo, k2: r.o * 11 + r.w };
        o = r.o; w = r.w; let grupo = [d];
        if (op.memoria) { if (M.length < op.memoria) M.push(d); else M[dias % op.memoria] = d; grupo = M.length < 200 ? [] : Array.from({ length: 32 }, () => M[Math.floor(g() * M.length)]); }
        dias++;
        if (grupo.length) R.paso(red, grupo.map(q => { const f = salidas(op.copia ? objetivo : red, q.k2); return { x: X[q.k], cual: q.a, peso: 1 / grupo.length, y: q.c / ESCALA + gamma * f[menor(f, cuantas(q.k2))] }; }), .001);
        if (op.copia && dias % op.copia === 0) objetivo = copiar(red);
      }
      return dias;
    }, medir() {
      const pi = U.matriz(11, 11, 0), v = [];
      R.ESTADOS.forEach(([a, b], k) => { const f = salidas(red, k); pi[a][b] = menor(f, cuantas(k)); v.push(f[pi[a][b]] * ESCALA); });
      return { dias, pi, v };
    } };
  }

  // TD(0) con v(s) = theta * x, donde x son los pacientes hospitalizados y en espera, y la regla de una cama.
  // `propios` es la fracción de transiciones que vienen de la operación diaria. Las demás empiezan con 6 pacientes o menos.
  const pocos = R.ESTADOS.filter(([o, w]) => o + w <= 6);
  function parametro(op) {
    const sim = A.simulador({}, op.semilla), g = U.azar(op.semilla + 70), pi = U.reserva(U.modelo(), 1), th = [op.inicio]; let o = 6, w = 2, fijo = op.inicio, suma = 0;
    for (let t = 0; t < op.pasos; t++) {
      let a, b, r; const dia = sim.paso(o, w, pi[o][w]);
      if (g() < op.propios) { a = o; b = w; r = dia; } else { [a, b] = pocos[Math.floor(g() * pocos.length)]; r = sim.paso(a, b, pi[a][b]); }
      o = dia.o; w = dia.w;
      const x = a + b, x2 = r.o + r.w, v = th.at(-1), y = r.costo + .95 * (op.copia ? fijo : v) * x2;
      suma += x * (.95 * x2 - x); th.push(v + op.alfa * (y - v * x) * x);
      if (op.copia && (t + 1) % op.copia === 0) fijo = th.at(-1);
    }
    return { th, tendencia: suma / op.pasos };
  }

  const api = { qRed, parametro, ESCALA };
  if (nodo) module.exports = api; else raiz.QRed = api;
})(typeof window !== "undefined" ? window : globalThis);
