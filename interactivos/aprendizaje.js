// Aprendizaje sin modelo para la unidad hospitalaria. Mismos algoritmos que codigo/aprendizaje.py.
// Necesita unidad.js. Funciona en el navegador (window.Aprendizaje) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const U = typeof module !== "undefined" && module.exports ? require("./unidad.js") : raiz.Unidad;

  function acumulada(p) { let s = 0; return p.map(x => (s += x)); }
  function sacar(ac, x) { let k = 0; while (k < ac.length - 1 && x > ac[k]) k++; return k; }

  // Un día de la unidad. Los algoritmos solo reciben el costo y el estado de mañana.
  function simulador(par, semilla) {
    const p = Object.assign({}, U.BASE, par), g = U.azar(semilla);
    const urg = acumulada(U.poisson(p.urg, 8)), prog = acumulada(U.poisson(p.prog, 8));
    const alta = Array.from({ length: p.camas + 1 }, (_, n) => {
      const b = []; let c = Math.pow(1 - p.alta, n);
      for (let k = 0; k <= n; k++) { b.push(c); c *= (n - k) / (k + 1) * p.alta / (1 - p.alta); }
      return acumulada(b);
    });
    return { p, g, paso(o, w, a) {
      const u = sacar(urg, g()), nuevos = sacar(prog, g()), y = o + a, z = w - a, n = Math.min(y + u, p.camas);
      const costo = p.cEspera * z + p.cRemision * (y + u - n) + p.cLista * Math.max(z + nuevos - p.lista, 0);
      return { costo, o: n - sacar(alta[n], g()), w: Math.min(z + nuevos, p.lista) };
    } };
  }

  const menor = f => { let k = 0; for (let i = 1; i < f.length; i++) if (f[i] < f[k]) k = i; return k; };

  // Q-learning con exploración épsilon-voraz y paso 1/N^exponente. Se avanza por tramos de días.
  function qLearning(par, op) {
    const s = simulador(par, op.semilla || 1), B = s.p.camas, W = s.p.lista;
    const tabla = v => Array.from({ length: B + 1 }, (_, o) => Array.from({ length: W + 1 }, (_, w) => new Array(Math.min(w, B - o) + 1).fill(v)));
    const q = tabla(op.q0 || 0), n = tabla(0);
    let o = 6, w = 2, dias = 0, pagado = 0;
    return { q, n, avanzar(cuantos, epsilon, exponente) {
      for (let t = 0; t < cuantos; t++) {
        const f = q[o][w], a = s.g() < epsilon ? Math.floor(s.g() * f.length) : menor(f), r = s.paso(o, w, a), sig = q[r.o][r.w];
        f[a] += Math.pow(++n[o][w][a], -exponente) * (r.costo + s.p.gamma * sig[menor(sig)] - f[a]);
        o = r.o; w = r.w; pagado += r.costo;
      }
      dias += cuantos;
      return { dias, pagado: pagado / dias };
    }, politica: () => q.map(fila => fila.map(menor)), visitas: () => n.map(fila => fila.map(x => x.reduce((a, b) => a + b, 0))) };
  }

  // Un registro de operación con la política pi, y las estimaciones de v(s) a medida que se lee.
  function evaluar(par, pi, dias, semilla, s, exponente) {
    const sim = simulador(par, semilla), g = sim.p.gamma, C = [], S = [];
    let o = 6, w = 2;
    for (let t = 0; t < dias; t++) { const r = sim.paso(o, w, pi[o][w]); S.push([o, w]); C.push(r.costo); o = r.o; w = r.w; }
    const G = new Array(dias).fill(0);
    for (let t = dias - 1; t >= 0; t--) G[t] = C[t] + (t + 1 < dias ? g * G[t + 1] : 0);
    const v0 = C.reduce((a, b) => a + b, 0) / dias / (1 - g), v = U.matriz(sim.p.camas + 1, sim.p.lista + 1, v0), n = U.matriz(sim.p.camas + 1, sim.p.lista + 1, 0);
    let suma = 0, k = 0; const mc = [], td = [];
    for (let t = 0; t + 1 < dias; t++) {
      const [a, b] = S[t], [a2, b2] = S[t + 1];
      v[a][b] += Math.pow(++n[a][b], -exponente) * (C[t] + g * v[a2][b2] - v[a][b]);
      // El retorno de un día se conoce unos cien días después
      if (t >= 100 && S[t - 100][0] === s[0] && S[t - 100][1] === s[1]) { suma += G[t - 100]; k++; }
      mc.push(k ? suma / k : null); td.push(v[s[0]][s[1]]);
    }
    return { mc, td, visitas: k, v0 };
  }

  // El ejemplo de dos estados del capítulo: T tranquilo, C congestionado. Decisiones: seguir (0) y refuerzo (1, solo en C).
  const SERVICIO = { gamma: 0.8, costo: { T: [1], C: [10, 13] }, aT: { T: [0.75], C: [0.5, 1] }, exacto: { T: [15], C: [26, 25] } };
  function servicio(semilla, alfa, epsilon) {
    const g = U.azar(semilla), q = { T: [0], C: [0, 0] }; let s = "C";
    return { q, paso() {
      const explora = q[s].length > 1 && g() < epsilon, a = explora ? Math.floor(g() * q[s].length) : menor(q[s]);
      const c = SERVICIO.costo[s][a], s2 = g() < SERVICIO.aT[s][a] ? "T" : "C", antes = q[s][a];
      const sig = Math.min(...q[s2]), objetivo = c + SERVICIO.gamma * sig;
      q[s][a] = antes + alfa * (objetivo - antes);
      const fila = { s, a, c, s2, antes, sig, objetivo, nuevo: q[s][a], explora };
      s = s2; return fila;
    } };
  }

  const api = { simulador, qLearning, evaluar, servicio, SERVICIO, menor };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else raiz.Aprendizaje = api;
})(typeof window !== "undefined" ? window : globalThis);
