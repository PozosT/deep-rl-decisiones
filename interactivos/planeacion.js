// Simulación de cada decisión en la unidad de 20 camas, para el panel de la semana 8. Necesita unidad.js.
// Funciona en el navegador (window.Planeacion) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const nodo = typeof module !== "undefined" && module.exports;
  const U = nodo ? require("./unidad.js") : raiz.Unidad;
  const CAMAS = 20, LISTA = 30, GAMMA = .95, TABLA = 4096;
  const acum = p => p.map((s => v => (s += v))(0));
  const inversa = F => Int8Array.from({ length: TABLA }, (_, i) => { const u = (i + .5) / TABLA; let k = 0; while (k < F.length - 1 && u >= F[k]) k++; return k; });
  const URG = inversa(acum(U.poisson(2.5, 18))), PROG = inversa(acum(U.poisson(4.5, 18)));
  const ALTAS = Array.from({ length: CAMAS + 1 }, (_, n) => { let p = .6 ** n; const f = [p]; for (let k = 1; k <= n; k++) { p *= (n - k + 1) / k * .4 / .6; f.push(p); } return inversa(acum(f)); });

  // Costo descontado de `dias` días desde (o, w) con cada decisión factible y `n` escenarios. Después del primer día se dejan
  // `reserva` camas libres. El escenario i tiene las mismas llegadas y altas para todas las decisiones. Devuelve costos[a][i].
  function simular({ o, w, n = 3000, dias = 60, reserva = 3, semilla = 1 }) {
    const g = U.azar(semilla * 7919 + 41), max = Math.min(w, CAMAS - o), E = new Uint16Array(3 * dias * n).map(() => Math.floor(g() * TABLA));
    return Array.from({ length: max + 1 }, (_, a0) => {
      const c = new Float64Array(n);
      for (let i = 0, e = 0; i < n; i++) {
        let b = o, l = w, a = a0, peso = 1, suma = 0;
        for (let t = 0; t < dias; t++, e += 3) {
          const z = l - a, x = b + a + URG[E[e]], ocup = Math.min(x, CAMAS), lista = z + PROG[E[e + 1]];
          suma += peso * (z + 15 * (x - ocup) + 10 * Math.max(lista - LISTA, 0)); peso *= GAMMA;
          b = ocup - ALTAS[ocup][E[e + 2]]; l = Math.min(lista, LISTA); a = Math.min(l, Math.max(CAMAS - b - reserva, 0));
        }
        c[i] = suma;
      }
      return c;
    });
  }
  const medias = C => C.map(c => c.reduce((s, x) => s + x, 0) / c.length);

  // Repite `veces` la elección con M escenarios. Sin escenarios comunes, cada decisión usa otros días de la misma lista.
  // Devuelve la fracción de las veces que se escoge cada decisión y cuánto más cuesta en promedio la escogida que la mejor.
  function escoger(C, M, comunes, veces = 400, semilla = 1) {
    const g = U.azar(semilla * 104729 + 7), n = C[0].length, frec = C.map(() => 0), m = medias(C), menor = Math.min(...m); let extra = 0;
    for (let k = 0; k < veces; k++) {
      const ini = Math.floor(g() * n), corre = C.map(() => comunes ? 0 : Math.floor(g() * n)); let mejor = Infinity, cual = 0;
      C.forEach((c, a) => { let s = 0; for (let i = 0; i < M; i++) s += c[(ini + corre[a] + i) % n]; if (s < mejor) { mejor = s; cual = a; } });
      frec[cual] += 1 / veces; extra += (m[cual] - menor) / veces;
    }
    return { frec, extra, medias: m, mejor: m.indexOf(menor) };
  }
  // Desviación de la diferencia de costo entre dos decisiones, con los mismos escenarios o con distintos.
  function desviacion(C, a, b, comunes) {
    const n = C[0].length, d = Array.from(C[a], (x, i) => x - C[b][comunes ? i : (i + 977) % n]), m = d.reduce((s, x) => s + x, 0) / n;
    return Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1));
  }

  const api = { simular, escoger, desviacion, medias };
  if (nodo) module.exports = api; else raiz.Planeacion = api;
})(typeof window !== "undefined" ? window : globalThis);
