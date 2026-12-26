// Los algoritmos sin modelo se comparan con el resultado exacto de la programación dinámica.
const test = require("node:test"), assert = require("node:assert");
const U = require("../interactivos/unidad.js"), A = require("../interactivos/aprendizaje.js");

test("el simulador reproduce el costo promedio exacto", () => {
  const s = U.optimo(), pi = U.reserva(s.m, 1), sim = A.simulador({}, 3); let o = 6, w = 2, c = 0; const n = 400000;
  for (let t = 0; t < n; t++) { const r = sim.paso(o, w, pi[o][w]); c += r.costo; o = r.o; w = r.w; }
  assert.ok(Math.abs(c / n - U.costoDiario(s.m, pi)) < 0.05, String(c / n));
});
test("Q-learning mejora con los días y supera la regla de una cama al llegar al millón", () => {
  const m = U.optimo().m, q = A.qLearning({}, { semilla: 5 });
  q.avanzar(10000, .1, .6); const c1 = U.costoDiario(m, q.politica());
  q.avanzar(990000, .1, .6); const c2 = U.costoDiario(m, q.politica());
  assert.ok(c1 > 2.2 && c2 < 1.93 && c2 > 1.836, `${c1} ${c2}`);
});
test("Monte Carlo y TD(0) se acercan al valor exacto", () => {
  const m = U.optimo().m, r = A.evaluar({}, U.reserva(m, 1), 300000, 2, [7, 5], .6);
  assert.ok(Math.abs(r.mc.at(-1) - 59.56) < 4 && Math.abs(r.td.at(-1) - 59.56) < 6, `${r.mc.at(-1)} ${r.td.at(-1)}`);
});
test("el servicio de dos estados tiene los valores exactos del capítulo y se aprende", () => {
  const { gamma: g, costo, aT, exacto: x } = A.SERVICIO, v = { T: Math.min(...x.T), C: Math.min(...x.C) };
  for (const s of ["T", "C"]) costo[s].forEach((c, a) => assert.ok(Math.abs(c + g * (aT[s][a] * v.T + (1 - aT[s][a]) * v.C) - x[s][a]) < 1e-9));
  const e = A.servicio(1, .02, .3); for (let k = 0; k < 60000; k++) e.paso();
  for (const s of ["T", "C"]) x[s].forEach((y, a) => assert.ok(Math.abs(e.q[s][a] - y) < 1.5, `${s}${a} ${e.q[s][a]}`));
});
