// Planta de empaques del panel de la semana 12, contra las cifras de Python.
const test = require("node:test"), assert = require("node:assert"), path = require("node:path");
const P = require("../interactivos/aplicaciones12.js"), D = require(path.join(__dirname, "../codigo/cifras_s12.json")), cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} y ${b}`), O = D.muestra.ordenes;

test("las reglas dan el mismo costo que en Python con las mismas órdenes", () => { const [k, k1, c] = D.ajustadas, r = P.reglas; for (const [n, f] of [["llegada", r.llegada], ["corta", r.corta], ["vence", r.vence], ["urgencia", r.urgencia(k)], ["cola", r.urgencia(k1, c)]]) cerca(P.simular(O, f).costo, D.muestra.costo[n]); });
test("la red de grafos da el mismo costo que en Python", () => cerca(P.simular(O, P.red).costo, D.muestra.red, .15));
test("ninguna máquina hace dos órdenes a la vez y toda orden sigue su ruta", () => {
  const { plan, O: F } = P.simular(P.ordenes(50, { semilla: 3 }), P.red);
  for (let m = 0; m < 5; m++) { const b = plan.filter(x => x.m === m).sort((a, c) => a.desde - c.desde); b.slice(1).forEach((x, i) => assert.ok(x.desde >= b[i].hasta - 1e-9)); }
  F.forEach((o, j) => { const b = plan.filter(x => x.orden === j); assert.deepStrictEqual(b.map(x => x.m), o.maq); assert.ok(b[0].desde >= o.llega - 1e-9); b.slice(1).forEach((x, i) => assert.ok(x.desde >= b[i].hasta - 1e-9)); });
});
test("las órdenes generadas se parecen a las de Python", () => { const n = 40000, o = P.ordenes(n), h = o.reduce((s, x) => s + x.hor.reduce((a, b) => a + b), 0) / n; cerca(o[n - 1].llega / n, 1 / .52, .05); cerca(h, 7.95, .4); });
