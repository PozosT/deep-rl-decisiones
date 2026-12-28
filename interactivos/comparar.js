// Comparación de políticas por simulación, para los paneles de la semana 5. Mismo procedimiento que codigo/comparar.py.
// Necesita unidad.js. Funciona en el navegador (window.Comparar) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const nodo = typeof module !== "undefined" && module.exports;
  const U = nodo ? require("./unidad.js") : raiz.Unidad, m = U.modelo();
  // Red f(y, z) de la semana 4, semilla 1. Una fila por número de camas ocupadas.
  const RED = ["01234567888", "01234567778", "01234566677", "01234555666", "01234445555", "01233344444", "01222333333", "01112222223", "00011111122", "00000000111", "00000000000"].map(f => [...f].map(Number));
  const POLITICAS = { regla: U.reserva(m, 1), red: RED, sin: U.reserva(m, 0), dos: U.reserva(m, 2) };
  const T975 = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045];
  const t975 = gl => gl < 30 ? T975[gl] : 1.96 + 2.4 / gl;

  // Costo de cada tramo de `tramo` días con cada política. Con `comunes`, todas reciben las mismas llegadas y altas.
  function simular(pis, tramos, tramo, semilla, comunes) {
    const salida = pis.map(() => []), P = U.poisson(1, 8), N = U.poisson(2, 8);
    const sacar = (p, u) => { let c = 0; for (let k = 0; k < p.length; k++) if (u < (c += p[k])) return k; return p.length - 1; };
    pis.forEach((pi, i) => {
      const g = U.azar(semilla * 7919 + (comunes ? 0 : i * 104729 + 1)); let o = 6, w = 2, suma = 0;
      for (let t = -30; t < tramos * tramo; t++) {
        const urg = sacar(P, g()), nue = sacar(N, g()), a = pi[o][w], y = o + a, z = w - a, n = Math.min(y + urg, 10); let altas = 0;
        for (let k = 0; k < 10; k++) { const x = g(); if (k < n && x < .4) altas++; }
        if (t >= 0) { suma += z + 15 * (y + urg - n) + 10 * Math.max(z + nue - 10, 0); if ((t + 1) % tramo === 0) { salida[i].push(suma); suma = 0; } }
        o = n - altas; w = Math.min(z + nue, 10);
      }
    });
    return salida;
  }

  function intervalo(x) {
    const n = x.length, media = x.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(x.reduce((a, b) => a + (b - media) ** 2, 0) / (n - 1)), h = t975(n - 1) * sd / Math.sqrt(n);
    return { media, sd, bajo: media - h, alto: media + h };
  }

  // Varios experimentos de `anos` años cada uno. Cada experimento da un intervalo de la mejora frente a la regla de una cama.
  function experimentos(rival, anos, veces, semilla, comunes) {
    const [A, B] = simular([POLITICAS.regla, POLITICAS[rival]], anos * veces, 365, semilla, comunes);
    return Array.from({ length: veces }, (_, k) => intervalo(A.slice(k * anos, (k + 1) * anos).map((x, i) => (x - B[k * anos + i]) / 365)));
  }

  function cola(x, nivel) {
    const y = [...x].sort((a, b) => b - a), k = (1 - nivel) * y.length, n = Math.floor(k + 1e-9);
    const suma = y.slice(0, n).reduce((a, b) => a + b, 0) + (k - n) * (y[n] || 0);
    return { cvar: suma / k, cuantil: y[Math.min(n, y.length - 1)] };
  }

  const api = { POLITICAS, simular, intervalo, experimentos, cola, t975, exacto: k => U.costoDiario(m, POLITICAS[k]) };
  if (nodo) module.exports = api; else raiz.Comparar = api;
})(typeof window !== "undefined" ? window : globalThis);
