// Unidad hospitalaria con lista de espera. Mismo modelo que codigo/unidad_camas.py.
// Funciona en el navegador (window.Unidad) y en Node (module.exports), para poder probarlo.
(function (raiz) {
  "use strict";

  const BASE = { camas: 10, lista: 10, urg: 1, prog: 2, alta: 0.4,
                 cEspera: 1, cRemision: 15, cLista: 10, gamma: 0.95, tope: 8 };

  function poisson(lam, n) {
    const p = [];
    let t = Math.exp(-lam), suma = 0;
    for (let k = 0; k <= n; k++) { p.push(t); suma += t; t *= lam / (k + 1); }
    p[n] += 1 - suma;                       // la cola se acumula en el último valor
    return p;
  }

  function binomial(n, k, q) {
    let c = 1;
    for (let i = 0; i < k; i++) c *= (n - i) / (i + 1);
    return c * Math.pow(q, k) * Math.pow(1 - q, n - k);
  }

  const matriz = (f, c, v) => Array.from({ length: f }, () => new Array(c).fill(v));

  // R[y]: remisión esperada; T[y][o']: ocupación de mañana; C[z]: costo de la lista; L[z][w'].
  function modelo(par) {
    const p = Object.assign({}, BASE, par), B = p.camas, W = p.lista;
    const pu = poisson(p.urg, p.tope), pn = poisson(p.prog, p.tope);
    const R = new Array(B + 1).fill(0), prem = new Array(B + 1).fill(0), T = matriz(B + 1, B + 1, 0);
    for (let y = 0; y <= B; y++) pu.forEach((q, u) => {
      const n = Math.min(y + u, B);
      R[y] += q * p.cRemision * (y + u - n);
      if (y + u > B) prem[y] += q;
      for (let k = 0; k <= n; k++) T[y][n - k] += q * binomial(n, k, p.alta);
    });
    const C = new Array(W + 1).fill(0), Lw = new Array(W + 1).fill(0), L = matriz(W + 1, W + 1, 0);
    for (let z = 0; z <= W; z++) {
      C[z] = p.cEspera * z;
      pn.forEach((q, v) => {
        L[z][Math.min(z + v, W)] += q;
        Lw[z] += q * p.cLista * Math.max(z + v - W, 0);
      });
      C[z] += Lw[z];
    }
    return { p, R, T, prem, C, L, Lw };
  }

  // E[V(o', w')] para cada par (y, z) posterior a la decisión.
  function futuro(m, V) {
    const B = m.p.camas, W = m.p.lista, F = matriz(B + 1, W + 1, 0), TV = matriz(B + 1, W + 1, 0);
    for (let y = 0; y <= B; y++) for (let w = 0; w <= W; w++) {
      let s = 0; for (let o = 0; o <= B; o++) s += m.T[y][o] * V[o][w];
      TV[y][w] = s;
    }
    for (let y = 0; y <= B; y++) for (let z = 0; z <= W; z++) {
      let s = 0; for (let w = 0; w <= W; w++) s += TV[y][w] * m.L[z][w];
      F[y][z] = s;
    }
    return F;
  }

  // Un barrido de iteración de valor. Devuelve V nueva, política y el cambio máximo.
  function barrido(m, V) {
    const B = m.p.camas, W = m.p.lista, F = futuro(m, V);
    const N = matriz(B + 1, W + 1, 0), pi = matriz(B + 1, W + 1, 0);
    let cambio = 0;
    for (let o = 0; o <= B; o++) for (let w = 0; w <= W; w++) {
      let mejor = Infinity, am = 0;
      for (let a = 0; a <= Math.min(w, B - o); a++) {
        const q = m.R[o + a] + m.C[w - a] + m.p.gamma * F[o + a][w - a];
        if (q < mejor - 1e-12) { mejor = q; am = a; }
      }
      N[o][w] = mejor; pi[o][w] = am;
      cambio = Math.max(cambio, Math.abs(mejor - V[o][w]));
    }
    return { V: N, pi, cambio, F };
  }

  function optimo(par, tol) {
    const m = modelo(par);
    let V = matriz(m.p.camas + 1, m.p.lista + 1, 0), r, k = 0;
    do { r = barrido(m, V); V = r.V; k++; } while (r.cambio > (tol || 1e-7) && k < 5000);
    return { m, V, pi: r.pi, F: futuro(m, V), barridos: k };
  }

  function reserva(m, r) {
    const { camas: B, lista: W } = m.p, pi = matriz(B + 1, W + 1, 0);
    for (let o = 0; o <= B; o++) for (let w = 0; w <= W; w++) pi[o][w] = Math.min(w, Math.max(B - o - r, 0));
    return pi;
  }

  function miope(m) {
    return barrido(Object.assign({}, m, { p: Object.assign({}, m.p, { gamma: 0 }) }),
                   matriz(m.p.camas + 1, m.p.lista + 1, 0)).pi;
  }

  // Costo promedio por día en el largo plazo, por iteración de la distribución.
  function costoDiario(m, pi) {
    const B = m.p.camas, W = m.p.lista;
    let d = matriz(B + 1, W + 1, 0), costo = 0; d[0][0] = 1;
    for (let t = 0; t < 1500; t++) {
      const e = matriz(B + 1, W + 1, 0); let c = 0;
      const post = matriz(B + 1, W + 1, 0);
      for (let o = 0; o <= B; o++) for (let w = 0; w <= W; w++) {
        const y = o + pi[o][w], z = w - pi[o][w];
        post[y][z] += d[o][w]; c += d[o][w] * (m.R[y] + m.C[z]);
      }
      const medio = matriz(B + 1, W + 1, 0);
      for (let y = 0; y <= B; y++) for (let z = 0; z <= W; z++) if (post[y][z] > 1e-15)
        for (let o = 0; o <= B; o++) medio[o][z] += post[y][z] * m.T[y][o];
      for (let o = 0; o <= B; o++) for (let z = 0; z <= W; z++) if (medio[o][z] > 1e-15)
        for (let w = 0; w <= W; w++) e[o][w] += medio[o][z] * m.L[z][w];
      d = e;
      if (Math.abs(c - costo) < 1e-10 && t > 50) { costo = c; break; }
      costo = c;
    }
    return costo;
  }

  // Generador con semilla (mulberry32), para que cada escenario se pueda repetir.
  function azar(semilla) {
    let a = semilla >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function sacar(p, u) { let s = 0; for (let k = 0; k < p.length; k++) { s += p[k]; if (u < s) return k; } return p.length - 1; }

  // Escenario: urgencias, programados y un uniforme por cama y día, comunes a todas las políticas.
  function escenario(par, dias, semilla) {
    const p = Object.assign({}, BASE, par), g = azar(semilla), pu = poisson(p.urg, 8), pn = poisson(p.prog, 8);
    return Array.from({ length: dias }, () => ({
      u: sacar(pu, g()), n: sacar(pn, g()), altas: Array.from({ length: p.camas }, () => g()) }));
  }

  function simular(par, pi, esc, inicio) {
    const p = Object.assign({}, BASE, par);
    let [o, w] = inicio || [6, 2], acum = 0;
    return esc.map(d => {
      const a = pi[o][w], y = o + a, z = w - a, n = Math.min(y + d.u, p.camas), rem = y + d.u - n;
      const fuera = Math.max(z + d.n - p.lista, 0);
      const costo = p.cEspera * z + p.cRemision * rem + p.cLista * fuera;
      acum += costo;
      const altas = d.altas.slice(0, n).filter(x => x < p.alta).length;
      const fila = { o, w, a, u: d.u, rem, altas, n: d.n, fuera, costo, acum };
      o = n - altas; w = Math.min(z + d.n, p.lista);
      return fila;
    });
  }

  const api = { BASE, poisson, modelo, futuro, barrido, optimo, reserva, miope, costoDiario, azar, escenario, simular, matriz };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else raiz.Unidad = api;
})(typeof window !== "undefined" ? window : globalThis);
