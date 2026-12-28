// Simulación con números comunes, intervalos y CVaR, usados en los paneles de la semana 5.
const test = require("node:test"), assert = require("node:assert"), path = require("node:path");
const C = require("../interactivos/comparar.js"), d = require(path.join(__dirname, "../codigo/cifras_s05.json"));

test("la red del panel es la de cifras_s05.json y su costo coincide", () => {
  assert.deepEqual(C.POLITICAS.red, d.red);
  assert.ok(Math.abs(C.exacto("red") - d.exacto.red) < 1e-6 && Math.abs(C.exacto("regla") - d.exacto.regla) < 1e-6);
});
test("el intervalo y el CVaR coinciden con una cuenta a mano", () => {
  const r = C.intervalo([1, 2, 3, 4, 5]); assert.ok(Math.abs(r.media - 3) < 1e-12 && Math.abs(r.alto - 3 - 2.776 * Math.sqrt(2.5 / 5)) < 1e-9);
  const x = Array.from({ length: 20 }, (_, i) => i + 1); assert.ok(Math.abs(C.cola(x, .9).cvar - 19.5) < 1e-9 && Math.abs(C.cola(x, .95).cvar - 20) < 1e-9);
});
test("con números comunes la diferencia varía mucho menos y los intervalos cubren el valor exacto", () => {
  const real = C.exacto("regla") - C.exacto("red"), com = C.experimentos("red", 10, 60, 1, true), dis = C.experimentos("red", 10, 60, 1, false);
  const sd = e => e.reduce((a, r) => a + r.sd, 0) / e.length; assert.ok(sd(dis) / sd(com) > 4);
  for (const e of [com, dis]) assert.ok(e.filter(r => r.bajo <= real && real <= r.alto).length >= 52);
});
