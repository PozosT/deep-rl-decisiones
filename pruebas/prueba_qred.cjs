// Q-learning con red y TD(0) de un parámetro, usados en los paneles de la semana 4.
const test = require("node:test"), assert = require("node:assert");
const U = require("../interactivos/unidad.js"), R = require("../interactivos/red.js"), Q = require("../interactivos/qred.js");

test("con varias salidas el gradiente coincide con diferencias finitas", () => {
  const red = R.crear([2, 4, 3], 5), x = [.4, -.2], y = .7, f = () => (R.adelante(red, x).at(-1)[1] - y) ** 2;
  red.capas.forEach(c => c.d.fill(0)); R.atras(red, x, y, 1, 1);
  for (const c of red.capas) for (let i = 0; i < c.p.length; i++) {
    const p = c.p[i]; c.p[i] = p + 1e-6; const a = f(); c.p[i] = p - 1e-6; const b = f(); c.p[i] = p;
    assert.ok(Math.abs((a - b) / 2e-6 - c.d[i]) < 1e-5);
  }
});
test("un parámetro diverge con pocos pacientes y se estabiliza con la operación diaria", () => {
  const op = { semilla: 1, inicio: 1, pasos: 4000, alfa: .002, copia: 0 };
  const pocos = Q.parametro({ ...op, propios: 0 }), propios = Q.parametro({ ...op, propios: 1 }), lento = Q.parametro({ ...op, propios: 0, copia: 100 });
  assert.ok(pocos.tendencia > 1 && pocos.th.at(-1) > 1e4); assert.ok(propios.tendencia < -3 && Math.max(...propios.th) < 15);
  assert.ok(lento.th.at(-1) > lento.th[2000] && lento.th.at(-1) < pocos.th.at(-1) / 100);
});
test("la red con memoria aprende una política mejor que la primera", () => {
  const m = U.optimo().m, q = Q.qRed({ semilla: 1, memoria: 20000, copia: 0 }); q.avanzar(10000); const r = q.medir();
  assert.ok(U.costoDiario(m, r.pi) < 2.7 && r.v[82] > 35 && r.v[82] < 80);
});
