// Bodega y línea de envasado de los paneles de la semana 10, contra las cifras de Python.
const test = require("node:test"), assert = require("node:assert"), path = require("node:path");
const P = require("../interactivos/aplicaciones10.js"), d = require(path.join(__dirname, "../codigo/cifras_s10.json"));

test("el costo de las reglas de la bodega coincide con Python", () => {
  for (const f of d.bodega.niveles.filter(x => [16, 19, 22].includes(x[0]))) { assert.ok(Math.abs(P.costoRegla({ S: f[0], tope: 6 }) - f[3]) < .003, `nivel ${f[0]}`); assert.ok(Math.abs(P.costoRegla({ S: f[0], tope: 12 }) - f[6]) < .003); }
  for (const f of d.bodega.tasa.filter(x => [4, 5, 6].includes(x[0]))) assert.ok(Math.abs(P.costoRegla({ S: 19, tope: 6, media: f[0] }) - f[3]) < .003);
});
test("la mejor regla es nivel 19 con tope 6", () => { const m = P.mejorRegla({ media: 5, alquilar: 9 }); assert.deepStrictEqual([m.S, m.tope], [19, 6]); });
test("la línea coincide con Python en el óptimo y en las reglas", () => {
  const o = P.resolverLinea({}), L = d.linea; assert.ok(Math.abs(o.costo - L.optimo) < .001);
  o.pi.forEach((a, k) => { if (L.frecuencia[k] > 1e-4) assert.strictEqual(a, L.optima[k], `estado ${k}`); });
  assert.ok(Math.abs(P.resolverLinea({}, P.porSuma(3, 2)).costo - L.suma[2][2]) < .001); assert.ok(Math.abs(P.resolverLinea({}, P.porDesgaste(2, 2)).costo - L.desgaste[1][2]) < .001);
  for (const f of L.reparar) assert.ok(Math.abs(P.resolverLinea({ reparar: f[0] }).costo - f[1]) < .001, `reparar ${f[0]}`);
});
test("sin contar lo que viene en camino, los pedidos oscilan más", () => {
  const sd = r => { const z = r.map(x => x.z), m = z.reduce((a, b) => a + b) / z.length; return Math.sqrt(z.reduce((a, b) => a + (b - m) ** 2, 0) / z.length); };
  assert.ok(sd(P.recorrido({ S: 12, tope: 12, semanas: 5000, camino: false })) > 1.15 * sd(P.recorrido({ S: 17, tope: 12, semanas: 5000 })));
});
