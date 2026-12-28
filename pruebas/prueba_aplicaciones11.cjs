// Despacho de ambulancias y fondo de los paneles de la semana 11, contra las cifras de Python.
const test = require("node:test"), assert = require("node:assert"), path = require("node:path");
const P = require("../interactivos/aplicaciones11.js"), { ciudad, fondo } = require(path.join(__dirname, "../codigo/cifras_s11.json")), cerca = (a, b, e = .002) => assert.ok(Math.abs(a - b) < e, `${a} y ${b}`);

test("el costo de las reglas de despacho coincide con Python", () => {
  cerca(P.resolverCiudad().costo, ciudad.costo.optima); cerca(P.resolverCiudad({}, P.conRecargo([0, 0, 0, 0, 0])).costo, ciudad.costo.cercana); cerca(P.resolverCiudad({}, P.conRecargo([11, 4, 2, 0, 0])).costo, ciudad.costo.recargo);
  for (const f of ciudad.tarde.filter(x => x[0] <= 400)) cerca(P.resolverCiudad({ tarde: f[0] }).costo, f[1]);
  for (const f of ciudad.llamadas) cerca(P.resolverCiudad({ llamadas: f[0] }).costo, f[1]);
});
test("la decisión óptima coincide en los estados frecuentes", () => { const o = P.resolverCiudad(); for (let b = 0; b < 31; b++) for (let q = 0; q < 12; q++) if (ciudad.frecuencia[13 * b + q] > 1e-4) assert.strictEqual(o.decidir(b, q), ciudad.optima[13 * b + q], `${b}, ${q}`); });
test("el costo adicional con todas libres coincide con Python", () => { const o = P.resolverCiudad(); for (let q = 0; q < 12; q++) { const f = ciudad.q[q].slice(0, 5), m = Math.min(...f); o.adicional(0, q).forEach((x, i) => cerca(x, f[i] - m, .01)); } });
test("el costo de las bandas coincide con Python", () => { for (const f of fondo.reglas.filter((_, i) => i % 9 === 0)) cerca(P.costoFondo([[f[0], f[1]], [f[2], f[3]]]), f[4], .001); });
test("el CVaR y la multa simulados coinciden con Python", () => { for (const f of [fondo.barata, fondo.prudente]) { const a = P.anos([[f[0], f[1]], [f[2], f[3]]], { cuantos: 60000 }); cerca(a.cvar, f[5], 2); cerca(a.multa, f[6], .0015); } });
