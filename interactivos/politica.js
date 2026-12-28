// Gradiente de política con un parámetro en la unidad de 20 camas, para el panel de la semana 7. Necesita unidad.js.
// Funciona en el navegador (window.Politica) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const nodo = typeof module !== "undefined" && module.exports;
  const U = nodo ? require("./unidad.js") : raiz.Unidad;
  const acum = p => p.map((s => v => (s += v))(0)), URG = acum(U.poisson(2.5, 18)), PROG = acum(U.poisson(4.5, 18));
  const sacar = (F, u) => { let k = 0; while (k < F.length - 1 && u >= F[k]) k++; return k; };

  // Costo por día de un mes que empieza con 10 camas ocupadas y 6 pacientes en lista, si se dejan `r` camas libres.
  // Con r = 3,4 se dejan 4 camas con probabilidad 0,4 y 3 con probabilidad 0,6.
  function mes(r, g, dias = 30) {
    let o = 10, w = 6, suma = 0;
    for (let t = 0; t < dias; t++) {
      const libres = Math.floor(Math.max(0, Math.min(20, r)) + g()), a = Math.max(0, Math.min(w, 20 - o - libres)), y = o + a, z = w - a;
      const urg = sacar(URG, g()), nue = sacar(PROG, g()), n = Math.min(y + urg, 20); let altas = 0;
      for (let k = 0; k < 20; k++) { const x = g(); if (k < n && x < .4) altas++; }
      suma += z + 15 * (y + urg - n) + 10 * Math.max(z + nue - 30, 0); o = n - altas; w = Math.min(z + nue, 30);
    }
    return suma / dias;
  }

  // Las camas libres de cada mes se sacan de una normal con centro mu y desviación sigma. En cada paso se operan `grupo` meses.
  function entrenar({ pasos = 150, grupo = 10, referencia = true, sigma = 1, alfa = .1, inicio = 7, semilla = 1 }) {
    const g = U.azar(semilla * 7919 + 29), normal = () => Math.sqrt(-2 * Math.log(1 - g())) * Math.cos(2 * Math.PI * g());
    const mu = [inicio], gradientes = [], meses = []; let b = null;
    for (let k = 0; k < pasos; k++) {
      const m = mu.at(-1), lote = Array.from({ length: grupo }, () => { const r = m + sigma * normal(); return { r, c: mes(r, g) }; }), media = lote.reduce((s, x) => s + x.c, 0) / grupo;
      if (b === null) b = media;
      const grad = lote.reduce((s, x) => s + (x.c - (referencia ? b : 0)) * (x.r - m) / sigma ** 2, 0) / grupo;
      b += .2 * (media - b); gradientes.push(grad); meses.push(...lote.map(x => ({ paso: k, ...x })));
      mu.push(Math.max(0, Math.min(10, m - alfa * grad)));
    }
    return { mu, gradientes, meses };
  }

  // Desviación de una estimación del gradiente con un solo mes, con el parámetro quieto.
  function dispersion({ mu, sigma = 1, referencia, veces = 2000, semilla = 1 }) {
    const g = U.azar(semilla * 104729 + 3), normal = () => Math.sqrt(-2 * Math.log(1 - g())) * Math.cos(2 * Math.PI * g());
    const x = Array.from({ length: veces }, () => { const r = mu + sigma * normal(); return { r, c: mes(r, g) }; }), b = referencia ? x.reduce((s, y) => s + y.c, 0) / veces : 0;
    const d = x.map(y => (y.c - b) * (y.r - mu) / sigma ** 2), m = d.reduce((a, c) => a + c, 0) / veces;
    return { media: m, sd: Math.sqrt(d.reduce((a, c) => a + (c - m) ** 2, 0) / (veces - 1)) };
  }

  const api = { mes, entrenar, dispersion };
  if (nodo) module.exports = api; else raiz.Politica = api;
})(typeof window !== "undefined" ? window : globalThis);
