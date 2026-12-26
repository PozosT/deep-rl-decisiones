// El modelo en JavaScript debe dar los mismos números que el de Python.
const test = require("node:test"), assert = require("node:assert");
const U = require("../interactivos/unidad.js"), refs = require("./referencias_unidad.json");
const nombres = { c_remision: "cRemision", urg: "urg", gamma: "gamma" };

refs.forEach((r, i) => test(`caso ${i}: ${JSON.stringify(r.cambio)}`, () => {
  const par = Object.fromEntries(Object.entries(r.cambio).map(([k, v]) => [nombres[k], v]));
  const s = U.optimo(par, 1e-9);
  r.V.forEach((f, o) => f.forEach((v, w) => assert.ok(Math.abs(v - s.V[o][w]) < 1e-5)));
  assert.deepStrictEqual(s.pi, r.pi);
  assert.deepStrictEqual(U.miope(s.m), r.miope);
  assert.ok(Math.abs(U.costoDiario(s.m, s.pi) - r.costo) < 1e-5);
  r.reserva.forEach((c, k) => assert.ok(Math.abs(U.costoDiario(s.m, U.reserva(s.m, k)) - c) < 1e-5));
}));

test("la simulación conserva los pacientes y es repetible", () => {
  const s = U.optimo(), a = U.simular({}, s.pi, U.escenario({}, 300, 7)), b = U.simular({}, s.pi, U.escenario({}, 300, 7));
  assert.deepStrictEqual(a, b);
  for (let t = 0; t + 1 < a.length; t++) {
    const d = a[t];
    assert.equal(a[t + 1].o, d.o + d.a + d.u - d.rem - d.altas);
    assert.equal(a[t + 1].w, d.w - d.a + d.n - d.fuera);
  }
});
