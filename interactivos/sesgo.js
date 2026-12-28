// Menor de varias estimaciones con error, para el panel de la semana 6. Necesita unidad.js.
// Funciona en el navegador (window.Sesgo) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const nodo = typeof module !== "undefined" && module.exports;
  const U = nodo ? require("./unidad.js") : raiz.Unidad;

  // n decisiones con costos 0, paso, 2·paso, … y estimaciones con error normal de desviación sd.
  // `simple` es el promedio de la menor estimación. `doble` escoge con una estimación y valora con otra independiente.
  function simular({ n, sd, paso = 0, veces = 4000, semilla = 1 }) {
    const g = U.azar(semilla * 7919 + 13), normal = () => Math.sqrt(-2 * Math.log(1 - g())) * Math.cos(2 * Math.PI * g());
    const simple = [], doble = []; let escogida = 0;
    for (let k = 0; k < veces; k++) {
      let mejor = Infinity, cual = 0;
      for (let a = 0; a < n; a++) { const x = a * paso + sd * normal(); if (x < mejor) { mejor = x; cual = a; } }
      simple.push(mejor); doble.push(cual * paso + sd * normal()); escogida += cual * paso;
    }
    const media = x => x.reduce((a, b) => a + b, 0) / x.length;
    return { simple, doble, mediaSimple: media(simple), mediaDoble: media(doble), costoEscogida: escogida / veces };
  }
  // Cuánto queda por debajo el valor de un estado si el mínimo de mañana queda siempre b por debajo.
  const acumulado = (b, gamma) => gamma * b / (1 - gamma);

  const api = { simular, acumulado };
  if (nodo) module.exports = api; else raiz.Sesgo = api;
})(typeof window !== "undefined" ? window : globalThis);
