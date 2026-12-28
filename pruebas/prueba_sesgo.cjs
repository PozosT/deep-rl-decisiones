// Menor de varias estimaciones, usado en el panel de la semana 6.
const test = require("node:test"), assert = require("node:assert"), S = require("../interactivos/sesgo.js");

test("la menor de n normales tiene la media conocida", () => {
  for (const [n, m] of [[1, 0], [2, -.564], [4, -1.029], [10, -1.539]]) assert.ok(Math.abs(S.simular({ n, sd: 1, veces: 60000 }).mediaSimple - m) < .015, `n = ${n}`);
});
test("con dos estimaciones independientes el promedio es el costo de la decisión escogida", () => {
  const igual = S.simular({ n: 21, sd: 4, veces: 60000 }); assert.ok(Math.abs(igual.mediaDoble) < .06 && igual.mediaSimple < -7);
  const r = S.simular({ n: 8, sd: 3, paso: 1, veces: 60000 }); assert.ok(Math.abs(r.mediaDoble - r.costoEscogida) < .05 && r.mediaDoble > 0 && r.mediaSimple < 0);
});
test("el sesgo acumulado cumple B = γ(B + b)", () => { const B = S.acumulado(2, .95); assert.ok(Math.abs(B - .95 * (B + 2)) < 1e-12 && Math.abs(B - 38) < 1e-9); });
