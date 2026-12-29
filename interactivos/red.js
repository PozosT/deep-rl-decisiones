// Red neuronal pequeña, programada desde cero, para los paneles de las semanas 3 y 4.
// Necesita unidad.js y aprendizaje.js. Funciona en el navegador (window.Red) y en Node (module.exports).
(function (raiz) {
  "use strict";
  const nodo = typeof module !== "undefined" && module.exports;
  const U = nodo ? require("./unidad.js") : raiz.Unidad, A = nodo ? require("./aprendizaje.js") : raiz.Aprendizaje;
  const ESTADOS = Array.from({ length: 121 }, (_, i) => [Math.floor(i / 11), i % 11]), escalar = s => [(s[0] - 5) / 5, (s[1] - 5) / 5];

  // Activaciones de las capas ocultas y su derivada, escrita en función de la salida h.
  const ACT = { relu: [z => Math.max(z, 0), h => h > 0 ? 1 : 0], tanh: [Math.tanh, h => 1 - h * h], sigmoide: [z => 1 / (1 + Math.exp(-z)), h => h * (1 - h)], ninguna: [z => z, () => 1] };

  // Capas con la activación `act`, ReLU si no se indica, salvo la última. Los pesos de cada capa van en un arreglo plano [salida][entrada], con el sesgo al final.
  function crear(tamanos, semilla, act) {
    const g = U.azar(semilla), capas = [];
    for (let l = 1; l < tamanos.length; l++) {
      const e = tamanos[l - 1], s = tamanos[l], r = 1 / Math.sqrt(e), p = new Float64Array(s * (e + 1));
      for (let i = 0; i < p.length; i++) p[i] = (2 * g() - 1) * r;
      capas.push({ e, s, p, d: new Float64Array(p.length), m: new Float64Array(p.length), v: new Float64Array(p.length) });
    }
    return { capas, t: 0, act: act || "relu" };
  }
  function adelante(red, x) {
    const h = [Float64Array.from(x)], f = ACT[red.act][0];
    red.capas.forEach((c, l) => {
      const a = h[l], b = new Float64Array(c.s), n = c.e + 1;
      for (let i = 0; i < c.s; i++) { let z = c.p[i * n + c.e]; for (let j = 0; j < c.e; j++) z += c.p[i * n + j] * a[j]; b[i] = l < red.capas.length - 1 ? f(z) : z; }
      h.push(b);
    });
    return h;
  }
  const predecir = (red, x) => adelante(red, x).at(-1)[0];

  // Suma a c.d el gradiente de peso * (salida - y)^2. Si la red tiene varias salidas, `cual` es la que se corrige.
  function atras(red, x, y, peso, cual) {
    const h = adelante(red, x), L = red.capas.length, der = ACT[red.act][1], e = h[L][cual || 0] - y; let delta = new Float64Array(h[L].length); delta[cual || 0] = 2 * peso * e;
    for (let l = L - 1; l >= 0; l--) {
      const c = red.capas[l], a = h[l], n = c.e + 1, antes = new Float64Array(c.e);
      for (let i = 0; i < c.s; i++) {
        if (delta[i] === 0) continue;
        for (let j = 0; j < c.e; j++) { c.d[i * n + j] += delta[i] * a[j]; if (l > 0) antes[j] += delta[i] * c.p[i * n + j]; }
        c.d[i * n + c.e] += delta[i];
      }
      if (l > 0) for (let j = 0; j < c.e; j++) antes[j] *= der(a[j]);
      delta = antes;
    }
    return peso * e * e;
  }
  // Un paso de Adam con todos los datos [{x, y, peso}], cuyos pesos suman 1. Devuelve la pérdida antes del paso.
  function paso(red, datos, tasa) {
    red.capas.forEach(c => c.d.fill(0));
    let perdida = 0; for (const d of datos) perdida += atras(red, d.x, d.y, d.peso, d.cual);
    const t = ++red.t, k = tasa * Math.sqrt(1 - Math.pow(.999, t)) / (1 - Math.pow(.9, t));
    red.capas.forEach(c => { for (let i = 0; i < c.p.length; i++) { const g = c.d[i]; c.m[i] = .9 * c.m[i] + .1 * g; c.v[i] = .999 * c.v[i] + .001 * g * g; c.p[i] -= k * c.m[i] / (Math.sqrt(c.v[i]) + 1e-8); } });
    return perdida;
  }

  const resumen = (estado, G) => { const n = new Array(121).fill(0), s = new Array(121).fill(0); estado.forEach((k, t) => { n[k]++; s[k] += G[t]; }); return { n, media: s.map((x, k) => n[k] ? x / n[k] : 0) }; };
  // Retornos observados con la política pi, sin los últimos cien días.
  function retornos(pi, dias, semilla) {
    const sim = A.simulador({}, semilla), S = [], C = []; let o = 6, w = 2;
    for (let t = 0; t < dias; t++) { const r = sim.paso(o, w, pi[o][w]); S.push(o * 11 + w); C.push(r.costo); o = r.o; w = r.w; }
    let g = 0; for (let t = dias - 1; t >= 0; t--) C[t] = g = C[t] + sim.p.gamma * g;
    return { estado: S.slice(0, dias - 100), G: C.slice(0, dias - 100) };
  }

  // Problema de aproximación. `exactos`: v* en n estados. Si no, retornos de `anos` años con la regla de una cama.
  function problema(op) {
    const opt = U.optimo(), g = U.azar(op.semilla), ex = [];
    let meta, pesosMeta = null, ent, val, usados;
    if (op.exactos) {
      meta = opt.V.flat(); const orden = ESTADOS.map((_, k) => k); for (let i = 120; i > 0; i--) { const j = Math.floor(g() * (i + 1)); [orden[i], orden[j]] = [orden[j], orden[i]]; }
      usados = orden.slice(0, op.n); val = orden.slice(op.n); ent = { n: ESTADOS.map((_, k) => +usados.includes(k)), media: meta };
    } else {
      const pi = U.reserva(opt.m, 1); meta = valorDe(opt.m, pi);
      const a = retornos(pi, op.anos * 365, op.semilla + 100), b = retornos(pi, op.anos * 365, op.semilla + 9000);
      ent = resumen(a.estado, a.G); val = b; const largo = resumen(retornos(pi, 200000, 77).estado, new Array(199900).fill(0)).n; pesosMeta = largo.map(x => x / 199900); ex.push(a);
      usados = ESTADOS.map((_, k) => k).filter(k => ent.n[k]);
    }
    const N = ent.n.reduce((a, b) => a + b, 0), mu = ent.media.reduce((a, m, k) => a + m * ent.n[k], 0) / N;
    const sd = Math.sqrt(op.exactos ? ent.media.reduce((a, m, k) => a + ent.n[k] * (m - mu) ** 2, 0) / N : ex[0].G.reduce((a, x) => a + (x - mu) ** 2, 0) / N);
    const datos = ESTADOS.map((s, k) => ({ x: escalar(s), y: (ent.media[k] - mu) / sd, peso: ent.n[k] / N })).filter(d => d.peso > 0);
    const red = crear([2, ...new Array(op.capas || 2).fill(op.ancho), 1], op.semilla, op.act), valores = () => ESTADOS.map(s => predecir(red, escalar(s)) * sd + mu);
    const raiz2 = (f, ks) => Math.sqrt(ks.reduce((a, k) => a + f(k) ** 2, 0) / ks.length);
    return { red, meta, usados, valores, m: opt.m, pi: opt.pi, avanzar(k, tasa) { for (let i = 0; i < k; i++) paso(red, datos, tasa); }, medir() {
      const v = valores();
      if (op.exactos) return { v, ent: raiz2(k => v[k] - meta[k], usados), val: raiz2(k => v[k] - meta[k], val) };
      const err = d => Math.sqrt(d.G.reduce((a, x, t) => a + (x - v[d.estado[t]]) ** 2, 0) / d.G.length);
      return { v, ent: err(ex[0]), val: err(val), real: Math.sqrt(v.reduce((a, x, k) => a + pesosMeta[k] * (x - meta[k]) ** 2, 0)) };
    } };
  }
  function valorDe(m, pi) {
    let V = U.matriz(11, 11, 0);
    for (let t = 0; t < 400; t++) { const F = U.futuro(m, V); V = V.map((f, o) => f.map((_, w) => { const y = o + pi[o][w], z = w - pi[o][w]; return m.R[y] + m.C[z] + m.p.gamma * F[y][z]; })); }
    return V.flat();
  }
  // Política de un paso con los valores v: costo de hoy más el valor esperado de mañana.
  const decidir = (m, v) => U.barrido(m, ESTADOS.reduce((M, [o, w], k) => { (M[o] = M[o] || [])[w] = v[k]; return M; }, [])).pi;

  const parametros = red => red.capas.reduce((a, c) => a + c.p.length, 0);
  const api = { ESTADOS, parametros, crear, adelante, predecir, atras, paso, problema, retornos, valorDe, decidir };
  if (nodo) module.exports = api; else raiz.Red = api;
})(typeof window !== "undefined" ? window : globalThis);
